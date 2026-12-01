import type { ListServiceStaffData, ListServiceStaffVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { failure, readTicketPagination, requireServiceAdmin } from "@/lib/service-api";
import type { ServiceStaffResponse } from "@/types/api";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const user = await requireServiceAdmin();
    if (user instanceof Response) return user;
    const pagination = readTicketPagination(new URL(request.url).searchParams);
    if (pagination instanceof Response) return pagination;
    const { page, limit, offset } = pagination;
    const { data } = await ticketDataConnect.executeQuery<ListServiceStaffData, ListServiceStaffVariables>(
      "ListServiceStaff", { limit: limit + 1, offset });
    return Response.json({ data: data.users.slice(0, limit), pagination: { page, limit, hasMore: data.users.length > limit } } satisfies ServiceStaffResponse,
      { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Nie udało się pobrać pracowników:", error);
    return failure(503, "service_unavailable", "Nie udało się pobrać pracowników.");
  }
}
