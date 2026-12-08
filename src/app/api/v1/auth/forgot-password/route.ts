
import { createHash, randomBytes } from "crypto";
import { adminDataConnect } from "@/lib/firebase-admin";
import { getAppUrl } from "@/lib/app-url";
import { sendEmail } from "@/lib/email/transporter";
import { getPasswordResetEmailHtml,
         getPasswordResetEmailText
 } from "@/lib/email/templates";
import { rateLimiters, getClientIp, hashEmail } from "@/lib/rate-limit";

interface GetUserByEmailData {
  users: {
    id: string;
    email: string;
    isActive: boolean;
  }[];
}

interface GetUserByEmailVariables {
  email: string;
}

const TOKEN_EXPIRATION_HOURS = 1;

function serviceUnavailableResponse() {
  return Response.json(
    {
      error: "Usługa jest chwilowo niedostępna. Spróbuj ponownie później.",
    },
    { status: 503 }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Podaj prawidłowy adres e-mail." },
        { status: 400 }
      );
    }

    // Limit według adresu IP.
    let ipLimit;

    try {
      ipLimit = await rateLimiters.forgotPasswordIp.limit(
        getClientIp(request)
      );
    } catch (error) {
      console.error("Forgot password IP rate limit unavailable:", error);
      return serviceUnavailableResponse();
    }

    if (!ipLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((ipLimit.reset - Date.now()) / 1000)
      );

      return Response.json(
        { error: "Zbyt wiele żądań. Spróbuj ponownie później." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    // Limit według adresu e-mail.
    // Sprawdzamy go niezależnie od istnienia konta.
    let emailLimit;

    try {
      emailLimit = await rateLimiters.forgotPasswordEmail.limit(
        hashEmail(email)
      );
    } catch (error) {
      console.error("Forgot password email rate limit unavailable:", error);
      return serviceUnavailableResponse();
    }

    // Pobranie użytkownika.
    const userResult = await adminDataConnect.executeQuery<
      GetUserByEmailData,
      GetUserByEmailVariables
    >("GetUserByEmail", { email });

    const user = userResult.data.users[0];

    // Wysyłamy wiadomość tylko wtedy, gdy konto istnieje,
    // jest aktywne i nie przekroczono limitu e-mail.
    if (user?.isActive && emailLimit.success) {
      const appUrl = getAppUrl();

      if (!appUrl) {
        throw new Error("Missing APP_URL environment variable.");
      }

      // Unieważnienie poprzednich tokenów resetowania hasła.
      await adminDataConnect.executeMutation("InvalidateUserAuthTokens", {
        userId: user.id,
        type: "PASSWORD_RESET",
      });

      const token = randomBytes(32).toString("hex");

      const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

      const expiresAt = new Date(
        Date.now() + TOKEN_EXPIRATION_HOURS * 60 * 60 * 1000
      ).toISOString();

      await adminDataConnect.executeMutation("CreateAuthToken", {
        userId: user.id,
        tokenHash,
        type: "PASSWORD_RESET",
        expiresAt,
      });

      const resetUrl = new URL("/", appUrl);
      resetUrl.searchParams.set("resetToken", token);

      await sendEmail({
        to: email,
        subject: "Resetowanie hasła | PCmaker",
        html: getPasswordResetEmailHtml(resetUrl.toString()),
        text: getPasswordResetEmailText(resetUrl.toString()),
      });
    }

    // Ta sama odpowiedź dla istniejących i nieistniejących kont,
    // również po przekroczeniu limitu e-mail.
    return Response.json({
      success: true,
      message:
        "Jeśli konto z podanym adresem istnieje, wysłaliśmy wiadomość z instrukcją resetowania hasła.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return Response.json(
      {
        error: "Nie udało się przetworzyć zadania. Spróbuj ponownie później.",
      },
      { status: 500 }
    );
  }
}
