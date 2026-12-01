import type { ListAvailableServiceTicketsData, ListAvailableServiceTicketsVariables, ListAssignedServiceTicketsData, ListAssignedServiceTicketsVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { failure, readTicketPagination, readTicketFilters, requireServiceStaff } from "@/lib/service-api";
import { ticketSummary } from "@/lib/service-tickets";
import type { ServiceTicketsResponse } from "@/types/api";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireServiceStaff();
    if (user instanceof Response) return user;
    const params = new URL(request.url).searchParams;
    const pagination = readTicketPagination(params, ["view", "status", "number"]);
    if (pagination instanceof Response) return pagination;
    const filters = readTicketFilters(params);
    if (filters instanceof Response) return filters;
    const view = params.get("view") ?? "available";
    if (view !== "available" && view !== "assigned") {
      return failure(400, "invalid_query", "view musi mieć wartość available albo assigned.");
    }
    const { page, limit, offset } = pagination;
    const { data } = view === "available"
      ? await ticketDataConnect.executeQuery<ListAvailableServiceTicketsData, ListAvailableServiceTicketsVariables>(
        "ListAvailableServiceTickets", { limit: limit + 1, offset, ...filters })
      : await ticketDataConnect.executeQuery<ListAssignedServiceTicketsData, ListAssignedServiceTicketsVariables>(
        "ListAssignedServiceTickets", { technicianId: user.id, limit: limit + 1, offset, ...filters });
    if (data.serviceTickets.some((ticket) => view === "available"
      ? ticket.status !== "NEW" || ticket.technicianId !== null
      : ticket.technicianId !== user.id)) {
      throw new Error("Kolejka zwróciła zgłoszenie poza dozwolonym zakresem.");
    }
    return Response.json({
      data: data.serviceTickets.slice(0, limit).map(ticketSummary),
      pagination: { page, limit, hasMore: data.serviceTickets.length > limit },
    } satisfies ServiceTicketsResponse, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Nie udało się pobrać kolejki serwisu:", error);
    return failure(503, "service_unavailable", "Nie udało się pobrać zgłoszeń serwisu. Spróbuj ponownie później.");
  }
}
