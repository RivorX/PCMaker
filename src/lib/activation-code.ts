
import "server-only";
import { createHmac, randomInt } from "crypto";

export function generateActivationCode(): string {
  return randomInt(100000, 1000000).toString();
}

export function hashActivationCode(
  email: string,
  code: string
): string {
  const secret = process.env.ACTIVATION_CODE_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "ACTIVATION_CODE_SECRET musi mieć co najmniej 32 znaki."
    );
  }

  return createHmac("sha256", secret)
    .update(
      `pcmaker:activation:${email.trim().toLowerCase()}:${code}`
    )
    .digest("hex");
}
