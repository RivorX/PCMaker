import type { TicketPriority } from "@/types/api";
import { isTicketPriority, normalizeTicketUuid } from "@/lib/service-ticket-validation";

export const CONFIGURATION_DRAFT_VERSION = 1;
export const SERVICE_DRAFT_VERSION = 2;
export const CONFIGURATION_STORAGE_KEY = "pcmaker:configuration-draft:v1";
export const MAX_CONFIGURATION_DESCRIPTION_LENGTH = 300;
const SERVICE_STORAGE_KEY = "pcmaker:service-draft:v2";
const LEGACY_SERVICE_STORAGE_KEY = "pcmaker:service-draft:v1";

export type ComponentCategory =
  | "cpu"
  | "motherboard"
  | "memory"
  | "gpu"
  | "storage"
  | "psu"
  | "case"
  | "cooling"
  | "other";

export const componentCategoryLabels: Record<ComponentCategory, string> = {
  cpu: "Procesor",
  motherboard: "Płyta główna",
  memory: "Pamięć RAM",
  gpu: "Karta graficzna",
  storage: "Dysk",
  psu: "Zasilacz",
  case: "Obudowa",
  cooling: "Chłodzenie",
  other: "Inny element",
};

export interface ManualComponent {
  id: string;
  category: ComponentCategory;
  name: string;
  source?: "catalog" | "own";
  socket: string;
  memoryType: string;
  note: string;
  /** Snapshot of the catalog data, retained when a product is no longer available. */
  manufacturer?: string;
  description?: string;
  price?: number | null;
}

export interface ConfigurationDraft {
  version: typeof CONFIGURATION_DRAFT_VERSION;
  title: string;
  description?: string;
  components: ManualComponent[];
  updatedAt: string;
}

export interface ServiceDraft {
  version: typeof SERVICE_DRAFT_VERSION;
  idempotencyKey?: string;
  title: string;
  serviceTypeId: string;
  deviceName: string;
  deviceSerialNumber: string;
  priority: TicketPriority;
  description: string;
  updatedAt: string;
}

export const emptyConfigurationDraft = (): ConfigurationDraft => ({
  version: CONFIGURATION_DRAFT_VERSION,
  title: "Mój zestaw",
  description: "",
  components: [],
  updatedAt: new Date().toISOString(),
});

export const emptyServiceDraft = (): ServiceDraft => ({
  version: SERVICE_DRAFT_VERSION,
  title: "",
  serviceTypeId: "",
  deviceName: "",
  deviceSerialNumber: "",
  priority: "NORMAL",
  description: "",
  updatedAt: new Date().toISOString(),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isComponentCategory = (value: unknown): value is ComponentCategory =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(componentCategoryLabels, value);

const isString = (value: unknown): value is string => typeof value === "string";

const isManualComponent = (value: unknown): value is ManualComponent => {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isComponentCategory(value.category) &&
    isString(value.name) &&
    (value.source === undefined || value.source === "catalog" || value.source === "own") &&
    isString(value.socket) &&
    isString(value.memoryType) &&
    isString(value.note) &&
    (value.manufacturer === undefined || isString(value.manufacturer)) &&
    (value.description === undefined || isString(value.description)) &&
    (value.price === undefined || value.price === null || (typeof value.price === "number" && Number.isFinite(value.price) && value.price >= 0))
  );
};

export const parseConfigurationDraft = (raw: string | null): ConfigurationDraft | null => {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== CONFIGURATION_DRAFT_VERSION) return null;
    if (!isString(parsed.title) || !Array.isArray(parsed.components)) return null;
    if (!parsed.components.every(isManualComponent)) return null;
    if (parsed.description !== undefined && (!isString(parsed.description) || parsed.description.length > MAX_CONFIGURATION_DESCRIPTION_LENGTH)) return null;
    return {
      version: CONFIGURATION_DRAFT_VERSION,
      title: parsed.title.slice(0, 80),
      description: typeof parsed.description === "string" ? parsed.description : "",
      components: parsed.components.slice(0, 30),
      updatedAt: isString(parsed.updatedAt) ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

export const parseServiceDraft = (raw: string | null): ServiceDraft | null => {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    // Preserve old drafts without guessing which database service type a category means.
    if (parsed.version === 1) {
      const legacyPriority: Record<string, TicketPriority> = {
        low: "LOW", normal: "NORMAL", high: "HIGH", critical: "URGENT",
      };
      if (!isString(parsed.equipment) || !isString(parsed.problem) ||
          !isString(parsed.priority) || !Object.hasOwn(legacyPriority, parsed.priority)) return null;
      return {
        ...emptyServiceDraft(),
        deviceName: parsed.equipment.slice(0, 200),
        description: parsed.problem.slice(0, 2000),
        priority: legacyPriority[parsed.priority],
        updatedAt: isString(parsed.updatedAt) ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    if (parsed.version !== SERVICE_DRAFT_VERSION) return null;
    if (
      !isString(parsed.title) ||
      !isString(parsed.serviceTypeId) ||
      !isString(parsed.deviceName) ||
      !isString(parsed.deviceSerialNumber) ||
      !isString(parsed.description) ||
      !isTicketPriority(parsed.priority)
    ) {
      return null;
    }
    return {
      version: SERVICE_DRAFT_VERSION,
      idempotencyKey: isString(parsed.idempotencyKey) ? normalizeTicketUuid(parsed.idempotencyKey) ?? undefined : undefined,
      title: parsed.title.slice(0, 200),
      serviceTypeId: parsed.serviceTypeId.slice(0, 36),
      deviceName: parsed.deviceName.slice(0, 200),
      deviceSerialNumber: parsed.deviceSerialNumber.slice(0, 100),
      priority: parsed.priority,
      description: parsed.description.slice(0, 2000),
      updatedAt: isString(parsed.updatedAt) ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

export const readConfigurationDraft = (): ConfigurationDraft | null => {
  if (typeof window === "undefined") return null;
  try {
    return parseConfigurationDraft(window.localStorage.getItem(CONFIGURATION_STORAGE_KEY));
  } catch {
    return null;
  }
};

export const saveConfigurationDraft = (draft: ConfigurationDraft): boolean => {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(CONFIGURATION_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};

export const readServiceDraft = (): ServiceDraft | null => {
  if (typeof window === "undefined") return null;
  try {
    return parseServiceDraft(window.localStorage.getItem(SERVICE_STORAGE_KEY))
      ?? parseServiceDraft(window.localStorage.getItem(LEGACY_SERVICE_STORAGE_KEY));
  } catch {
    return null;
  }
};

export const saveServiceDraft = (draft: ServiceDraft): boolean => {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(SERVICE_STORAGE_KEY, JSON.stringify(draft));
    window.localStorage.removeItem(LEGACY_SERVICE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
};

export const createComponentId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `component-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const displayDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "przed chwilą";
  return new Intl.DateTimeFormat("pl-PL", { dateStyle: "short", timeStyle: "short" }).format(date);
};
