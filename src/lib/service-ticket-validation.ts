import type { CreateServiceTicketRequest, TicketPriority } from "@/types/api";

const uuid = /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
export function normalizeTicketUuid(value: string): string | null {
  return uuid.test(value) ? value.replaceAll("-", "").toLowerCase() : null;
}
const priorities: TicketPriority[] = ["LOW", "NORMAL", "HIGH", "URGENT"];
export function isTicketPriority(value: unknown): value is TicketPriority {
  return typeof value === "string" && priorities.includes(value as TicketPriority);
}

const allowedFields = new Set([
  "serviceTypeId", "title", "description", "deviceName", "deviceSerialNumber", "priority",
]);

type ValidationResult =
  | { data: CreateServiceTicketRequest; fields?: never }
  | { data?: never; fields: Record<string, string> };

export function validateServiceTicket(body: unknown): ValidationResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { fields: { body: "Prześlij obiekt JSON ze zgłoszeniem." } };
  }
  const input = body as Record<string, unknown>;
  const fields: Record<string, string> = {};
  if (Object.keys(input).some((key) => !allowedFields.has(key))) {
    fields.body = "Żądanie zawiera niedozwolone pola.";
  }

  function text(key: string, max: number, required = true): string {
    const value = input[key];
    if (value === undefined && !required) return "";
    if (typeof value !== "string") {
      fields[key] = "Wartość musi być tekstem.";
      return "";
    }
    const trimmed = value.trim();
    if (required && !trimmed) fields[key] = "Uzupełnij to pole.";
    if (value.length > max) fields[key] = `Maksymalna długość to ${max} znaków.`;
    return trimmed;
  }

  const serviceTypeId = normalizeTicketUuid(text("serviceTypeId", 36));
  if (!serviceTypeId) fields.serviceTypeId = "Wybierz prawidłowy typ usługi.";
  const title = text("title", 200);
  const description = text("description", 2000);
  const deviceName = text("deviceName", 200, false);
  const deviceSerialNumber = text("deviceSerialNumber", 100, false);
  const priority = input.priority === undefined ? "NORMAL" : input.priority;
  if (!isTicketPriority(priority)) {
    fields.priority = "Wybierz prawidłowy priorytet.";
  }
  if (Object.keys(fields).length || !serviceTypeId) return { fields };
  return {
    data: {
      serviceTypeId, title, description,
      deviceName: deviceName || undefined,
      deviceSerialNumber: deviceSerialNumber || undefined,
      priority: priority as TicketPriority,
    },
  };
}
