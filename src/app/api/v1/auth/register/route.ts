
import type { CreateUserData, CreateUserVariables } from "@pcmaker/dataconnect";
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
import bcrypt from "bcryptjs";

interface GetUserByEmailData {
  users: {
    id: string;
    email: string;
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

    const firstName =
      typeof body.firstName === "string" ? body.firstName.trim() : "";

    const lastName =
      typeof body.lastName === "string" ? body.lastName.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : null;

    if (!firstName || !lastName || !email || !password) {
      return Response.json(
        { error: "Uzupełnij wszystkie wymagane pola." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Podaj prawidłowy adres e-mail." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { error: "Hasło musi mieć minimum 8 znaków." },
        { status: 400 }
      );
    }

    // Limit według adresu IP.
    let ipLimit;

    try {
      ipLimit = await rateLimiters.registerIp.limit(getClientIp(request));
    } catch (error) {
      console.error("Register IP rate limit unavailable:", error);
      return serviceUnavailableResponse();
    }

    if (!ipLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((ipLimit.reset - Date.now()) / 1000)
      );

      return Response.json(
        { error: "Zbyt wiele prób rejestracji. Spróbuj ponownie później." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    // Sprawdzenie, czy konto już istnieje.
    const existingUserResult = await adminDataConnect.executeQuery<
      GetUserByEmailData,
      GetUserByEmailVariables
    >("GetUserByEmail", { email });

    if (existingUserResult.data.users.length > 0) {
      return Response.json(
        { error: "Konto z podanym adresem e-mail już istnieje." },
        { status: 409 }
      );
    }

    // Limit według adresu e-mail.
    let emailLimit;

    try {
      emailLimit = await rateLimiters.registerEmail.limit(
        hashEmail(email)
      );
    } catch (error) {
      console.error("Register email rate limit unavailable:", error);
      return serviceUnavailableResponse();
    }

    if (!emailLimit.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((emailLimit.reset - Date.now()) / 1000)
      );

      return Response.json(
        { error: "Dla tego adresu wykorzystano limit rejestracji." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    // Hashowanie hasła.
    const hashedPassword = await bcrypt.hash(password, 12);

    // Utworzenie konta.
    const {
      data: { user_insert: user },
    } = await adminDataConnect.executeMutation<
      CreateUserData,
      CreateUserVariables
    >("CreateUser", {
      firstName,
      lastName,
      email,
      password: hashedPassword,
      phone: phone || undefined,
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
        subject: "Aktywuj swoje konto | PCmaker",
        html: getActivationEmailHtml(firstName, code),
        text: getActivationEmailText(firstName, code),
      });
    } catch (error) {

      console.error("Activation email sending failed:", error);

      return Response.json(
        {
          message:
            "Konto zostało utworzone, ale nie udało się wysłać kodu aktywacyjnego. Możesz poprosić o ponowne wysłanie.",
          emailSent: false,
          code: "ACTIVATION_EMAIL_FAILED",
        },
        { status: 201 }
      );
    }

    return Response.json(
      {
        message:
          "Konto utworzono. Sprawdź pocztę i wpisz kod aktywacyjny.",
        emailSent: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);

    return Response.json(
      {
        error: "Nie udało się utworzyć konta. Spróbuj ponownie później.",
      },
      { status: 500 }
    );
  }
}
