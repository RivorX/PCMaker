import type { ListAllServiceTicketsData, ListAllServiceTicketsVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { failure, readTicketFilters, readTicketPagination, requireServiceAdmin } from "@/lib/service-api";
import { ticketSummary } from "@/lib/service-tickets";
import type { ServiceTicketsResponse } from "@/types/api";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const user = await requireServiceAdmin();
    if (user instanceof Response) return user;
    const params = new URL(request.url).searchParams;
    const pagination = readTicketPagination(params, ["status", "number"]);
    if (pagination instanceof Response) return pagination;
    const filters = readTicketFilters(params);
    if (filters instanceof Response) return filters;
    const { page, limit, offset } = pagination;
    const { data } = await ticketDataConnect.executeQuery<ListAllServiceTicketsData, ListAllServiceTicketsVariables>(
      "ListAllServiceTickets", { ...filters, limit: limit + 1, offset });
    return Response.json({
      data: data.serviceTickets.slice(0, limit).map((ticket) => ({ ...ticketSummary(ticket), technician: ticket.technician ?? null })),
      pagination: { page, limit, hasMore: data.serviceTickets.length > limit },
    } satisfies ServiceTicketsResponse, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Nie udało się pobrać nadzoru zgłoszeń:", error);
    return failure(503, "service_unavailable", "Nie udało się pobrać zgłoszeń.");
  }
}
