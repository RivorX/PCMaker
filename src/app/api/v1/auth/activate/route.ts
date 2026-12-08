
import { adminDataConnect } from "@/lib/firebase-admin";
import { hashActivationCode } from "@/lib/activation-code";
import { rateLimiters, getClientIp, hashEmail } from "@/lib/rate-limit";

interface GetAuthTokenData {
  authTokens: {
    id: string;
    expiresAt: string;
    usedAt: string | null;
    user: {
      id: string;
      email: string;
      isActive: boolean;
    };
  }[];
}

interface GetAuthTokenVariables {
  tokenHash: string;
  type: "ACTIVATION";
}

function invalidCodeResponse() {
  return Response.json(
    { error: "Nieprawidłowy lub wygasły kod aktywacyjny." },
    { status: 400 }
  );
}

function serviceUnavailableResponse() {
  return Response.json(
    { error: "Usługa jest chwilowo niedostępna. Spróbuj ponownie później." },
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

    const code =
      typeof body.code === "string"
        ? body.code.trim()
        : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Podaj prawidłowy adres e-mail." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(code)) {
      return invalidCodeResponse();
    }

    let ipLimit;
    let emailLimit;

    try {
      ipLimit = await rateLimiters.verifyActivationIp.limit(
        getClientIp(request)
      );

      emailLimit = await rateLimiters.verifyActivationEmail.limit(
        hashEmail(email)
      );
    } catch (error) {
      console.error("Activation rate limit unavailable:", error);
      return serviceUnavailableResponse();
    }

    if (!ipLimit.success || !emailLimit.success) {
      const reset = Math.max(ipLimit.reset, emailLimit.reset);
      const retryAfter = Math.max(
        1,
        Math.ceil((reset - Date.now()) / 1000)
      );

      return Response.json(
        { error: "Zbyt wiele prób wpisania kodu. Spróbuj ponownie później." },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    const tokenHash = hashActivationCode(email, code);

    const result = await adminDataConnect.executeQuery<
      GetAuthTokenData,
      GetAuthTokenVariables
    >("GetAuthTokenByHash", {
      tokenHash,
      type: "ACTIVATION",
    });

    const authToken = result.data.authTokens[0];

    if (!authToken || authToken.usedAt) {
      return invalidCodeResponse();
    }

    if (new Date(authToken.expiresAt).getTime() <= Date.now()) {
      return invalidCodeResponse();
    }

    if (authToken.user.email.toLowerCase() !== email) {
      return invalidCodeResponse();
    }

    if (authToken.user.isActive) {
      await adminDataConnect.executeMutation("InvalidateUserAuthTokens", {
        userId: authToken.user.id,
        type: "ACTIVATION",
      });

      return Response.json({
        message: "Konto jest już aktywne. Możesz się zalogować.",
      });
    }

    await adminDataConnect.executeMutation("ActivateUser", {
      id: authToken.user.id,
    });

    await adminDataConnect.executeMutation("MarkAuthTokenUsed", {
      id: authToken.id,
      usedAt: new Date().toISOString(),
    });

    await adminDataConnect.executeMutation("InvalidateUserAuthTokens", {
      userId: authToken.user.id,
      type: "ACTIVATION",
    });

    return Response.json({
      message: "Konto zostało aktywowane. Możesz się zalogować.",
    });
  } catch (error) {
    console.error("Activation error:", error);

    return Response.json(
      { error: "Nie udało się aktywować konta. Spróbuj ponownie później." },
      { status: 500 }
    );
  }
}
