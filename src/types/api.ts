import type { ListServiceTypesData } from "@pcmaker/dataconnect";
import type {
  CreateServiceTicketVariables,
  GetServiceTicketByIdData,
  ListServiceTicketsData,
  TicketStatus as DataConnectTicketStatus,
  TicketPriority as DataConnectTicketPriority,
} from "@/lib/tickets-generated";

export type IntegrationState = "configured" | "not_configured";

export type IntegrationKey = "offers" | "auth" | "database";

export interface IntegrationStatus {
  key: IntegrationKey;
  label: string;
  state: IntegrationState;
  message: string;
}

export interface IntegrationsResponse {
  data: IntegrationStatus[];
  generatedAt: string;
}

export interface OffersQuery {
  action?: "search";
  keyword?: string;
  query?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export interface ApiErrorBody {
  error: "source_not_configured" | "invalid_query" | "rate_limited" | "upstream_timeout" | "upstream_unavailable" | "upstream_invalid";
  message: string;
  source: "offers";
}

// JSON uses string literals; derive their values from the generated enum.
export type TicketPriority = `${DataConnectTicketPriority}`;
export type TicketStatus = `${DataConnectTicketStatus}`;

export type ServiceTicketSummary = Pick<ListServiceTicketsData["serviceTickets"][number],
  "id" | "ticketNumber" | "title" | "deviceName" | "priority" | "status" | "createdAt" | "serviceType"
>;

export interface ServiceTicketsResponse {
  data: (ServiceTicketSummary & { technician?: { firstName: string; lastName: string } | null })[];
  pagination: { page: number; limit: number; hasMore: boolean };
}

export type ServiceTicketDetail = Pick<NonNullable<GetServiceTicketByIdData["serviceTicket"]>,
  "id" | "ticketNumber" | "title" | "description" | "deviceName" | "deviceSerialNumber" |
  "priority" | "status" | "estimatedCost" | "finalCost" | "createdAt" | "updatedAt" |
  "completedAt" | "serviceType" | "technician" | "history"
> & { historyHasMore: boolean };

export interface ServiceTicketDetailResponse {
  data: ServiceTicketDetail;
  workflow: { canManage: boolean; allowedStatuses: TicketStatus[]; canCancel: boolean; canAssign: boolean; canEditCosts: boolean; isAdmin: boolean };
}

export interface ServiceStaffResponse {
  data: { id: string; firstName: string; lastName: string; email: string }[];
  pagination: { page: number; limit: number; hasMore: boolean };
}

export type ServiceType = ListServiceTypesData["serviceTypes"][number];

export interface ServiceTypesResponse {
  data: ServiceType[];
}

// HTTP deliberately excludes ownership and server-generated fields, and rejects nulls.
export interface CreateServiceTicketRequest extends Pick<
  CreateServiceTicketVariables, "serviceTypeId" | "title" | "description"
> {
  deviceName?: string;
  deviceSerialNumber?: string;
  priority: TicketPriority;
}

export interface CreateServiceTicketResponse {
  data: {
    id: string;
    ticketNumber: string;
    status: "NEW";
  };
}

export interface ServiceApiError {
  error: string;
  message: string;
  fields?: Record<string, string>;
}
