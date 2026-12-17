import { componentCategoryLabels, type ManualComponent } from "./drafts.ts";

export type CompatibilityState = "compatible" | "warning" | "unknown";

export interface CompatibilityCheck {
  state: CompatibilityState;
  title: string;
  detail: string;
}

export interface CompatibilityConflict {
  title: string;
  detail: string;
}

export interface OwnPartValidation {
  valid: boolean;
  detail?: string;
  socket?: string;
  memoryType?: string;
}

const comparableCategories = ["cpu", "motherboard", "memory"] as const;
type ComparableCategory = (typeof comparableCategories)[number];

const category = (components: ManualComponent[], name: ComparableCategory) =>
  components.find((component) => component.category === name);

/** Treat internal whitespace and casing as presentation differences only. */
export const normalizeSocket = (value: string): string | null => {
  if (/\b(?:UNKNOWN|UNSPECIFIED|NONE|N\/?A|TBD)\b/i.test(value)) return null;
  const normalized = value.trim().toLocaleUpperCase("en-US").replace(/\s+/g, "");
  return /^[A-Z]{1,8}\d{1,6}(?:\+|-\d{1,2})?$/.test(normalized) ? normalized : null;
};

/** Return one exact DDR family; LPDDR and mixed/unknown values stay unknown. */
export const normalizeMemoryType = (value: string): string | null => {
  const source = value.trim().toLocaleUpperCase("en-US");
  if (!source || /LPDDR|UNKNOWN|UNSPECIFIED|\bTBD\b/.test(source)) return null;
  const matches = [...source.matchAll(/(?:^|[^A-Z0-9])DDR([2-5])(?=$|[^A-Z0-9])/g)].map((match) => `DDR${match[1]}`);
  const unique = [...new Set(matches)];
  return unique.length === 1 ? unique[0] : null;
};

const socketCheck = (processor: ManualComponent | undefined, motherboard: ManualComponent | undefined): CompatibilityCheck => {
  if (!processor || !motherboard) {
    return { state: "unknown", title: "Socket procesora", detail: "Dodaj procesor i płytę główną, aby porównać socket." };
  }
  const processorSocket = normalizeSocket(processor.socket);
  const motherboardSocket = normalizeSocket(motherboard.socket);
  if (!processorSocket || !motherboardSocket) {
    return { state: "unknown", title: "Socket procesora", detail: "Brakuje rozpoznanego socketu procesora lub płyty głównej." };
  }
  if (processorSocket === motherboardSocket) {
    return { state: "compatible", title: "Socket procesora", detail: `Socket ${processor.socket.trim()} jest zgodny w podanych danych.` };
  }
  return { state: "warning", title: "Socket procesora", detail: `Procesor ma ${processor.socket.trim()}, a płyta ${motherboard.socket.trim()}. Wybór jest niezgodny.` };
};

const memoryCheck = (motherboard: ManualComponent | undefined, memory: ManualComponent | undefined): CompatibilityCheck => {
  if (!motherboard || !memory) {
    return { state: "unknown", title: "Typ pamięci RAM", detail: "Dodaj płytę główną i pamięć RAM, aby porównać typ pamięci." };
  }
  const motherboardMemory = normalizeMemoryType(motherboard.memoryType);
  const memoryMemory = normalizeMemoryType(memory.memoryType);
  if (!motherboardMemory || !memoryMemory) {
    return { state: "unknown", title: "Typ pamięci RAM", detail: "Brakuje jednoznacznego typu DDR płyty głównej lub pamięci RAM." };
  }
  if (motherboardMemory === memoryMemory) {
    return { state: "compatible", title: "Typ pamięci RAM", detail: `Typ ${memoryMemory} jest zgodny w podanych danych.` };
  }
  return { state: "warning", title: "Typ pamięci RAM", detail: `Płyta ma ${motherboardMemory}, a pamięć ${memoryMemory}. Wybór jest niezgodny.` };
};

/** Compatibility relationships between a candidate and the other selected parts. */
const candidateRelationChecks = (candidate: ManualComponent, existing: ManualComponent[]): CompatibilityCheck[] => {
  const others = existing.filter((part) => part.id !== candidate.id);
  switch (candidate.category) {
    case "cpu":
      return others.filter((part) => part.category === "motherboard").map((board) => socketCheck(candidate, board));
    case "motherboard":
      return [
        ...others.filter((part) => part.category === "cpu").map((cpu) => socketCheck(cpu, candidate)),
        ...others.filter((part) => part.category === "memory").map((memory) => memoryCheck(candidate, memory)),
      ];
    case "memory":
      return others.filter((part) => part.category === "motherboard").map((board) => memoryCheck(board, candidate));
    default:
      return [];
  }
};

/** Check only relationships touched by a new catalog choice. */
export const getCompatibilityConflict = (candidate: ManualComponent, existing: ManualComponent[]): CompatibilityConflict | null => {
  const conflict = candidateRelationChecks(candidate, existing).find(({ state }) => state === "warning");
  return conflict ? { title: conflict.title, detail: conflict.detail } : null;
};

/** True only when the candidate has at least one confirmed compatible relation. */
export const isConfirmedCompatible = (candidate: ManualComponent, existing: ManualComponent[]): boolean => {
  const checks = candidateRelationChecks(candidate, existing);
  return checks.length > 0 && checks.every(({ state }) => state === "compatible");
};

export const validateOwnPart = (part: ManualComponent): OwnPartValidation => {
  if (part.source !== "own" || !["cpu", "motherboard", "memory"].includes(part.category)) return { valid: true };
  const socket = part.category === "cpu" || part.category === "motherboard" ? normalizeSocket(part.socket) : undefined;
  const memoryType = part.category === "motherboard" || part.category === "memory" ? normalizeMemoryType(part.memoryType) : undefined;
  if ((part.category === "cpu" || part.category === "motherboard") && !socket) {
    return { valid: false, detail: "Podaj rozpoznany socket, np. AM5 albo LGA 1700." };
  }
  if ((part.category === "motherboard" || part.category === "memory") && !memoryType) {
    return { valid: false, detail: "Podaj dokładny typ pamięci DDR, np. DDR4 albo DDR5. LPDDR nie jest obsługiwane." };
  }
  return { valid: true, socket: socket ?? undefined, memoryType: memoryType ?? undefined };
};

export const getConfigurationValidationError = (components: ManualComponent[]): string | null => {
  for (const component of components) {
    const validation = validateOwnPart(component);
    if (!validation.valid) return `Własna część — ${componentCategoryLabels[component.category]}: ${validation.detail}`;
  }
  const conflict = components.flatMap((candidate, index) => {
    const otherParts = components.slice(0, index).concat(components.slice(index + 1));
    const result = getCompatibilityConflict(candidate, otherParts);
    return result ? [result] : [];
  })[0];
  return conflict ? `${conflict.title}: ${conflict.detail}` : null;
};

export const getCompatibilityChecks = (components: ManualComponent[]): CompatibilityCheck[] => {
  const checks: CompatibilityCheck[] = [];
  for (const [name, label] of [["cpu", "Procesor"], ["motherboard", "Płyta główna"], ["memory", "Pamięć RAM"]] as const) {
    const count = components.filter((component) => component.category === name).length;
    if (count > 1) {
      checks.push({ state: "warning", title: `Wiele elementów: ${label}`, detail: `Znaleziono ${count} wpisy. Wybierz jeden główny element, aby potwierdzić zgodność.` });
    }
  }
  const ownedCriticalParts = components.filter((component) =>
    component.source === "own"
      && ["cpu", "motherboard", "memory"].includes(component.category)
      && !validateOwnPart(component).valid,
  );
  if (ownedCriticalParts.length > 0) {
    checks.push({
      state: "unknown",
      title: "Kontrola zgodności niedostępna",
      detail: `Brak specyfikacji dla własnych części: ${ownedCriticalParts.map((part) => componentCategoryLabels[part.category]).join(", ")}. Sprawdź ręcznie socket, typ pamięci i zgodność chłodzenia przed zakupem.`,
    });
  }
  checks.push(socketCheck(category(components, "cpu"), category(components, "motherboard")));
  checks.push(memoryCheck(category(components, "motherboard"), category(components, "memory")));
  return checks;
};
