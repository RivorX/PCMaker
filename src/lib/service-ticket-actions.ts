import "server-only";
import { TicketStatus, type AssignServiceTicketData, type AssignServiceTicketVariables,
  type CancelOwnServiceTicketData, type CancelOwnServiceTicketVariables,
  type GetServiceStaffData, type GetServiceStaffVariables,
  type UpdateServiceTicketCostsData, type UpdateServiceTicketCostsVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { checkServiceWrite, failure, isTicketConflict, readServiceJson, requireServiceAdmin, requireServiceUser } from "@/lib/service-api";
import { canAssignTicket, canCancelTicket, canEditTicketCosts, canReadTicket, getServiceTicket } from "@/lib/service-tickets";
import { normalizeTicketUuid } from "@/lib/service-ticket-validation";

type Action = "cancel" | "assignment" | "costs";
const conflict = () => failure(409, "ticket_conflict", "Zgłoszenie zostało zmienione. Odśwież szczegóły przed ponowieniem.");
const validCost = (value: unknown): value is number | null => value === null ||
  (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 99999999.99 &&
    Math.round(value * 100) / 100 === value);
const price = (value: number | null | undefined) => value == null ? "nie ustalono" : `${value.toFixed(2)} PLN`;

export async function updateTicket(request: Request, rawId: string, action: Action) {
  const forbidden = checkServiceWrite(request);
  if (forbidden) return forbidden;
  try {
    const user = await (action === "assignment" ? requireServiceAdmin() : requireServiceUser());
    if (user instanceof Response) return user;
    const id = normalizeTicketUuid(rawId);
    if (!id) return failure(400, "invalid_id", "Nieprawidłowy identyfikator zgłoszenia.");
    const input = await readServiceJson(request);
    if (input instanceof Response) return input;
    if (!input.body || typeof input.body !== "object" || Array.isArray(input.body)) {
      return failure(400, "invalid_request", "Prześlij obiekt JSON.");
    }
    const body = input.body as Record<string, unknown>;
    const keys = action === "cancel" ? [] : action === "assignment" ? ["technicianId", "expectedUpdatedAt"]
      : ["estimatedCost", "finalCost", "expectedUpdatedAt"];
    if (Object.keys(body).some((key) => !keys.includes(key)) || keys.some((key) => !Object.hasOwn(body, key))) {
      return failure(400, "invalid_request", "Nieprawidłowe pola żądania.");
    }
    const ticket = await getServiceTicket(id);
    if (!ticket || !canReadTicket(ticket, user)) return failure(404, "ticket_not_found", "Nie znaleziono zgłoszenia.");

    if (action === "cancel") {
      if (ticket.clientId !== user.id) return failure(403, "forbidden", "Możesz anulować tylko własne zgłoszenie.");
      if (!canCancelTicket(ticket, user)) return conflict();
      await ticketDataConnect.executeMutation<CancelOwnServiceTicketData, CancelOwnServiceTicketVariables>(
        "CancelOwnServiceTicket", { id, clientId: user.id });
    } else {
      if (action === "assignment" ? !canAssignTicket(ticket, user) : !canEditTicketCosts(ticket, user)) {
        return failure(403, "forbidden", "Ta operacja nie jest dostępna dla tego zgłoszenia.");
      }
      if (body.expectedUpdatedAt !== null && typeof body.expectedUpdatedAt !== "string") {
        return failure(400, "invalid_request", "expectedUpdatedAt musi być datą z ostatniego odczytu lub null.");
      }
      if (body.expectedUpdatedAt !== (ticket.updatedAt ?? null)) return conflict();
      const version = { expectedUpdatedAt: ticket.updatedAt ?? null, neverUpdated: ticket.updatedAt == null };
      if (action === "assignment") {
        const technicianId = typeof body.technicianId === "string" ? normalizeTicketUuid(body.technicianId) : null;
        if (!technicianId) return failure(400, "validation_error", "Wybierz pracownika.");
        const { data } = await ticketDataConnect.executeQuery<GetServiceStaffData, GetServiceStaffVariables>("GetServiceStaff", { id: technicianId });
        const target = data.users[0];
        if (!target) return failure(400, "validation_error", "Wybrane konto nie jest aktywnym pracownikiem serwisu.");
        if (target.id === ticket.technicianId) return failure(400, "no_change", "Ten pracownik jest już przypisany.");
        const previous = ticket.technician ? `${ticket.technician.firstName} ${ticket.technician.lastName}` : "brak przypisania";
        await ticketDataConnect.executeMutation<AssignServiceTicketData, AssignServiceTicketVariables>("AssignServiceTicket", {
          id, technicianId: target.id, actorId: user.id, oldStatus: ticket.status,
          newStatus: ticket.status === "NEW" ? TicketStatus.ACCEPTED : ticket.status, ...version,
          comment: `Przypisanie pracownika: ${previous} → ${target.firstName} ${target.lastName}.`,
        });
      } else {
        if (!validCost(body.estimatedCost) || !validCost(body.finalCost)) {
          return failure(400, "validation_error", "Koszty muszą być liczbami od 0 do 99999999,99 z maksymalnie dwoma miejscami po przecinku lub null.");
        }
        if (body.estimatedCost === (ticket.estimatedCost ?? null) && body.finalCost === (ticket.finalCost ?? null)) {
          return failure(400, "no_change", "Wycena nie została zmieniona.");
        }
        await ticketDataConnect.executeMutation<UpdateServiceTicketCostsData, UpdateServiceTicketCostsVariables>("UpdateServiceTicketCosts", {
          id, actorId: user.id, status: ticket.status, estimatedCost: body.estimatedCost, finalCost: body.finalCost, ...version,
          comment: `Zmiana wyceny. Koszt szacunkowy: ${price(ticket.estimatedCost)} → ${price(body.estimatedCost)}. Koszt końcowy: ${price(ticket.finalCost)} → ${price(body.finalCost)}.`,
        });
      }
    }
    return Response.json({ data: { id } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isTicketConflict(error)) return conflict();
    console.error(`Nie udało się zapisać zgłoszenia (${action}):`, error);
    return failure(503, "service_unavailable", "Nie udało się potwierdzić zapisu. Odśwież szczegóły przed ponowieniem.");
  }
}
