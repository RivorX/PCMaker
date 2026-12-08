
import { adminDataConnect } from "@/lib/firebase-admin";
import { sendEmail } from "@/lib/email/transporter";
import {
  getActivationEmailHtml,
  getActivationEmailText,
} from "@/lib/email/templates";
import {
  generateActivationCode,
  hashActivationCode,
} from "@/lib/activation-code";
import { rateLimiters, getClientIp, hashEmail } from "@/lib/rate-limit";

interface GetUserByEmailData {
  users: {
    id: string;
    firstName: string;
    email: string;
    isActive: boolean;
  }[];
}

interface GetUserByEmailVariables {
  email: string;
}

const TOKEN_EXPIRATION_HOURS = 24;

function successResponse() {
  return Response.json({
    message:
      "Jeśli konto wymaga aktywacji, wiadomość z kodem została wysłana.",
  });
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

    let ipLimit;
    try {
      ipLimit = await rateLimiters.resendActivationIp.limit(
        getClientIp(request)
      );
    } catch (error) {
      console.error("Resend activation IP rate limit unavailable:", error);
      return Response.json(
        { error: "Usługa jest chwilowo niedostępna." },
        { status: 503 }
      );
    }

    if (!ipLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((ipLimit.reset - Date.now()) / 1000)
      );

      return Response.json(
        { error: "Zbyt wiele prób. Spróbuj ponownie później." },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    let emailLimit;
    try {
      emailLimit = await rateLimiters.resendActivationEmail.limit(
        hashEmail(email)
      );
    } catch (error) {
      console.error("Resend activation email rate limit unavailable:", error);
      return Response.json(
        { error: "Usługa jest chwilowo niedostępna." },
        { status: 503 }
      );
    }

    if (!emailLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((emailLimit.reset - Date.now()) / 1000)
      );

      return Response.json(
        { error: "Dla tego adresu wykorzystano limit wysyłania kodów." },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    const result = await adminDataConnect.executeQuery<
      GetUserByEmailData,
      GetUserByEmailVariables
    >("GetUserByEmail", { email });

    const user = result.data.users[0];

    if (!user || user.isActive) {
      return successResponse();
    }

    await adminDataConnect.executeMutation("InvalidateUserAuthTokens", {
      userId: user.id,
      type: "ACTIVATION",
    });

    const code = generateActivationCode();
    const tokenHash = hashActivationCode(email, code);

    const expiresAt = new Date(
      Date.now() + TOKEN_EXPIRATION_HOURS * 60 * 60 * 1000
    ).toISOString();

    await adminDataConnect.executeMutation("CreateAuthToken", {
      userId: user.id,
      tokenHash,
      type: "ACTIVATION",
      expiresAt,
    });

    try {
      await sendEmail({
        to: email,
        subject: "Twój kod aktywacyjny | PCmaker",
        html: getActivationEmailHtml(user.firstName, code),
        text: getActivationEmailText(user.firstName, code),
      });
    } catch (error) {
      console.error("Resend activation email failed:", error);

      try {
        await adminDataConnect.executeMutation(
          "InvalidateUserAuthTokens",
          {
            userId: user.id,
            type: "ACTIVATION",
          }
        );
      } catch (cleanupError) {
        console.error(
          "Failed to invalidate activation code after email error:",
          cleanupError
        );
      }
    }

    return successResponse();
  } catch (error) {
    console.error("Resend activation error:", error);

    return Response.json(
      { error: "Nie udało się wysłać kodu. Spróbuj ponownie później." },
      { status: 500 }
    );
  }
}
