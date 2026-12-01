import type { ChangeServiceTicketStatusData, ChangeServiceTicketStatusVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { checkServiceWrite, failure, isTicketConflict, readServiceJson, requireServiceStaff } from "@/lib/service-api";
import { normalizeTicketUuid } from "@/lib/service-ticket-validation";
import { isTicketStatus, nextTicketStatuses } from "@/lib/service-ticket-workflow";
import { canManageTicket, getServiceTicket } from "@/lib/service-tickets";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const forbidden = checkServiceWrite(request);
  if (forbidden) return forbidden;
  try {
    const user = await requireServiceStaff();
    if (user instanceof Response) return user;
    const id = normalizeTicketUuid((await params).id);
    if (!id) return failure(400, "invalid_id", "Nieprawidłowy identyfikator zgłoszenia.");
    const input = await readServiceJson(request);
    if (input instanceof Response) return input;
    if (!input.body || typeof input.body !== "object" || Array.isArray(input.body)) {
      return failure(400, "invalid_request", "Prześlij obiekt JSON ze statusem.");
    }
    const body = input.body as Record<string, unknown>;
    if (Object.keys(body).some((key) => !["status", "expectedStatus", "comment"].includes(key)) ||
        !isTicketStatus(body.status) || !isTicketStatus(body.expectedStatus) ||
        (body.comment !== undefined && (typeof body.comment !== "string" || body.comment.length > 1000))) {
      return failure(400, "validation_error", "Podaj status, expectedStatus oraz opcjonalny komentarz do 1000 znaków.");
    }
    const ticket = await getServiceTicket(id);
    if (!ticket || !canManageTicket(ticket, user)) {
      return failure(404, "ticket_not_found", "Nie znaleziono przypisanego zgłoszenia.");
    }
    if (ticket.status !== body.expectedStatus) {
      return failure(409, "ticket_conflict", "Status zgłoszenia zmienił się. Odśwież szczegóły.");
    }
    if (!nextTicketStatuses(ticket.status).includes(body.status)) {
      return failure(400, "invalid_transition", "Ta zmiana statusu nie jest dozwolona.");
    }
    await ticketDataConnect.executeMutation<ChangeServiceTicketStatusData, ChangeServiceTicketStatusVariables>(
      "ChangeServiceTicketStatus", {
        id, technicianId: user.id, oldStatus: ticket.status,
        newStatus: body.status as ChangeServiceTicketStatusVariables["newStatus"],
        comment: typeof body.comment === "string" ? body.comment.trim() || null : null,
      }
    );
    return Response.json({ data: { id, status: body.status } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isTicketConflict(error)) {
      return failure(409, "ticket_conflict", "Zgłoszenie zostało zmienione. Odśwież szczegóły.");
    }
    console.error("Nie udało się zmienić statusu:", error);
    return failure(503, "service_unavailable", "Nie udało się potwierdzić zmiany. Odśwież szczegóły przed ponowieniem.");
  }
}
