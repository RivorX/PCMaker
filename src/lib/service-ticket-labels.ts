import type { TicketPriority, TicketStatus } from "@/types/api";

export const ticketPriorities: { value: TicketPriority; className: string; label: string; detail: string }[] = [
  { value: "LOW", className: "low", label: "Niski", detail: "sprzęt działa, problem można zaplanować" },
  { value: "NORMAL", className: "normal", label: "Normalny", detail: "standardowa usterka do diagnozy" },
  { value: "HIGH", className: "high", label: "Wysoki", detail: "praca jest mocno utrudniona" },
  { value: "URGENT", className: "critical", label: "Krytyczny", detail: "sprzęt lub infrastruktura nie działa" },
];

export const ticketStatusLabels: Record<TicketStatus, string> = {
  NEW: "Nowe",
  ACCEPTED: "Przyjęte",
  IN_PROGRESS: "W realizacji",
  WAITING_FOR_PARTS: "Oczekuje na części",
  COMPLETED: "Zakończone",
  CANCELLED: "Anulowane",
};
