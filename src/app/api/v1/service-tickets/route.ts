import type { ListServiceTypesData } from "@pcmaker/dataconnect";
import { randomBytes } from "node:crypto";
import type {
  CreateServiceTicketData,
  CreateServiceTicketVariables,
  ListServiceTicketsData,
  ListServiceTicketsVariables,
} from "@/lib/tickets-generated";
import { adminDataConnect, ticketDataConnect } from "@/lib/firebase-admin";
import { checkServiceWrite, failure, readServiceJson, readTicketPagination, readTicketFilters, requireServiceUser } from "@/lib/service-api";
import { validateServiceTicket } from "@/lib/service-ticket-validation";
import { ticketSummary } from "@/lib/service-tickets";
import type { CreateServiceTicketRequest, CreateServiceTicketResponse, ServiceTicketsResponse } from "@/types/api";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireServiceUser();
    if (user instanceof Response) return user;
    const params = new URL(request.url).searchParams;
    const pagination = readTicketPagination(params, ["status", "number"]);
    if (pagination instanceof Response) return pagination;
    const filters = readTicketFilters(params);
    if (filters instanceof Response) return filters;
    const { page, limit, offset } = pagination;
    const { data } = await ticketDataConnect.executeQuery<ListServiceTicketsData, ListServiceTicketsVariables>(
      "ListServiceTickets", { clientId: user.id, limit: limit + 1, offset, ...filters }
    );
    // Fail closed if an older connector without owner filtering is still deployed.
    if (data.serviceTickets.some((ticket) => ticket.clientId !== user.id)) {
      console.error("ListServiceTickets zwróciło dane bez zgodnego właściciela.");
      return failure(503, "service_unavailable", "Lista zgłoszeń jest chwilowo niedostępna.");
    }
    return Response.json({
      data: data.serviceTickets.slice(0, limit).map(ticketSummary),
      pagination: { page, limit, hasMore: data.serviceTickets.length > limit },
    } satisfies ServiceTicketsResponse, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Nie udało się pobrać zgłoszeń:", error);
    return failure(503, "service_unavailable", "Nie udało się pobrać zgłoszeń. Spróbuj ponownie później.");
  }
}

export async function POST(request: Request) {
  const forbidden = checkServiceWrite(request);
  if (forbidden) return forbidden;
  try {
    const user = await requireServiceUser();
    if (user instanceof Response) return user;
    const input = await readServiceJson(request);
    if (input instanceof Response) return input;
    const parsed = validateServiceTicket(input.body);
    if (!parsed.data) return failure(400, "validation_error", "Popraw dane zgłoszenia.", parsed.fields);

    const { data: serviceData } = await adminDataConnect.executeQuery<ListServiceTypesData>("ListServiceTypes");
    if (!serviceData.serviceTypes.some((service) => service.id === parsed.data.serviceTypeId)) {
      return failure(400, "validation_error", "Wybrany typ usługi nie jest dostępny.", {
        serviceTypeId: "Wybierz aktywny typ usługi.",
      });
    }

    // 96 random bits; the database UNIQUE constraint is the final safeguard.
    const ticketNumber = `SRV-${randomBytes(12).toString("hex").toUpperCase()}`;
    const { data } = await ticketDataConnect.executeMutation<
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
