import "server-only";
import type { GetUserByEmailData, GetUserByEmailVariables } from "@pcmaker/dataconnect";
import { cookies } from "next/headers";
import { SESSION_COOKIE, normalizeUserId, verifySession, type UserRole } from "@/lib/auth";
import { adminDataConnect } from "@/lib/firebase-admin";
import { isServiceStaff, isTicketStatus } from "@/lib/service-ticket-workflow";
import { TicketStatus } from "@/lib/tickets-generated";
import type { ServiceApiError } from "@/types/api";

export function failure(status: number, error: string, message: string, fields?: Record<string, string>) {
  return Response.json({ error, message, ...(fields && { fields }) } satisfies ServiceApiError, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

// All ticket endpoints check the current account, including for existing sessions.
export async function requireServiceUser(): Promise<{ id: string; role: UserRole } | Response> {
  const cookieStore = await cookies();
  const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) return failure(401, "unauthenticated", "Zaloguj się, aby korzystać ze zgłoszeń.");
  if (!session.userId) {
    return failure(403, "account_required", "Potrzebujesz konta użytkownika serwisu. Zaloguj się ponownie.");
  }
  const { data } = await adminDataConnect.executeQuery<GetUserByEmailData, GetUserByEmailVariables>(
    "GetUserByEmail", { email: session.username }
  );
  const user = data.users[0];
  if (!user || normalizeUserId(user.id) !== session.userId || !user.isActive) {
    return failure(403, "account_unavailable", "Konto jest nieaktywne lub sesja wymaga ponownego zalogowania.");
  }
  // Uprawnienia pochodzą z aktualnego konta, a nie z potencjalnie starej roli JWT.
  return { id: user.id, role: user.role };
}

export async function requireServiceStaff() {
  const user = await requireServiceUser();
  if (user instanceof Response) return user;
  return isServiceStaff(user.role) ? user
    : failure(403, "staff_required", "Ta funkcja jest dostępna dla pracowników serwisu.");
}

export async function requireServiceAdmin() {
  const user = await requireServiceUser();
  if (user instanceof Response) return user;
  return user.role === "ADMIN" ? user : failure(403, "admin_required", "Ta funkcja jest dostępna dla administratora.");
}

export function readTicketFilters(params: URLSearchParams) {
  const status = params.get("status") ?? "active";
  const number = (params.get("number") ?? "").trim().toUpperCase();
  if (!["active", "closed", "all"].includes(status) && !isTicketStatus(status)) {
    return failure(400, "invalid_query", "Wybierz prawidłowy status zgłoszenia.");
  }
  if (number.length > 30 || (number && !/^[A-Z0-9-]+$/.test(number))) {
    return failure(400, "invalid_query", "Numer może zawierać do 30 liter, cyfr i myślników.");
  }
  const statuses = status === "active" ? [TicketStatus.NEW, TicketStatus.ACCEPTED, TicketStatus.IN_PROGRESS, TicketStatus.WAITING_FOR_PARTS]
    : status === "closed" ? [TicketStatus.COMPLETED, TicketStatus.CANCELLED]
    : status === "all" ? Object.values(TicketStatus) : [status as TicketStatus];
  return { statuses, number };
}

export function readTicketPagination(params: URLSearchParams, extraKeys: string[] = []) {
  const allowed = ["page", "limit", ...extraKeys];
  if ([...params.keys()].some((key) => !allowed.includes(key) || params.getAll(key).length !== 1)) {
    return failure(400, "invalid_query", `Dozwolone parametry to ${allowed.join(", ")}, każdy podany jednokrotnie.`);
  }
  const pageText = params.get("page") ?? "1";
  const limitText = params.get("limit") ?? "10";
  const page = Number(pageText), limit = Number(limitText);
  if (!/^[1-9]\d*$/.test(pageText) || !/^[1-9]\d*$/.test(limitText) ||
      !Number.isSafeInteger(page) || page > 10000 || limit > 50) {
    return failure(400, "invalid_query", "page musi być liczbą od 1 do 10000, a limit od 1 do 50.");
  }
  return { page, limit, offset: (page - 1) * limit };
}

export function checkServiceWrite(request: Request) {
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  // Next.js normalizes loopback URLs to localhost; Host preserves the browser's
  // actual destination (including its port). Do not trust forwarded host headers.
  const expectedOrigin = `${url.protocol}//${request.headers.get("host") ?? url.host}`;
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (origin && origin !== expectedOrigin)) {
    return failure(403, "forbidden", "Żądanie musi pochodzić z aplikacji PCMaker.");
  }
  return null;
}

export async function readServiceJson(request: Request): Promise<{ body: unknown } | Response> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return failure(415, "unsupported_media_type", "Prześlij dane jako application/json.");
  }
  try { return { body: await request.json() }; }
  catch { return failure(400, "invalid_request", "Nieprawidłowy JSON."); }
}

export function isTicketConflict(error: unknown) {
  return error instanceof Error && error.message.includes("TICKET_CONFLICT");
}
