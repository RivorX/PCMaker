import type {
  CreateServiceTicketVariables,
  ListServiceTypesData,
  TicketPriority as DataConnectTicketPriority,
} from "@pcmaker/dataconnect";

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
  query?: string;
  category?: string;
  limit?: number;
}

export interface ApiErrorBody {
  error: "source_not_configured" | "invalid_query";
  message: string;
  source: "offers";
}

// JSON uses string literals; derive their values from the generated enum.
export type TicketPriority = `${DataConnectTicketPriority}`;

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
