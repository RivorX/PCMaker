import type { ClaimServiceTicketData, ClaimServiceTicketVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { checkServiceWrite, failure, isTicketConflict, readServiceJson, requireServiceStaff } from "@/lib/service-api";
import { normalizeTicketUuid } from "@/lib/service-ticket-validation";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const forbidden = checkServiceWrite(request);
  if (forbidden) return forbidden;
  try {
    const user = await requireServiceStaff();
    if (user instanceof Response) return user;
    const id = normalizeTicketUuid((await params).id);
    if (!id) return failure(400, "invalid_id", "Nieprawidłowy identyfikator zgłoszenia.");
    const input = await readServiceJson(request);
    if (input instanceof Response) return input;
    if (!input.body || typeof input.body !== "object" || Array.isArray(input.body) || Object.keys(input.body).length) {
      return failure(400, "invalid_request", "Prześlij pusty obiekt JSON. Pracownik jest ustalany z sesji.");
    }
    await ticketDataConnect.executeMutation<ClaimServiceTicketData, ClaimServiceTicketVariables>(
      "ClaimServiceTicket", { id, technicianId: user.id }
    );
    return Response.json({ data: { id, status: "ACCEPTED" } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isTicketConflict(error)) {
      return failure(409, "ticket_conflict", "Zgłoszenie jest już przyjęte lub nie jest dostępne. Odśwież kolejkę.");
    }
    console.error("Nie udało się przyjąć zgłoszenia:", error);
    return failure(503, "service_unavailable", "Nie udało się potwierdzić przyjęcia. Odśwież Moje zadania przed ponowieniem.");
  }
}
