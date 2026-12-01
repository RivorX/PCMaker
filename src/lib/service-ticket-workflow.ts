import type { TicketStatus } from "@/types/api";

export function isServiceStaff(role: string) {
  return role === "TECHNICIAN" || role === "ADMIN";
}

const transitions: Record<TicketStatus, readonly TicketStatus[]> = {
  NEW: [], // Przyjęcie zgłoszenia jest osobną operacją, która przypisuje pracownika.
  ACCEPTED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["WAITING_FOR_PARTS", "COMPLETED", "CANCELLED"],
  WAITING_FOR_PARTS: ["IN_PROGRESS", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === "string" && Object.hasOwn(transitions, value);
}

export function nextTicketStatuses(status: TicketStatus): readonly TicketStatus[] {
  return transitions[status];
}
