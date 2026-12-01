import { failure, requireServiceUser } from "@/lib/service-api";
import { normalizeTicketUuid } from "@/lib/service-ticket-validation";
import { canReadTicket, getServiceTicket, ticketDetailResponse } from "@/lib/service-tickets";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireServiceUser();
    if (user instanceof Response) return user;
    const id = normalizeTicketUuid((await params).id);
    if (!id) return failure(400, "invalid_id", "Nieprawidłowy identyfikator zgłoszenia.");

    const ticket = await getServiceTicket(id);
    if (!ticket || !canReadTicket(ticket, user)) {
      return failure(404, "ticket_not_found", "Nie znaleziono zgłoszenia.");
    }
    return Response.json(ticketDetailResponse(ticket, user), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Nie udało się pobrać szczegółów zgłoszenia:", error);
    return failure(503, "service_unavailable", "Nie udało się pobrać zgłoszenia. Spróbuj ponownie później.");
  }
}
