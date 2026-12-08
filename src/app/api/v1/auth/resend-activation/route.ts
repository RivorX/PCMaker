
import { createHash, randomBytes } from "crypto";
import { adminDataConnect } from "@/lib/firebase-admin";
import { getAppUrl } from "@/lib/app-url";
import { sendEmail } from "@/lib/email/transporter";
import {
  getActivationEmailHtml,
  getActivationEmailText,
} from "@/lib/email/templates";
import {
  rateLimiters,
  getClientIp,
  hashEmail,
} from "@/lib/rate-limit";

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
      ipLimit = await rateLimiters.resendActivationIp.limit(
        getClientIp(request)
      );
    } catch (error) {
      console.error("Resend activation IP rate limit error:", error);
      return serviceUnavailableResponse();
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
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    // Limit według adresu e-mail.
    let emailLimit;

    try {
      emailLimit = await rateLimiters.resendActivationEmail.limit(
        hashEmail(email)
      );
    } catch (error) {
      console.error("Resend activation email rate limit error:", error);
      return serviceUnavailableResponse();
    }

    if (!emailLimit.success) {
      return Response.json({
        success: true,
        message:
          "Jeśli konto wymaga aktywacji, wyślemy na podany adres wiadomość z linkiem.",
      });
    }

    // Pobranie użytkownika wyłącznie po stronie backendu.
    const userResult = await adminDataConnect.executeQuery<
      GetUserByEmailData,
      GetUserByEmailVariables
    >("GetUserByEmail", { email });

    const user = userResult.data.users[0];

    // Nie ujawniamy, czy konto istnieje lub jest aktywne.
    if (!user || user.isActive) {
      return Response.json({
        success: true,
        message:
          "Jeśli konto wymaga aktywacji, wyślemy na podany adres wiadomość z linkiem.",
      });
    }

    const appUrl = getAppUrl();

    if (!appUrl) {
      console.error("Missing APP_URL environment variable.");
      return serviceUnavailableResponse();
    }

    // Unieważnienie wcześniejszych linków aktywacyjnych.
    await adminDataConnect.executeMutation("InvalidateUserAuthTokens", {
      userId: user.id,
      type: "ACTIVATION",
    });

    // Wygenerowanie nowego tokenu.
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
      type: "ACTIVATION",
      expiresAt,
    });

    const activationUrl =
      `${appUrl}/api/v1/auth/activate?token=${encodeURIComponent(token)}`;

    await sendEmail({
      to: email,
      subject: "Aktywuj swoje konto | PCmaker",
      html: getActivationEmailHtml(user.firstName, activationUrl),
      text: getActivationEmailText(user.firstName, activationUrl),
    });

    return Response.json({
      success: true,
      message:
        "Jeśli konto wymaga aktywacji, wyślemy na podany adres wiadomość z linkiem.",
    });
  } catch (error) {
    console.error("Resend activation error:", error);

    return Response.json(
      {
        error: "Nie udało się przetworzyć żądania. Spróbuj ponownie później.",
      },
      { status: 500 }
    );
  }
}
