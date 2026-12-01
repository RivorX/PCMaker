
import { createHash } from "crypto";

export { rateLimiters } from "./config";

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    const clientIp = forwardedFor.split(",")[0].trim();

    if (clientIp) {
      return clientIp;
    }
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function hashIdentifier(identifier: string): string {
  return createHash("sha256")
    .update(identifier.trim().toLowerCase())
    .digest("hex");
}

export function hashEmail(email: string): string {
  return hashIdentifier(email);
}

