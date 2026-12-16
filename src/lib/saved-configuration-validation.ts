import {
  CONFIGURATION_DRAFT_VERSION,
  MAX_CONFIGURATION_DESCRIPTION_LENGTH,
  parseConfigurationDraft,
  type ManualComponent,
} from "./drafts.ts";
import { getConfigurationValidationError } from "./compatibility.ts";
import {
  MAX_CONFIGURATION_NAME_LENGTH,
  normalizeConfigurationName,
  SAVED_CONFIGURATION_LIBRARY_VERSION,
  type SavedConfiguration,
} from "./saved-configurations.ts";
import { comparableCatalogId, toConfiguratorCatalogFields } from "./configurator-catalog-fields.ts";
import type { CatalogDataset } from "./catalog.ts";
import type { CatalogComponent } from "../types/catalog.ts";

export const MAX_SAVED_CONFIGURATION_REQUEST_BYTES = 128 * 1024;
const MAX_SAVED_TOTAL_PRICE = 9_999_999_999.99;
const SAVABLE_CATEGORIES = new Set(["cpu", "motherboard", "memory", "gpu", "storage", "psu", "case", "cooling"]);

export class SavedConfigurationRequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
    this.name = "SavedConfigurationRequestError";
  }
}

export type SavedConfigurationInput = {
  id?: string;
  name: string;
  description?: string | null;
  totalPrice: number;
  savedSnapshot: { version: typeof SAVED_CONFIGURATION_LIBRARY_VERSION; components: ManualComponent[] };
  configuration: Omit<SavedConfiguration, "id" | "createdAt" | "updatedAt">;
};

export async function readConfigurationRequestValue(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new SavedConfigurationRequestError("Żądanie musi zawierać dane w formacie JSON.");
  }
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) throw new SavedConfigurationRequestError("Nieprawidłowy rozmiar danych zestawu.");
    if (Number(contentLength) > MAX_SAVED_CONFIGURATION_REQUEST_BYTES) {
      throw new SavedConfigurationRequestError("Zestaw zawiera zbyt dużo danych.");
    }
  }

  const reader = request.body?.getReader();
  if (!reader) throw new SavedConfigurationRequestError("Nieprawidłowe dane zestawu.");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_SAVED_CONFIGURATION_REQUEST_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new SavedConfigurationRequestError("Zestaw zawiera zbyt dużo danych.");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof SavedConfigurationRequestError) throw error;
    throw new SavedConfigurationRequestError("Nie udało się odczytać danych zestawu.");
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let parsed: unknown;
  try {
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    parsed = JSON.parse(raw);
  } catch {
    throw new SavedConfigurationRequestError("Nieprawidłowe dane zestawu.");
  }
  return parsed;
}

export function validateSavedConfigurationInput(value: unknown, dataset?: CatalogDataset): SavedConfigurationInput {
  if (!isRecord(value) || typeof value.title !== "string" || !Array.isArray(value.components) || value.components.length > 30) {
    throw new SavedConfigurationRequestError("Nieprawidłowa nazwa lub lista części.");
  }
  if (value.title.length > MAX_CONFIGURATION_NAME_LENGTH) {
    throw new SavedConfigurationRequestError("Nazwa zestawu może mieć maksymalnie 80 znaków.");
  }
  if (value.description !== undefined && value.description !== null && typeof value.description !== "string") {
    throw new SavedConfigurationRequestError("Opis zestawu musi być tekstem.");
  }
  if (typeof value.description === "string" && value.description.length > MAX_CONFIGURATION_DESCRIPTION_LENGTH) {
    throw new SavedConfigurationRequestError(`Opis zestawu może mieć maksymalnie ${MAX_CONFIGURATION_DESCRIPTION_LENGTH} znaków.`);
  }
  const parsedRequestId = value.requestId === undefined ? undefined : normalizeConfigurationId(value.requestId);
  if (value.requestId !== undefined && !parsedRequestId) {
    throw new SavedConfigurationRequestError("Nieprawidłowy identyfikator ponowienia zapisu.");
  }
  const requestId = parsedRequestId ?? undefined;

  const draft = parseConfigurationDraft(JSON.stringify({
    version: CONFIGURATION_DRAFT_VERSION,
    title: value.title,
    description: value.description ?? "",
    components: value.components,
    updatedAt: new Date().toISOString(),
  }));
  if (!draft || draft.components.length !== value.components.length) {
    throw new SavedConfigurationRequestError("Zestaw zawiera nieprawidłowe dane części.");
  }

  const seenCategories = new Set<string>();
  const seenIds = new Set<string>();
  if (draft.components.some((component) => component.source !== "own") && !dataset) {
    throw new SavedConfigurationRequestError("Nie można zweryfikować części, ponieważ katalog danych jest niedostępny. Spróbuj ponownie później.", 503);
  }
  const catalogById = indexCatalog(dataset?.components ?? []);
  const components = draft.components.map((component) => {
    if (!SAVABLE_CATEGORIES.has(component.category)) {
      throw new SavedConfigurationRequestError("Zestaw zawiera kategorię części, której nie można zapisać.");
    }
    if (seenCategories.has(component.category)) {
      throw new SavedConfigurationRequestError("W każdej kategorii można zapisać tylko jedną część.");
    }
    seenCategories.add(component.category);
    if (seenIds.has(component.id)) {
      throw new SavedConfigurationRequestError("Zestaw zawiera powtórzony identyfikator części.");
    }
    seenIds.add(component.id);

    if (component.source === "own") {
      return validateStoredComponent({
        id: component.id,
        category: component.category,
        source: "own",
        name: component.name,
        socket: component.socket,
        memoryType: component.memoryType,
        note: component.note,
        ...(component.manufacturer !== undefined ? { manufacturer: component.manufacturer } : {}),
        ...(component.description !== undefined ? { description: component.description } : {}),
        price: null,
      });
    }

    const catalogComponent = catalogById.get(comparableCatalogId(component.id));
    if (!catalogComponent) {
      throw new SavedConfigurationRequestError(
        "Jedna z części katalogowych nie jest już dostępna. Wybierz ją ponownie z aktualnego katalogu przed zapisem.",
      );
    }
    if (catalogComponent.category !== component.category) {
      throw new SavedConfigurationRequestError(
        "Kategoria jednej z części katalogowych uległa zmianie. Wybierz ją ponownie z aktualnego katalogu.",
      );
    }
    return validateStoredComponent({
      ...toConfiguratorCatalogFields(catalogComponent),
      source: "catalog",
      note: component.note,
    }, 503);
  });

  const compatibilityError = getConfigurationValidationError(components);
  if (compatibilityError) throw new SavedConfigurationRequestError(compatibilityError);

  const title = normalizeConfigurationName(draft.title);
  const description = draft.description?.trim() || null;
  const totalPrice = Math.round(components.reduce((sum, component) => sum + (component.price ?? 0), 0) * 100) / 100;
  if (!Number.isFinite(totalPrice) || totalPrice > MAX_SAVED_TOTAL_PRICE) {
    throw new SavedConfigurationRequestError("Łączna cena zestawu jest nieprawidłowa.");
  }

  return {
    id: requestId,
    name: title,
    description,
    totalPrice,
    savedSnapshot: { version: SAVED_CONFIGURATION_LIBRARY_VERSION, components },
    configuration: {
      version: SAVED_CONFIGURATION_LIBRARY_VERSION,
      title,
      ...(description ? { description } : {}),
      components,
    },
  };
}

function validateStoredComponent(component: ManualComponent, status = 400): ManualComponent {
  if (!component.id.trim() || component.id.length > 255 || component.name.length > 200 || component.socket.length > 120
    || component.memoryType.length > 120 || component.note.length > 2_000
    || (component.manufacturer !== undefined && component.manufacturer.length > 100)
    || (component.description !== undefined && component.description.length > 10_000)) {
    throw new SavedConfigurationRequestError(
      status === 503
        ? "Katalog zawiera nieprawidłowe dane części. Spróbuj ponownie później."
        : "Jedna z części zawiera zbyt długi opis.",
      status,
    );
  }
  return component;
}

function indexCatalog(components: CatalogComponent[]): Map<string, CatalogComponent> {
  const index = new Map<string, CatalogComponent>();
  for (const component of components) {
    const id = comparableCatalogId(component.id);
    if (index.has(id)) throw new SavedConfigurationRequestError("Katalog zawiera niejednoznaczne identyfikatory części.", 503);
    index.set(id, component);
  }
  return index;
}

function normalizeConfigurationId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (/^[0-9a-f]{32}$/i.test(normalized)) {
    const lower = normalized.toLowerCase();
    return `${lower.slice(0, 8)}-${lower.slice(8, 12)}-${lower.slice(12, 16)}-${lower.slice(16, 20)}-${lower.slice(20)}`;
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized)
    ? normalized.toLowerCase()
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
