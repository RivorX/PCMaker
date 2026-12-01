import "server-only";
import type { GetServiceTicketByIdData, GetServiceTicketByIdVariables } from "@/lib/tickets-generated";
import { ticketDataConnect } from "@/lib/firebase-admin";
import { isServiceStaff, nextTicketStatuses } from "@/lib/service-ticket-workflow";
import type { ServiceTicketDetailResponse, ServiceTicketSummary } from "@/types/api";

export async function getServiceTicket(id: string) {
  const { data } = await ticketDataConnect.executeQuery<GetServiceTicketByIdData, GetServiceTicketByIdVariables>(
    "GetServiceTicketById", { id }
  );
  return data.serviceTicket;
}

type Ticket = NonNullable<GetServiceTicketByIdData["serviceTicket"]>;
type Reader = { id: string; role: string };

export function canManageTicket(ticket: Ticket, user: Reader) {
  return isServiceStaff(user.role) && ticket.technicianId === user.id;
}

export function canReadTicket(ticket: Ticket, user: Reader) {
  return user.role === "ADMIN" || ticket.clientId === user.id || canManageTicket(ticket, user);
}

export function canCancelTicket(ticket: Ticket, user: Reader) {
  return ticket.clientId === user.id && ticket.status === "NEW" && !ticket.technicianId;
}

export function canEditTicketCosts(ticket: Ticket, user: Reader) {
  return (user.role === "ADMIN" || canManageTicket(ticket, user)) && ticket.status !== "CANCELLED";
}

export function canAssignTicket(ticket: Ticket, user: Reader) {
  return user.role === "ADMIN" && ticket.status !== "COMPLETED" && ticket.status !== "CANCELLED";
}

export function ticketSummary(ticket: ServiceTicketSummary): ServiceTicketSummary {
  return {
    id: ticket.id, ticketNumber: ticket.ticketNumber, title: ticket.title,
    deviceName: ticket.deviceName, priority: ticket.priority, status: ticket.status,
    createdAt: ticket.createdAt, serviceType: ticket.serviceType,
  };
}

export function ticketDetailResponse(ticket: Ticket, user: Reader): ServiceTicketDetailResponse {
  const canManage = canManageTicket(ticket, user);
  return {
    data: {
      ...ticketSummary(ticket), description: ticket.description,
      deviceSerialNumber: ticket.deviceSerialNumber, technician: ticket.technician,
      estimatedCost: ticket.estimatedCost, finalCost: ticket.finalCost,
      updatedAt: ticket.updatedAt, completedAt: ticket.completedAt,
      history: ticket.history.slice(0, 50), historyHasMore: ticket.history.length > 50,
    },
    workflow: {
      canManage, allowedStatuses: canManage ? [...nextTicketStatuses(ticket.status)] : [],
      canCancel: canCancelTicket(ticket, user), canAssign: canAssignTicket(ticket, user),
      canEditCosts: canEditTicketCosts(ticket, user), isAdmin: user.role === "ADMIN",
    },
  };
}
