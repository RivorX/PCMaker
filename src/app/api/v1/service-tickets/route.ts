import { randomBytes } from "node:crypto";
import type {
  CreateServiceTicketData,
  CreateServiceTicketVariables,
  GetUserByEmailData,
  GetUserByEmailVariables,
  ListServiceTypesData,
} from "@pcmaker/dataconnect";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { adminDataConnect } from "@/lib/firebase-admin";
import { validateServiceTicket } from "@/lib/service-ticket-validation";
import type { CreateServiceTicketRequest, CreateServiceTicketResponse, ServiceApiError } from "@/types/api";

export const runtime = "nodejs";

function failure(status: number, error: string, message: string, fields?: Record<string, string>) {
  return Response.json({ error, message, ...(fields && { fields }) } satisfies ServiceApiError, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  // Cookie authentication: reject cross-site form submissions before doing any work.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return failure(403, "forbidden", "Żądanie musi pochodzić z aplikacji PCMaker.");
  }
  const cookieStore = await cookies();
  const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) return failure(401, "unauthenticated", "Zaloguj się, aby wysłać zgłoszenie.");
  if (!session.userId) {
    return failure(403, "account_required", "Do wysłania zgłoszenia potrzebujesz konta użytkownika serwisu. Zaloguj się ponownie.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return failure(415, "unsupported_media_type", "Prześlij dane jako application/json.");
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure(400, "invalid_request", "Nieprawidłowy JSON.");
  }
  const parsed = validateServiceTicket(body);
  if (!parsed.data) return failure(400, "validation_error", "Popraw dane zgłoszenia.", parsed.fields);

  try {
    // Recheck the account on every write: an old signed cookie must not allow
    // a disabled/deleted account (or a recreated account with the same email) to write.
    const { data: accountData } = await adminDataConnect.executeQuery<GetUserByEmailData, GetUserByEmailVariables>(
      "GetUserByEmail", { email: session.username }
    );
    const user = accountData.users[0];
    if (!user || user.id !== session.userId || !user.isActive) {
      return failure(403, "account_unavailable", "Konto jest nieaktywne lub sesja wymaga ponownego zalogowania.");
    }
    const { data: serviceData } = await adminDataConnect.executeQuery<ListServiceTypesData>("ListServiceTypes");
    if (!serviceData.serviceTypes.some((service) => service.id === parsed.data.serviceTypeId)) {
      return failure(400, "validation_error", "Wybrany typ usługi nie jest dostępny.", {
        serviceTypeId: "Wybierz aktywny typ usługi.",
      });
    }

    // 96 random bits; the database UNIQUE constraint is the final safeguard.
    const ticketNumber = `SRV-${randomBytes(12).toString("hex").toUpperCase()}`;
    const { data } = await adminDataConnect.executeMutation<
      CreateServiceTicketData,
      CreateServiceTicketRequest & Pick<CreateServiceTicketVariables, "clientId" | "ticketNumber">
    >("CreateServiceTicket", {
      ...parsed.data,
      clientId: user.id,
      ticketNumber,
    });
    return Response.json({
      data: { id: data.serviceTicket_insert.id, ticketNumber, status: "NEW" },
    } satisfies CreateServiceTicketResponse, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Nie udało się utworzyć zgłoszenia:", error);
    return failure(503, "service_unavailable", "Nie udało się potwierdzić zapisu zgłoszenia. Spróbuj ponownie później.");
  }
}
