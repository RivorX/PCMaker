
import { cookies } from "next/headers";
import {
  createSession,
  SESSION_COOKIE,
  SESSION_DURATION,
  REMEMBER_ME_SESSION_DURATION,
  normalizeUserId,
  type UserRole,
} from "@/lib/auth";
import { adminDataConnect } from "@/lib/firebase-admin";
import bcrypt from "bcryptjs";
import { createHash, timingSafeEqual } from "crypto";
import {
  getClientIp,
  hashIdentifier,
  rateLimiters,
} from "@/lib/rate-limit";

const privateHeaders = { "Cache-Control": "private, no-store" };

type GetUserByEmailData = {
  users: Array<{
    id: string;
    email: string;
    password: string;
    role: string;
    isActive: boolean;
  }>;
};

// Bezpieczne porównanie wartości w stałym czasie.
function safeEqual(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();

  return timingSafeEqual(hashA, hashB);
}

// Resetuje limit identyfikatora po udanym utworzeniu sesji.
async function resetLoginIdentifierLimit(identifier: string) {
  try {
    await rateLimiters.loginIdentifier.resetUsedTokens(
      hashIdentifier(identifier)
    );
  } catch (error) {
    // Błąd resetowania nie powinien blokować poprawnego logowania.
    console.error(
      "Nie udało się zresetować limitu logowania:",
      error
    );
  }
}

export async function POST(request: Request) {
  // Limit prób logowania z jednego adresu IP.
  try {
    const ipResult = await rateLimiters.loginIp.limit(
      getClientIp(request)
    );

    if (!ipResult.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((ipResult.reset - Date.now()) / 1000)
      );

      return Response.json(
        {
          error:
            "Zbyt wiele prób logowania. Spróbuj ponownie później.",
        },
        {
          status: 429,
          headers: {
            ...privateHeaders,
            "Retry-After": String(retryAfter),
          },
        }
      );
    }
  } catch (error) {
    console.error("Błąd limitu logowania IP:", error);

    return Response.json(
      {
        error:
          "Logowanie jest chwilowo niedostępne. Spróbuj ponownie.",
      },
      { status: 503, headers: privateHeaders }
    );
  }

  if (!process.env.SESSION_SECRET) {
    return Response.json(
      { error: "Logowanie nie zostało skonfigurowane na serwerze." },
      { status: 500, headers: privateHeaders }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Nieprawidłowe dane żądania." },
      { status: 400, headers: privateHeaders }
    );
  }

  if (!body || typeof body !== "object") {
    return Response.json(
      { error: "Nieprawidłowe dane żądania." },
      { status: 400, headers: privateHeaders }
    );
  }

  const data = body as Record<string, unknown>;

  const identifier =
    typeof data.identifier === "string" ? data.identifier.trim() : "";

  const password =
    typeof data.password === "string" ? data.password : "";

  const rememberMe = data.rememberMe === true;

  // Limit prób logowania dla konkretnego identyfikatora.
  if (identifier) {
    try {
      const identifierResult =
        await rateLimiters.loginIdentifier.limit(
          hashIdentifier(identifier)
        );

      if (!identifierResult.success) {
        const retryAfter = Math.max(
          1,
          Math.ceil(
            (identifierResult.reset - Date.now()) / 1000
          )
        );

        return Response.json(
          {
            error:
              "Zbyt wiele prób logowania dla tego identyfikatora. Spróbuj ponownie później.",
          },
          {
            status: 429,
            headers: {
              ...privateHeaders,
              "Retry-After": String(retryAfter),
            },
          }
        );
      }
    } catch (error) {
      console.error(
        "Błąd limitu logowania identyfikatora:",
        error
      );

      return Response.json(
        {
          error:
            "Logowanie jest chwilowo niedostępne. Spróbuj ponownie.",
        },
        { status: 503, headers: privateHeaders }
      );
    }
  }

  if (!identifier || !password) {
    return Response.json(
      { error: "Podaj adres e-mail i hasło." },
      { status: 400, headers: privateHeaders }
    );
  }

  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminEmail = process.env.ADMIN_EMAIL;

  const isAdminIdentifier =
    (!!adminUsername && identifier === adminUsername) ||
    (!!adminEmail &&
      identifier.toLowerCase() === adminEmail.toLowerCase());

  // Logowanie administratora.
  if (adminPassword && isAdminIdentifier) {
    if (!safeEqual(password, adminPassword)) {
      return Response.json(
        { error: "Nieprawidłowy login lub hasło." },
        { status: 401, headers: privateHeaders }
      );
    }

    return issueSession(
      adminUsername ?? adminEmail!,
      "ADMIN",
      identifier,
      undefined,
      false
    );
  }

  // Logowanie zwykłego użytkownika.
  try {
    const { data: queryData } =
      await adminDataConnect.executeQuery<
        GetUserByEmailData,
        { email: string }
      >("GetUserByEmail", {
        email: identifier.toLowerCase(),
      });

    const user = queryData.users?.[0];

    if (!user) {
      return Response.json(
        { error: "Nieprawidłowy e-mail lub hasło." },
        { status: 401, headers: privateHeaders }
      );
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return Response.json(
        { error: "Nieprawidłowy e-mail lub hasło." },
        { status: 401, headers: privateHeaders }
      );
    }

    const userId = normalizeUserId(user.id);

    if (!userId) {
      return Response.json(
        {
          error:
            "Nie udało się ustalić identyfikatora konta. Spróbuj ponownie.",
        },
        { status: 500, headers: privateHeaders }
      );
    }

    if (!user.isActive) {
      return Response.json(
        {
          error:
            "Konto nie zostało jeszcze aktywowane. Możesz wysłać nowy link aktywacyjny.",
          code: "ACCOUNT_NOT_ACTIVATED",
        },
        { status: 403, headers: privateHeaders }
      );
    }

    return issueSession(
      user.email,
      user.role as UserRole,
      identifier,
      userId,
      rememberMe
    );
  } catch (error) {
    console.error("Błąd logowania:", error);

    return Response.json(
      { error: "Wystąpił błąd podczas logowania. Spróbuj ponownie." },
      { status: 500, headers: privateHeaders }
    );
  }
}

async function issueSession(
  username: string,
  role: UserRole,
  resetIdentifier?: string,
  userId?: string,
  rememberMe: boolean = false
) {
  try {
    const sessionDuration = rememberMe
      ? REMEMBER_ME_SESSION_DURATION
      : SESSION_DURATION;

    const token = await createSession(
      username,
      role,
      userId,
      sessionDuration
    );

    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: sessionDuration,
    });

    // Reset limitu dopiero po utworzeniu sesji i ustawieniu cookie.
    if (resetIdentifier) {
      await resetLoginIdentifierLimit(resetIdentifier);
    }

    return Response.json(
      { success: true, role, accountBacked: Boolean(userId) },
      { headers: privateHeaders }
    );
  } catch (error) {
    console.error("Nie udało się utworzyć sesji:", error);

    return Response.json(
      { error: "Wystąpił błąd podczas tworzenia sesji." },
      { status: 500, headers: privateHeaders }
    );
  }
}
