import type { ListServiceTypesData } from "@pcmaker/dataconnect";
import { createHash, randomBytes } from "node:crypto";
import type {
  CreateServiceTicketData,
  CreateServiceTicketVariables,
  GetCreatedServiceTicketData,
  GetCreatedServiceTicketVariables,
  ListServiceTicketsData,
  ListServiceTicketsVariables,
} from "@/lib/tickets-generated";
import { adminDataConnect, ticketDataConnect } from "@/lib/firebase-admin";
import { checkServiceWrite, failure, readServiceJson, readTicketPagination, readTicketFilters, requireServiceUser } from "@/lib/service-api";
import { normalizeTicketUuid, validateServiceTicket } from "@/lib/service-ticket-validation";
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
    const rawKey = request.headers.get("Idempotency-Key");
    const key = rawKey === null ? null : normalizeTicketUuid(rawKey);
    if (rawKey !== null && !key) {
      return failure(400, "invalid_idempotency_key", "Nagłówek Idempotency-Key musi zawierać UUID.");
    }

    // The existing unique ticket number also serializes concurrent attempts with the same key.
    const numberSuffix = key
      ? createHash("sha256").update(`service-ticket:${user.id}:${key}`).digest("hex").slice(0, 24)
      : randomBytes(12).toString("hex");
    const ticketNumber = `SRV-${numberSuffix.toUpperCase()}`;
    const submitted = { ...parsed.data, clientId: user.id, ticketNumber };
    if (key) {
      const replay = await readCreationResult(submitted);
      if (replay) return replay;
    }

    const { data: serviceData } = await adminDataConnect.executeQuery<ListServiceTypesData>("ListServiceTypes");
    if (!serviceData.serviceTypes.some((service) => service.id === parsed.data.serviceTypeId)) {
      return failure(400, "validation_error", "Wybrany typ usługi nie jest dostępny.", {
        serviceTypeId: "Wybierz aktywny typ usługi.",
      });
    }

    try {
      const { data } = await ticketDataConnect.executeMutation<CreateServiceTicketData,
        CreateServiceTicketRequest & Pick<CreateServiceTicketVariables, "clientId" | "ticketNumber">
      >(
        "CreateServiceTicket", submitted,
      );
      return creationResponse(data.serviceTicket_insert.id, ticketNumber, 201);
    } catch (error) {
      // The insert can fail because another request won or its response was lost.
      if (key) {
        const replay = await readCreationResult(submitted);
        if (replay) return replay;
      }
      throw error;
    }
  } catch (error) {
    console.error("Nie udało się utworzyć zgłoszenia:", error);
    return failure(503, "service_unavailable", "Nie udało się potwierdzić zapisu zgłoszenia. Spróbuj ponownie później.");
  }
}

function creationResponse(id: string, ticketNumber: string, status: 200 | 201) {
  return Response.json({ data: { id, ticketNumber, status: "NEW" } } satisfies CreateServiceTicketResponse, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

async function readCreationResult(submitted: CreateServiceTicketRequest & GetCreatedServiceTicketVariables) {
  const { clientId, ticketNumber } = submitted;
  const { data } = await ticketDataConnect.executeQuery<GetCreatedServiceTicketData, GetCreatedServiceTicketVariables>(
    "GetCreatedServiceTicket", { clientId, ticketNumber },
  );
  const ticket = data.serviceTickets[0];
  if (!ticket) return null;
  if (ticket.clientId !== clientId || ticket.ticketNumber !== ticketNumber) {
    throw new Error("GetCreatedServiceTicket zwróciło zgłoszenie spoza zakresu żądania.");
  }
  if (ticket.serviceTypeId !== submitted.serviceTypeId || ticket.title !== submitted.title ||
      ticket.description !== submitted.description || ticket.priority !== submitted.priority ||
      (ticket.deviceName ?? undefined) !== submitted.deviceName ||
      (ticket.deviceSerialNumber ?? undefined) !== submitted.deviceSerialNumber) {
    return failure(409, "idempotency_conflict", "Ten klucz został już użyty z innymi danymi zgłoszenia.");
  }
  return creationResponse(ticket.id, ticketNumber, 200);
}
