"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import type { PcPreviewPart } from "@/components/PcPreview";
import { partThumbnail } from "@/lib/pc-part-style";
import { comparableCatalogId } from "@/lib/configurator-catalog-fields";
import PartCategoryIcon from "@/components/PartCategoryIcon";
import { fetchCatalog, type ConfiguratorCatalogComponent } from "@/lib/catalog-client";
import {
  componentCategoryLabels,
  createComponentId,
  displayDate,
  emptyConfigurationDraft,
  MAX_CONFIGURATION_DESCRIPTION_LENGTH,
  type ComponentCategory,
  type ConfigurationDraft,
  type ManualComponent,
} from "@/lib/drafts";
import {
  configurationContentKey,
  configurationSnapshot,
  MAX_SAVED_CONFIGURATIONS,
  normalizeConfigurationName,
  parseSavedConfigurationLibrary,
  type ConfigurationSnapshot,
  type SavedConfiguration,
} from "@/lib/saved-configurations";
import {
  clearGuestConfigurationDraft,
  clearConfigurationHandoff,
  consumeConfigurationHandoff,
  CONFIGURATION_HANDOFF_KEY,
  readGuestConfigurationDraft,
  readConfigurationHandoff,
  prepareConfigurationHandoff,
  writeGuestConfigurationDraft,
} from "@/lib/configuration-handoff";
import { getCompatibilityChecks, getCompatibilityConflict, getConfigurationValidationError, isConfirmedCompatible, validateOwnPart } from "@/lib/compatibility";
import styles from "./Configurator.module.css";

const PcPreview = dynamic(() => import("@/components/PcPreview"), { ssr: false });
const categories: ConfigurableCategory[] = ["cpu", "motherboard", "memory", "gpu", "storage", "psu", "case", "cooling"];
const localDraftSavedNotice = "Zestaw zapisano lokalnie";
const restoredGuestDraftNotice = "Przywrócono lokalny zestaw. Zapisz go na koncie po zalogowaniu.";
const categoryIcons: Record<ComponentCategory, string> = {
  cpu: "CPU", motherboard: "MB", memory: "RAM", gpu: "GPU", storage: "SSD", psu: "PSU", case: "CASE", cooling: "FAN", other: "PC",
};
type ConfigurableCategory = Exclude<ComponentCategory, "other">;
type OwnEditableCategory = Extract<ComponentCategory, "cpu" | "motherboard" | "memory">;
type OwnEditorState = { category: OwnEditableCategory; socket: string; memoryType: string; error: string | null };
type SavedConfigurationDialogState = { type: "details" | "delete"; saved: SavedConfiguration } | null;
const categoryDescriptions: Record<ConfigurableCategory, string> = {
  cpu: "Wykonuje obliczenia i uruchamia programy. Socket procesora musi pasować do płyty głównej.",
  motherboard: "Łączy podzespoły i udostępnia gniazda dla procesora, pamięci oraz kart rozszerzeń.",
  memory: "Przechowuje dane używane w danej chwili przez system i aplikacje. Typ pamięci musi pasować do płyty.",
  gpu: "Renderuje obraz i przyspiesza zadania graficzne, 3D oraz obliczenia równoległe.",
  storage: "Przechowuje system, programy i pliki. Dobierz pojemność oraz format do swoich potrzeb.",
  psu: "Dostarcza energię wszystkim podzespołom. Dobierz moc zasilacza do poboru prądu zestawu.",
  case: "Mieści i chroni podzespoły oraz pomaga utrzymać właściwy przepływ powietrza.",
  cooling: "Odprowadza ciepło z procesora, aby utrzymać jego stabilną temperaturę podczas pracy.",
};

function PartThumbnail({ category, part, decorative = false }: { category: ConfigurableCategory; part?: ManualComponent; decorative?: boolean }) {
  const src = partThumbnail(category, part);
  return (
    <>
      <img
        key={src}
        className={styles.partThumbnail}
        src={src}
        alt={decorative ? "" : `Poglądowy wygląd części: ${componentCategoryLabels[category]}`}
        width={72}
        height={72}
        onError={(event) => { event.currentTarget.hidden = true; }}
      />
      <PartCategoryIcon category={category} className={styles.partFallback} />
    </>
  );
}

const asDraftComponent = (part: ConfiguratorCatalogComponent): ManualComponent => ({
  id: part.id,
  category: part.category,
  source: "catalog",
  name: part.name,
  manufacturer: part.manufacturer || "",
  description: part.description || "",
  price: typeof part.price === "number" && Number.isFinite(part.price) ? part.price : null,
  socket: part.socket || "",
  memoryType: part.memoryType || "",
  note: "",
});

const isOwnEditableCategory = (category: ComponentCategory): category is OwnEditableCategory =>
  category === "cpu" || category === "motherboard" || category === "memory";

type CatalogIndex = Map<string, ConfiguratorCatalogComponent>;

const currentProduct = (index: CatalogIndex, part: ManualComponent) => {
  if (part.source === "own") return undefined;
  const item = index.get(comparableCatalogId(part.id));
  return item?.category === part.category ? item : undefined;
};

const refreshDraft = (draft: ConfigurationDraft, index: CatalogIndex): ConfigurationDraft => ({
  ...draft,
  components: draft.components.map((part) => {
    const item = currentProduct(index, part);
    return item ? { ...asDraftComponent(item), note: part.note } : part;
  }),
});

const priceFormatter = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
const money = (value: number) => priceFormatter.format(value);
const resultsPerPage = 30;

type CatalogProductProps = {
  part: ConfiguratorCatalogComponent;
  onRemove?: () => void;
  hasSelection: boolean;
  disabledReason?: string;
  onChoose: (part: ConfiguratorCatalogComponent) => void;
};

const CatalogProduct = memo(function CatalogProduct({ part, onRemove, hasSelection, disabledReason, onChoose }: CatalogProductProps) {
  const selected = Boolean(onRemove);
  const action = selected ? "Usuń" : disabledReason ? "Niezgodny" : hasSelection ? "Zamień" : "Wybierz";
  const description = part.description || [part.socket && "Socket " + part.socket, part.memoryType].filter(Boolean).join(" · ") || "Szczegóły produktu nie są dostępne";
  return (
    <article className={`${styles.product} ${selected ? styles.productSelected : ""}`}>
      <span className={styles.productIcon}>{categoryIcons[part.category]}</span>
      <div className={styles.productInfo}>
        <span className={styles.maker}>{part.manufacturer || componentCategoryLabels[part.category]}{selected && " · Wybrano ✓"}</span>
        <strong>{part.name}</strong>
        <p>{description}</p>
      </div>
      <div className={styles.productBuy}>
        {typeof part.price === "number" && Number.isFinite(part.price) ? <strong>{money(part.price)}</strong> : <strong className={styles.unknownPrice}>Brak ceny</strong>}
        <button type="button" disabled={!selected && Boolean(disabledReason)} title={disabledReason} aria-label={[action, part.name, disabledReason].filter(Boolean).join(" · ")} onClick={onRemove ?? (() => onChoose(part))}>{action}</button>
        {disabledReason && <span className={styles.compatibilityReason} role="note">{disabledReason}</span>}
      </div>
    </article>
  );
});

const browserStorage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const draftKey = (draft: ConfigurationDraft) => configurationContentKey(configurationSnapshot(draft));
const emptyDraftKey = draftKey(emptyConfigurationDraft());
const canRestoreStoredDraft = (current: ConfigurationDraft, stored: ConfigurationDraft): boolean => {
  const currentKey = draftKey(current);
  return currentKey === emptyDraftKey || currentKey === draftKey(stored);
};

const prepareDraftForSave = (source: ConfigurationDraft): ConfigurationDraft => ({
  ...source,
  title: normalizeConfigurationName(source.title),
  description: (source.description ?? "").trim().slice(0, MAX_CONFIGURATION_DESCRIPTION_LENGTH),
  updatedAt: new Date().toISOString(),
});

type LibraryAccess = "loading" | "guest" | "ready" | "account-required" | "error";

const parseConfiguration = (value: unknown): SavedConfiguration | null => {
  const parsed = parseSavedConfigurationLibrary(JSON.stringify({
    version: 1,
    configurations: [value],
  }));
  return parsed.status === "valid" ? parsed.value.configurations[0] ?? null : null;
};

const readConfigurationsResponse = (value: unknown): SavedConfiguration[] | null => {
  if (!value || typeof value !== "object" || !Array.isArray((value as { configurations?: unknown }).configurations)) return null;
  const configurations = (value as { configurations: unknown[] }).configurations.map(parseConfiguration);
  return configurations.every((item): item is SavedConfiguration => item !== null) ? configurations : null;
};

export default function Configurator() {
  const [draft, setDraft] = useState<ConfigurationDraft>(emptyConfigurationDraft);
  const [savedConfigurations, setSavedConfigurations] = useState<SavedConfiguration[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<ConfigurationSnapshot>(() => configurationSnapshot(emptyConfigurationDraft()));
  const [libraryAccess, setLibraryAccess] = useState<LibraryAccess>("loading");
  const [notice, setNotice] = useState<{ message: string; success: boolean } | null>(null);
  const libraryNotice = notice?.message;
  const setLibraryNotice = useCallback((message: string | null, success = false) => {
    setNotice(message ? { message, success } : null);
  }, []);
  const [restoredHandoff, setRestoredHandoff] = useState(false);
  const guestDraftRaw = useRef<string | null>(null);
  const [hasLocalGuestDraft, setHasLocalGuestDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingTransition, setPendingTransition] = useState<{ type: "new" } | { type: "load"; id: string } | null>(null);
  const [savedConfigurationDialog, setSavedConfigurationDialog] = useState<SavedConfigurationDialogState>(null);
  const [savedDialogError, setSavedDialogError] = useState<string | null>(null);
  const [{ items: catalog, index: catalogIndex }, setCatalog] = useState<{ items: ConfiguratorCatalogComponent[]; index: CatalogIndex }>(() => ({ items: [], index: new Map() }));
  const catalogIndexRef = useRef<CatalogIndex>(new Map());
  const catalogRequest = useRef<AbortController | null>(null);
  const [compatibleOnly, setCompatibleOnly] = useState(false);
  const [resultLimit, setResultLimit] = useState(resultsPerPage);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ComponentCategory>("cpu");
  const libraryRequestIdRef = useRef(0);
  const draftRef = useRef(draft);
  const createRequestRef = useRef<{ key: string; id: string } | null>(null);
  const saveRequestInFlightRef = useRef(false);
  const deleteRequestRef = useRef(false);
  const savedDialogRef = useRef<HTMLDialogElement>(null);
  const savedDialogTriggerRef = useRef<HTMLElement | null>(null);
  const savedDialogWasOpenRef = useRef(false);
  const backdropPointerRef = useRef(false);
  const ownFormRef = useRef<HTMLFormElement>(null);
  const [search, setSearch] = useState("");
  const [ownEditor, setOwnEditor] = useState<OwnEditorState | null>(null);
  const [lastAddedCategory, setLastAddedCategory] = useState<ComponentCategory | null>(null);
  const previewRef = useRef<HTMLDetailsElement>(null);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [previewMounted, setPreviewMounted] = useState(false);
  const savedLibraryRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 760px)");
    const syncPreview = () => {
      setPreviewExpanded(!mobile.matches);
      if (!mobile.matches) setPreviewMounted(true);
    };
    syncPreview();
    mobile.addEventListener("change", syncPreview);
    return () => mobile.removeEventListener("change", syncPreview);
  }, []);

  useEffect(() => {
    if (!ownEditor) return;
    if (window.matchMedia("(max-width: 760px)").matches) setPreviewExpanded(false);
    document.getElementById("parts-catalog")?.scrollIntoView({ behavior: "smooth", block: "center" });
    const frame = window.requestAnimationFrame(() => ownFormRef.current?.querySelector<HTMLInputElement>("input")?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [ownEditor?.category]);

  useEffect(() => {
    if (libraryNotice) savedLibraryRef.current?.setAttribute("open", "");
  }, [libraryNotice]);

  useEffect(() => { draftRef.current = draft; }, [draft]);

  useEffect(() => {
    const dialog = savedDialogRef.current;
    if (savedConfigurationDialog) {
      if (dialog && !dialog.open) dialog.showModal();
      savedDialogWasOpenRef.current = true;
      return;
    }
    if (dialog?.open) dialog.close();
    if (savedDialogWasOpenRef.current) {
      savedDialogWasOpenRef.current = false;
      const trigger = savedDialogTriggerRef.current;
      if (trigger?.isConnected) trigger.focus();
      else document.getElementById("saved-configurations-title")?.focus();
      savedDialogTriggerRef.current = null;
    }
  }, [savedConfigurationDialog]);

  useEffect(() => {
    if (!savedConfigurationDialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [savedConfigurationDialog]);

  const loadCatalog = useCallback(async () => {
    catalogRequest.current?.abort();
    const controller = new AbortController();
    catalogRequest.current = controller;
    setLoading(true);
    setCatalogError(null);
    try {
      const items = await fetchCatalog(controller.signal);
      if (controller.signal.aborted) return;
      const index = new Map(items.map((item) => [comparableCatalogId(item.id), item]));
      catalogIndexRef.current = index;
      setCatalog({ items, index });
      setDraft((current) => refreshDraft(current, index));
    } catch {
      if (!controller.signal.aborted) setCatalogError("Nie udało się teraz pobrać części. Spróbuj ponownie za chwilę.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  const loadSavedConfigurations = useCallback(async () => {
    const requestId = ++libraryRequestIdRef.current;
    setLibraryAccess("loading");
    setLibraryNotice(null);
    const restoreGuestSlot = (consume: boolean): boolean => {
      const storage = browserStorage();
      const guestSlot = storage ? readGuestConfigurationDraft(storage) : null;
      guestDraftRaw.current = guestSlot?.raw ?? null;
      if (!storage || !guestSlot) {
        setHasLocalGuestDraft(false);
        return false;
      }
      setHasLocalGuestDraft(true);
      if (!canRestoreStoredDraft(draftRef.current, guestSlot.draft)) return false;
      const restored = refreshDraft(guestSlot.draft, catalogIndexRef.current);
      setDraft(restored);
      setActiveSavedId(null);
      setBaseline(configurationSnapshot(consume ? emptyConfigurationDraft() : restored));
      if (consume) {
        const cleared = clearGuestConfigurationDraft(storage, guestSlot.raw);
        if (cleared) guestDraftRaw.current = null;
        setHasLocalGuestDraft(!cleared && readGuestConfigurationDraft(storage) !== null);
        setRestoredHandoff(true);
      } else {
        setRestoredHandoff(false);
        setLibraryNotice(restoredGuestDraftNotice, true);
      }
      return true;
    };
    try {
      const response = await fetch("/api/v1/configurations", { cache: "no-store" });
      if (requestId !== libraryRequestIdRef.current) return;
      if (response.status === 401) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("guest");
        restoreGuestSlot(false);
        return;
      }
      if (response.status === 403) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("account-required");
        const storage = browserStorage();
        setHasLocalGuestDraft(Boolean(storage && readGuestConfigurationDraft(storage)));
        return;
      }
      if (!response.ok) throw new Error("Nie udało się pobrać zestawów z konta.");

      const body: unknown = await response.json();
      if (requestId !== libraryRequestIdRef.current) return;
      const configurations = readConfigurationsResponse(body);
      if (!configurations) throw new Error("Serwer zwrócił nieprawidłową listę zestawów.");

      let sessionResponse: Response | null = null;
      try {
        sessionResponse = await fetch("/api/v1/auth/session", { cache: "no-store" });
      } catch {
        // Loading the account library does not depend on profile details.
      }
      if (requestId !== libraryRequestIdRef.current) return;
      if (sessionResponse?.status === 401) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("guest");
        restoreGuestSlot(false);
        return;
      }
      if (sessionResponse?.status === 403) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("account-required");
        const storage = browserStorage();
        setHasLocalGuestDraft(Boolean(storage && readGuestConfigurationDraft(storage)));
        return;
      }
      if (sessionResponse?.ok) {
        try {
          const sessionBody = await sessionResponse.json() as { user?: { canSaveConfigurations?: unknown } };
          if (requestId !== libraryRequestIdRef.current) return;
          if (sessionBody.user?.canSaveConfigurations === false) {
            setSavedConfigurations([]);
            setActiveSavedId(null);
            setBaseline(configurationSnapshot(emptyConfigurationDraft()));
            setLibraryAccess("account-required");
            const storage = browserStorage();
            setHasLocalGuestDraft(Boolean(storage && readGuestConfigurationDraft(storage)));
            return;
          }
        } catch {
          // The account library remains available when profile details are unavailable.
        }
      }

      setSavedConfigurations(configurations);
      setLibraryAccess("ready");

      // The draft carried by this tab takes priority over another tab's local save.
      try {
        const storage = window.sessionStorage;
        const handoff = readConfigurationHandoff(storage);
        if (handoff) {
          if (!canRestoreStoredDraft(draftRef.current, handoff.draft)) return;
          const restored = consumeConfigurationHandoff(storage, browserStorage(), handoff);
          setHasLocalGuestDraft(restored.hasLocalDraft);
          setDraft(refreshDraft(restored.draft, catalogIndexRef.current));
          setActiveSavedId(null);
          setBaseline(configurationSnapshot(emptyConfigurationDraft()));
          setRestoredHandoff(true);
          return;
        }
        if (storage.getItem(CONFIGURATION_HANDOFF_KEY) !== null) clearConfigurationHandoff(storage);
      } catch {
        // Local drafts can still be available when session storage is disabled.
      }
      restoreGuestSlot(true);
    } catch {
      if (requestId !== libraryRequestIdRef.current) return;
      // On retry, an older local draft must not block restoration of this tab's handoff.
      let pending: ReturnType<typeof readConfigurationHandoff> = null;
      try { pending = readConfigurationHandoff(window.sessionStorage); } catch { /* Storage is optional. */ }
      if (pending && canRestoreStoredDraft(draftRef.current, pending.draft)) {
        setDraft(refreshDraft(pending.draft, catalogIndexRef.current));
      } else if (!pending) {
        restoreGuestSlot(false);
      }
      setLibraryAccess("error");
      setLibraryNotice("Nie udało się pobrać zestawów z Firebase. Bieżący konfigurator pozostaje otwarty.");
    }
  }, [setLibraryNotice]);

  useEffect(() => {
    void loadSavedConfigurations();
    void loadCatalog();
    return () => {
      catalogRequest.current?.abort();
      libraryRequestIdRef.current++;
    };
  }, [loadCatalog, loadSavedConfigurations]);
  const selected = useMemo(() => new Map(draft.components.map((part) => [part.category, part])), [draft.components]);
  const currentContent = useMemo(() => configurationSnapshot(draft), [draft]);
  const isDirty = configurationContentKey(currentContent) !== configurationContentKey(baseline);
  const sortedSavedConfigurations = useMemo(
    () => [...savedConfigurations].sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)),
    [savedConfigurations],
  );
  const activeSavedConfiguration = savedConfigurations.find((item) => item.id === activeSavedId);
  const primarySaveLabel = libraryAccess === "guest"
    ? hasLocalGuestDraft ? "Nadpisz szkic" : "Zapisz szkic"
    : activeSavedId !== null ? "Nadpisz zestaw" : "Zapisz nowy zestaw";
  const saveStatusText = isDirty
    ? "Niezapisane zmiany"
    : libraryAccess === "loading"
      ? "Ładowanie zapisów…"
      : libraryAccess === "guest"
        ? hasLocalGuestDraft && baseline.components.length > 0 ? "Szkic zapisany lokalnie" : "Tryb gościa"
        : libraryAccess === "account-required"
          ? "Wymagane konto użytkownika"
          : libraryAccess === "error"
            ? "Biblioteka niedostępna"
            : activeSavedConfiguration
              ? `Zapisano ${displayDate(activeSavedConfiguration.updatedAt)}`
              : activeSavedId
                ? "Zapis nie jest dostępny"
                : "Niezapisany zestaw";
  const activePart = selected.get(activeCategory);
  const pinnedPart = activePart && currentProduct(catalogIndex, activePart);
  const activeVisualCategory: ConfigurableCategory = activeCategory === "other" ? "cpu" : activeCategory;
  const selectedForCompatibility = useMemo(() => [...selected.values()], [selected]);
  const canFilterCompatibility = activeCategory === "motherboard"
    ? selected.has("cpu") || selected.has("memory")
    : (activeCategory === "cpu" || activeCategory === "memory") && selected.has("motherboard");
  const filteringCompatibility = compatibleOnly && canFilterCompatibility;
  const matchingParts = useMemo(() => {
    const terms = search.trim().toLocaleLowerCase("pl-PL").split(/\s+/).filter(Boolean);
    return catalog.filter((part) => {
      if (part.category !== activeCategory) return false;
      if (filteringCompatibility && !isConfirmedCompatible(asDraftComponent(part), selectedForCompatibility)) return false;
      if (!terms.length) return true;
      const text = [part.name, part.manufacturer, part.description, part.socket, part.memoryType].join(" ").toLocaleLowerCase("pl-PL");
      return terms.every((term) => text.includes(term));
    });
  }, [catalog, activeCategory, search, filteringCompatibility, selectedForCompatibility]);
  const listedParts = useMemo(() => pinnedPart
    ? matchingParts.filter((part) => part.id !== pinnedPart.id)
    : matchingParts, [matchingParts, pinnedPart]);
  const nextCategory = categories.find((category) => !selected.has(category));
  const canSuggestNextCategory = Boolean(lastAddedCategory && activeCategory === lastAddedCategory && selected.has(lastAddedCategory) && nextCategory);
  const selectedParts = useMemo(() => selectedForCompatibility.map((part) => ({
    id: part.id,
    category: part.category,
    source: part.source ?? "catalog",
    name: part.name,
    manufacturer: part.manufacturer,
    socket: part.socket,
    memoryType: part.memoryType,
    note: part.note,
  })), [selectedForCompatibility]);
  const previewParts = useMemo<PcPreviewPart[]>(() => categories.flatMap((category) => {
    const part = selected.get(category);
    return part ? [{ category, name: part.source === "own" ? "Mam własną część" : part.name, manufacturer: part.source === "own" ? "" : part.manufacturer || "", socket: part.socket, source: part.source ?? "catalog" }] : [];
  }), [selected]);
  const checks = useMemo(() => getCompatibilityChecks(selectedParts), [selectedParts]);
  const ownCount = selectedForCompatibility.filter((part) => part.source === "own" && part.category !== "other").length;
  const priceOf = (part: ManualComponent) => {
    const price = currentProduct(catalogIndex, part)?.price;
    return !loading && !catalogError && typeof price === "number" && Number.isFinite(price) && price >= 0 ? price : null;
  };
  const prices = selectedForCompatibility.filter((part) => part.category !== "other").map(priceOf)
    .filter((price) => price !== null);
  const total = prices.reduce((sum, price) => sum + price, 0);
  const representedCategories = categories.filter((category) => selected.has(category)).length;
  const missingPrices = representedCategories - prices.length - ownCount;

  const updateParts = (components: ManualComponent[]) => {
    setDraft((current) => ({ ...current, components, updatedAt: new Date().toISOString() }));
    setLibraryNotice(null);
    previewRef.current?.scrollTo({ top: 0 });
  };

  const choosePart = useCallback((part: ConfiguratorCatalogComponent) => {
    const chosen = asDraftComponent(part);
    const conflict = getCompatibilityConflict(chosen, draftRef.current.components);
    if (conflict) {
      setLibraryNotice(`${conflict.title}: ${conflict.detail}`);
      return;
    }
    setDraft((current) => getCompatibilityConflict(chosen, current.components) ? current : ({
      ...current,
      components: [...current.components.filter((item) => item.category !== part.category), chosen],
      updatedAt: new Date().toISOString(),
    }));
    setLibraryNotice(null);
    setOwnEditor(null);
    setLastAddedCategory(part.category);
    previewRef.current?.scrollTo({ top: 0 });
  }, [setLibraryNotice]);

  const openOwnEditor = (category: OwnEditableCategory) => {
    setActiveCategory(category);
    setSearch("");
    const current = selected.get(category);
    setOwnEditor({ category, socket: current?.source === "own" ? current.socket : "", memoryType: current?.source === "own" ? current.memoryType : "", error: null });
  };

  const submitOwnPart = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ownEditor) return;
    const current = draft.components.find((part) => part.category === ownEditor.category && part.source === "own");
    const candidate: ManualComponent = current ? {
      ...current,
      socket: ownEditor.socket,
      memoryType: ownEditor.memoryType,
    } : {
      id: createComponentId(),
      category: ownEditor.category,
      source: "own",
      name: "Mam własną część",
      manufacturer: "",
      description: "",
      price: null,
      socket: ownEditor.socket,
      memoryType: ownEditor.memoryType,
      note: "",
    };
    const validation = validateOwnPart(candidate);
    if (!validation.valid) {
      setOwnEditor((currentEditor) => currentEditor ? { ...currentEditor, error: validation.detail ?? "Uzupełnij wymagane parametry." } : currentEditor);
      return;
    }
    const normalizedCandidate = { ...candidate, socket: validation.socket ?? "", memoryType: validation.memoryType ?? "" };
    const conflict = getCompatibilityConflict(normalizedCandidate, draft.components.filter((part) => part.category !== ownEditor.category));
    if (conflict) {
      setOwnEditor((currentEditor) => currentEditor ? { ...currentEditor, error: `${conflict.title}: ${conflict.detail}` } : currentEditor);
      return;
    }
    updateParts([...draft.components.filter((part) => part.category !== ownEditor.category), normalizedCandidate]);
    setOwnEditor(null);
    setLastAddedCategory(ownEditor.category);
  };

  const chooseOwnPart = (category: ComponentCategory) => {
    if (isOwnEditableCategory(category)) {
      openOwnEditor(category);
      return;
    }
    setActiveCategory(category);
    setSearch("");
    updateParts([
      ...draft.components.filter((part) => part.category !== category),
      {
        id: createComponentId(),
        category,
        source: "own",
        name: "Mam własną część",
        manufacturer: "",
        description: "",
        price: null,
        socket: "",
        memoryType: "",
        note: "",
      },
    ]);
    setLastAddedCategory(category);
  };

  const validateDraftBeforeSave = (): boolean => {
    const error = getConfigurationValidationError(draft.components);
    if (!error) return true;
    setLibraryNotice(`Nie można zapisać zestawu: ${error}`);
    return false;
  };

  const storeGuestDraft = (next: ConfigurationDraft): boolean => {
    const storage = browserStorage();
    if (storage) {
      const current = readGuestConfigurationDraft(storage);
      if (current && current.raw !== guestDraftRaw.current &&
          !window.confirm("Szkic w tej przeglądarce zmienił się w innej karcie. Nadpisać go bieżącym zestawem?")) return false;
      if (writeGuestConfigurationDraft(storage, next)) {
        guestDraftRaw.current = readGuestConfigurationDraft(storage)?.raw ?? null;
        setHasLocalGuestDraft(true);
        return true;
      }
    }
    setLibraryNotice("Nie udało się zapisać szkicu. Sprawdź ustawienia pamięci przeglądarki.");
    return false;
  };

  const removeGuestDraft = () => {
    const storage = browserStorage();
    if (!window.confirm("Usunąć lokalny szkic z tej przeglądarki? Bieżący zestaw pozostanie otwarty.")) return;
    if (!storage || !guestDraftRaw.current || !clearGuestConfigurationDraft(storage, guestDraftRaw.current)) {
      setLibraryNotice("Nie usunięto szkicu. Sprawdź, czy nie zmienił się w innej karcie.");
      return;
    }
    guestDraftRaw.current = null;
    setHasLocalGuestDraft(false);
    setBaseline(configurationSnapshot(emptyConfigurationDraft()));
    setLibraryNotice("Usunięto lokalny szkic z przeglądarki.", true);
  };

  const requestSignIn = () => {
    const next = draftKey(draft) === emptyDraftKey ? null : prepareDraftForSave(draft);
    if (next && !validateDraftBeforeSave()) return;
    let session: Storage | null = null;
    try {
      session = window.sessionStorage;
    } catch {
      // Access to sessionStorage itself can be blocked.
    }
    if (!prepareConfigurationHandoff(session, browserStorage(), next)) {
      setLibraryNotice("Nie można przenieść zestawu do logowania. Zapisz szkic lokalnie lub włącz pamięć sesji w przeglądarce.");
      return;
    }
    window.location.assign("/?returnTo=%2Fkonfigurator");
  };

  const saveDraft = async (mode: "update" | "copy" = "update") => {
    if (saveRequestInFlightRef.current || deleteRequestRef.current || saving || libraryAccess === "loading") return;
    if (!validateDraftBeforeSave()) return;
    if (libraryAccess === "guest") {
      const localDraft = prepareDraftForSave(draft);
      if (!storeGuestDraft(localDraft)) return;
      setDraft((current) => configurationContentKey(configurationSnapshot(current)) === configurationContentKey(configurationSnapshot(draft)) ? localDraft : current);
      setBaseline(configurationSnapshot(localDraft));
      setPendingTransition(null);
      setLibraryNotice(localDraftSavedNotice, true);
      return;
    }
    if (libraryAccess === "account-required") {
      setLibraryNotice("Ta sesja nie jest powiązana z kontem klienta. Wyloguj się i zaloguj na konto użytkownika.");
      return;
    }
    if (libraryAccess !== "ready" || !navigator.onLine) {
      setLibraryNotice("Nie udało się połączyć z Firebase. Spróbuj ponownie, gdy połączenie będzie dostępne.");
      return;
    }

    const next = prepareDraftForSave(draft);
    const snapshotKey = configurationContentKey(configurationSnapshot(next));
    const requestGeneration = libraryRequestIdRef.current;
    const isUpdate = mode === "update" && activeSavedId !== null;
    if (!isUpdate && savedConfigurations.length >= MAX_SAVED_CONFIGURATIONS) {
      setLibraryNotice(`Osiągnięto limit ${MAX_SAVED_CONFIGURATIONS} zapisanych zestawów. Usuń jeden, aby dodać nowy.`);
      return;
    }
    let url = "/api/v1/configurations";
    let method = "POST";
    const body: Record<string, unknown> = { title: next.title, description: next.description, components: next.components };

    if (isUpdate) {
      url += "/" + encodeURIComponent(activeSavedId as string);
      method = "PUT";
    } else {
      const key = mode + ":" + configurationContentKey(configurationSnapshot(next));
      if (!createRequestRef.current || createRequestRef.current.key !== key) {
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
          (byte) => byte.toString(16).padStart(2, "0")).join("");
        createRequestRef.current = { key, id };
      }
      body.requestId = createRequestRef.current.id;
    }

    saveRequestInFlightRef.current = true;
    setSaving(true);
    try {
      const response = await fetch(url, {
        method,
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (requestGeneration !== libraryRequestIdRef.current) return;
      const payload: unknown = await response.json().catch(() => null);
      if (requestGeneration !== libraryRequestIdRef.current) return;
      if (response.status === 401) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("guest");
        setLibraryNotice("Sesja wygasła. Zaloguj się ponownie, aby zapisać zestaw.");
        return;
      }
      if (response.status === 403) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("account-required");
        setLibraryNotice("Ta sesja nie jest powiązana z kontem klienta. Zaloguj się na konto użytkownika.");
        return;
      }
      if (response.status === 404 && isUpdate) {
        setSavedConfigurations((current) => current.filter((item) => item.id !== activeSavedId));
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryNotice("Tego zapisu nie ma już na koncie. Możesz zapisać nowy zestaw.");
        return;
      }
      if (!response.ok) {
        const error = payload && typeof payload === "object" && typeof (payload as { error?: unknown }).error === "string"
          ? (payload as { error: string }).error
          : "Nie udało się zapisać zestawu w Firebase. Spróbuj ponownie.";
        setLibraryNotice(error);
        return;
      }

      const saved = parseConfiguration(payload && typeof payload === "object" ? (payload as { configuration?: unknown }).configuration : null);
      if (!saved) {
        setLibraryNotice("Firebase odpowiedział bez prawidłowego zapisu. Odśwież bibliotekę przed kolejną próbą.");
        return;
      }

      setSavedConfigurations((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved];
      });
      const savedDraft: ConfigurationDraft = {
        version: 1,
        title: saved.title,
        description: saved.description ?? "",
        components: saved.components,
        updatedAt: saved.updatedAt,
      };
      setDraft((current) => configurationContentKey(configurationSnapshot(current)) === snapshotKey ? savedDraft : current);
      setActiveSavedId(saved.id);
      setBaseline(configurationSnapshot(savedDraft));
      setPendingTransition(null);
      setLibraryAccess("ready");
      setRestoredHandoff(false);
      setLibraryNotice(isUpdate ? "Zaktualizowano zestaw na koncie." : mode === "copy" ? "Zapisano kopię zestawu na koncie." : "Zapisano nowy zestaw na koncie.", true);
      if (!isUpdate) createRequestRef.current = null;
    } catch {
      if (requestGeneration === libraryRequestIdRef.current) {
        setLibraryNotice("Nie udało się połączyć z Firebase. Zestaw pozostał w edytorze, spróbuj ponownie.");
      }
    } finally {
      saveRequestInFlightRef.current = false;
      setSaving(false);
    }
  };

  const resetSelection = () => {
    setCompatibleOnly(false);
    setOwnEditor(null);
    setLastAddedCategory(null);
    setActiveCategory("cpu");
    setSearch("");
    setResultLimit(resultsPerPage);
  };

  const loadSavedConfiguration = (id: string) => {
    const saved = savedConfigurations.find((item) => item.id === id);
    if (!saved) return;
    const savedDraft: ConfigurationDraft = {
      version: 1,
      title: saved.title,
      description: saved.description ?? "",
      components: saved.components,
      updatedAt: saved.updatedAt,
    };
    resetSelection();
    const restored = refreshDraft(savedDraft, catalogIndexRef.current);
    setDraft(restored);
    setActiveSavedId(saved.id);
    setBaseline(configurationSnapshot(restored));
    setPendingTransition(null);
    setRestoredHandoff(false);
    setLibraryNotice(null);
  };

  const startNewConfiguration = () => {
    resetSelection();
    const next = emptyConfigurationDraft();
    setDraft(next);
    setActiveSavedId(null);
    setBaseline(configurationSnapshot(next));
    setPendingTransition(null);
    setRestoredHandoff(false);
    setLibraryNotice(null);
  };

  const requestLoadSavedConfiguration = (id: string) => {
    if (saving || saveRequestInFlightRef.current) return;
    if (isDirty) setPendingTransition({ type: "load", id });
    else loadSavedConfiguration(id);
  };

  const openSavedConfigurationDialog = (type: "details" | "delete", saved: SavedConfiguration, trigger: HTMLElement) => {
    if (saving || saveRequestInFlightRef.current || deleteRequestRef.current) return;
    savedDialogTriggerRef.current = trigger;
    setSavedDialogError(null);
    setSavedConfigurationDialog({ type, saved });
  };

  const closeSavedConfigurationDialog = () => {
    if (deleteRequestRef.current) return;
    setSavedDialogError(null);
    setSavedConfigurationDialog(null);
  };

  const confirmDeleteSavedConfiguration = async (id: string): Promise<boolean> => {
    if (deleteRequestRef.current || saveRequestInFlightRef.current) return false;
    deleteRequestRef.current = true;
    setPendingTransition(null);
    setDeleting(true);
    const requestGeneration = libraryRequestIdRef.current;
    setSavedDialogError(null);
    try {
      const response = await fetch("/api/v1/configurations/" + encodeURIComponent(id), {
        method: "DELETE",
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      });
      if (requestGeneration !== libraryRequestIdRef.current) return false;
      if (response.status === 401) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("guest");
        const message = "Sesja wygasła. Zaloguj się ponownie, aby zarządzać zapisanymi zestawami.";
        setSavedDialogError(message);
        return false;
      }
      if (response.status === 403) {
        setSavedConfigurations([]);
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        setLibraryAccess("account-required");
        const message = "Ta sesja nie jest powiązana z kontem klienta.";
        setSavedDialogError(message);
        return false;
      }
      if (response.status === 404) {
        setSavedConfigurations((current) => current.filter((item) => item.id !== id));
        if (activeSavedId === id) {
          setActiveSavedId(null);
          setBaseline(configurationSnapshot(emptyConfigurationDraft()));
        }
        setLibraryNotice("Ten zestaw nie istnieje już w bibliotece.");
        return true;
      }
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        if (requestGeneration !== libraryRequestIdRef.current) return false;
        const message = payload && typeof payload === "object" && typeof (payload as { error?: unknown }).error === "string"
          ? (payload as { error: string }).error
          : "Nie udało się usunąć zestawu z Firebase. Spróbuj ponownie.";
        setSavedDialogError(message);
        setLibraryNotice(message);
        return false;
      }

      setSavedConfigurations((current) => current.filter((item) => item.id !== id));
      if (activeSavedId === id) {
        setActiveSavedId(null);
        setBaseline(configurationSnapshot(emptyConfigurationDraft()));
      }
      setLibraryNotice("Usunięto zestaw z konta.", true);
      return true;
    } catch {
      if (requestGeneration === libraryRequestIdRef.current) {
        const message = "Nie udało się potwierdzić usunięcia. Spróbuj ponownie.";
        setSavedDialogError(message);
        setLibraryNotice(message);
      }
      return false;
    } finally {
      deleteRequestRef.current = false;
      setDeleting(false);
    }
  };
  const requestNewConfiguration = () => {
    if (saving || saveRequestInFlightRef.current) return;
    if (isDirty) setPendingTransition({ type: "new" });
    else startNewConfiguration();
  };

  const continuePendingTransition = () => {
    if (saving || saveRequestInFlightRef.current) return;
    if (pendingTransition?.type === "new") startNewConfiguration();
    else if (pendingTransition?.type === "load") loadSavedConfiguration(pendingTransition.id);
  };

  const activateCategory = useCallback((category: ComponentCategory) => {
    setOwnEditor(null);
    setResultLimit(resultsPerPage);
    setActiveCategory(category);
    setSearch("");
  }, []);

  const openLibrary = () => {
    const library = savedLibraryRef.current;
    if (!library) return;
    library.open = true;
    library.querySelector("input")?.focus({ preventScroll: true });
    library.scrollIntoView({ block: "start" });
  };

  const focusCatalog = () => {
    if (window.matchMedia("(max-width: 760px)").matches) setPreviewExpanded(false);
    document.getElementById("parts-catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div><p className={styles.eyebrow}>PCMAKER <span>/</span> BUDOWANIE ZESTAWU</p><h1>Konfigurator komputera</h1><p className={styles.lede}>Wybierz części z katalogu i kliknij element komputera, żeby zobaczyć jego status.</p></div>
        <div className={styles.saveBox}><span><i className={styles.liveDot} />{saveStatusText}</span></div>
      </header>

      <details className={styles.savedLibrary} ref={savedLibraryRef}>
        <summary className={styles.libraryToggle} id="saved-configurations-title">
          <span className={styles.libraryIcon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5v-15Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="M5 6h11M8.5 9.5h7M8.5 12.5h7M5 20.5A2.5 2.5 0 0 1 7.5 18H19" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          <span className={styles.librarySummaryTitle}>Zapisane zestawy</span>
          <span className={styles.librarySummaryMeta}>
            {libraryAccess === "ready" && savedConfigurations.length >= MAX_SAVED_CONFIGURATIONS - 1 && <span className={styles.libraryCount} title={`Limit ${MAX_SAVED_CONFIGURATIONS} zestawów`} aria-label={`${savedConfigurations.length} z ${MAX_SAVED_CONFIGURATIONS} zapisanych zestawów`}>{savedConfigurations.length} / {MAX_SAVED_CONFIGURATIONS}</span>}
            <span className={`${styles.localStorageNote} ${libraryAccess === "guest" && hasLocalGuestDraft ? styles.localDraftStatus : ""}`}>
              {libraryAccess === "guest" && hasLocalGuestDraft ? <svg aria-hidden="true" className={styles.localWarningIcon} viewBox="0 0 16 16" fill="none"><path d="M8 1.5 14.3 13H1.7L8 1.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="M8 5.2v3.9m0 1.8v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg> : <i className={styles.liveDot} />}
              {libraryAccess === "ready" ? "Zapisane na koncie" : libraryAccess === "guest" ? hasLocalGuestDraft ? "Szkic lokalny" : "Wymagane logowanie" : libraryAccess === "account-required" ? "Konto użytkownika" : libraryAccess === "error" ? "Firebase niedostępne" : "Ładowanie zapisów…"}
            </span>
            {libraryNotice === restoredGuestDraftNotice && <span className={styles.restoredGuestNotice} role="status">{restoredGuestDraftNotice}</span>}
          </span>
        </summary>
        <div className={styles.libraryContent}>
        <div className={styles.libraryEditor}>
          <label className={styles.configurationName}><span>Nazwa zestawu</span><input value={draft.title} maxLength={80} onChange={(event) => { setDraft((current) => ({ ...current, title: event.target.value, updatedAt: new Date().toISOString() })); setLibraryNotice(null); }} placeholder="Mój zestaw" /></label>
          <div className={styles.libraryButtons}>
            <button type="button" className={styles.libraryPrimary} disabled={saving || libraryAccess === "loading" || (libraryAccess === "ready" && savedConfigurations.length >= MAX_SAVED_CONFIGURATIONS && !activeSavedId)} onClick={() => { void saveDraft(); }}>{saving ? "Zapisywanie…" : primarySaveLabel}</button>
            {libraryAccess === "ready" && activeSavedConfiguration && <button type="button" disabled={saving || savedConfigurations.length >= MAX_SAVED_CONFIGURATIONS} onClick={() => { void saveDraft("copy"); }}>Zapisz jako kopię</button>}
            {libraryAccess === "guest" && hasLocalGuestDraft && <button type="button" onClick={removeGuestDraft}>Usuń lokalny szkic</button>}
            <button type="button" onClick={requestNewConfiguration}>Nowy zestaw</button>
          </div>
          <label className={styles.configurationDescription}>
            <span>Opis</span>
            <span className={styles.descriptionField}>
              <span aria-hidden="true" className={styles.descriptionSizer}>{draft.description ?? ""}{" "}</span>
              <textarea value={draft.description ?? ""} maxLength={MAX_CONFIGURATION_DESCRIPTION_LENGTH} rows={1} onChange={(event) => { setDraft((current) => ({ ...current, description: event.target.value, updatedAt: new Date().toISOString() })); setLibraryNotice(null); }} placeholder="Na przykład: komputer do pracy i gier" />
            </span>
          </label>
        </div>
        {notice && libraryNotice !== localDraftSavedNotice && libraryNotice !== restoredGuestDraftNotice && (
          <p className={styles.libraryMessage + " " + (notice.success ? styles.librarySuccess : styles.libraryError)} role={notice.success ? "status" : "alert"}>
            {notice.message}
          </p>
        )}
        {libraryAccess === "ready" && savedConfigurations.length >= MAX_SAVED_CONFIGURATIONS && <p className={styles.libraryWarning} role="status">{savedConfigurations.length === MAX_SAVED_CONFIGURATIONS ? `Masz już ${MAX_SAVED_CONFIGURATIONS} z ${MAX_SAVED_CONFIGURATIONS} zapisów. Możesz tworzyć robocze szkice, edytować lub usuwać zapisane zestawy; aby zapisać kolejny na koncie, usuń jeden.` : `Biblioteka zawiera ${savedConfigurations.length} zapisów, czyli więcej niż obecny limit ${MAX_SAVED_CONFIGURATIONS}. Możesz tworzyć szkice oraz edytować i usuwać istniejące zestawy.`}</p>}
        {hasLocalGuestDraft && libraryAccess === "error" && <p className={styles.libraryWarning} role="status">Lokalny szkic pozostał w tej przeglądarce i jest otwarty. Po przywróceniu połączenia możesz zalogować się, aby zapisać go na koncie.</p>}
        {libraryAccess === "guest" && <div className={styles.accountPrompt}>
          <div>
            {libraryNotice === localDraftSavedNotice && <span className={styles.localDraftNotice} role="status"><strong>{localDraftSavedNotice}</strong><span>Szkic jest zapisany w tej przeglądarce.</span></span>}
            <span>Szkic lokalny jest widoczny dla innych osób korzystających z tego profilu przeglądarki.</span>
            <strong>Zaloguj się, aby otworzyć zestaw na koncie</strong><span>{hasLocalGuestDraft ? "Lokalny szkic otworzy się po zalogowaniu. Zapis na koncie potwierdzisz osobno." : "Zapisz lokalny szkic jednym kliknięciem; po zalogowaniu otworzy się w konfiguratorze, a zapis na koncie potwierdzisz osobno."}</span>
          </div>
          <button type="button" onClick={requestSignIn}>Zaloguj się lub utwórz konto</button>
        </div>}
        {libraryAccess === "account-required" && <p className={styles.libraryWarning} role="status">Ta sesja nie jest powiązana z kontem klienta. Wyloguj się i zaloguj na konto użytkownika, aby zapisywać zestawy.</p>}
        {libraryAccess === "error" && <p className={styles.libraryError} role="alert">Nie udało się pobrać zestawów z Firebase. <button type="button" onClick={() => { void loadSavedConfigurations(); }}>Spróbuj ponownie</button></p>}
        {restoredHandoff && libraryAccess === "ready" && <p className={styles.librarySuccess} role="status">Przywrócono szkic sprzed logowania. {hasLocalGuestDraft ? "Lokalny szkic pozostał w przeglądarce. " : ""}Użyj przycisku „{primarySaveLabel}”, aby zapisać zestaw na koncie.</p>}
        {hasLocalGuestDraft && libraryAccess === "ready" && !restoredHandoff && <p className={styles.libraryWarning} role="status">Lokalny szkic pozostał w przeglądarce. Bieżący zestaw jest nadal otwarty.</p>}
        {pendingTransition && <div className={styles.discardConfirm} role="alert"><span>Masz niezapisane zmiany. {pendingTransition.type === "new" ? "Rozpoczęcie nowego zestawu" : "Wczytanie innego zestawu"} je odrzuci.</span><div><button type="button" className={styles.discardAction} onClick={continuePendingTransition}>Odrzuć i kontynuuj</button><button type="button" onClick={() => setPendingTransition(null)}>Zostań przy tym zestawie</button></div></div>}
        {libraryAccess === "ready" && <div className={styles.savedConfigurationList} aria-label="Lista zapisanych konfiguracji">
          {sortedSavedConfigurations.length === 0 ? <div className={styles.emptySavedList}><span className={styles.emptySavedIcon} aria-hidden="true">＋</span><strong>Twoja kolekcja czeka na pierwszy zestaw</strong><span>Zapisz bieżący komputer, aby wrócić do niego później.</span></div> : sortedSavedConfigurations.map((saved) => <article className={`${styles.savedConfiguration} ${saved.id === activeSavedId ? styles.savedConfigurationActive : ""}`} key={saved.id}>
            <div className={styles.savedCardHeader}>
              <span className={styles.savedPcIcon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="4" width="12" height="16" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M7 8h5M7 11h5M7 14h5M7 17h1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M18 8h2.5v8H18a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.6"/><circle cx="18.8" cy="12" r=".7" fill="currentColor"/></svg></span>
              <div className={styles.savedConfigurationInfo}><strong title={saved.title}>{saved.title}</strong><span>{displayDate(saved.updatedAt)} <i>·</i> {saved.components.length} {saved.components.length === 1 ? "część" : "części"}</span></div>
              {saved.id === activeSavedId && <span className={styles.currentConfiguration}><i />Aktywny</span>}
            </div>
            <div className={styles.savedCardActions}>
              <button type="button" className={styles.savedPartsButton} aria-label={`Podgląd części zestawu ${saved.title}`} title={`Podgląd części zestawu ${saved.title}`} onClick={(event) => openSavedConfigurationDialog("details", saved, event.currentTarget)}>Podgląd</button>
              <button type="button" className={styles.savedLoadButton} aria-label={`${saved.id === activeSavedId ? "Wczytaj ponownie" : "Wczytaj zestaw"} ${saved.title}`} title={`${saved.id === activeSavedId ? "Wczytaj ponownie" : "Wczytaj zestaw"} ${saved.title}`} onClick={() => requestLoadSavedConfiguration(saved.id)}>{saved.id === activeSavedId ? "Wczytaj ponownie" : "Wczytaj"}</button>
              <button type="button" className={styles.savedDeleteButton} aria-label={`Usuń zestaw ${saved.title}`} title={`Usuń zestaw ${saved.title}`} onClick={(event) => openSavedConfigurationDialog("delete", saved, event.currentTarget)}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 7h15M9 7V4.5h6V7m-8.5 0 .8 12h9.4l.8-12M10 10.5v5.5m4-5.5v5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
            </div>
          </article>)}
        </div>}
        </div>
      </details>

      <section className={styles.builder}>
        <div className={styles.previewColumn}>
          <details ref={previewRef} className={styles.previewDisclosure} open={previewExpanded} onToggle={(event) => {
            setPreviewExpanded(event.currentTarget.open);
            if (event.currentTarget.open) setPreviewMounted(true);
          }}>
            <summary className={styles.previewToggle}><span className={styles.previewToggleText}>Podgląd 3D · {representedCategories}/8 · {activePart?.name ?? componentCategoryLabels[activeCategory]}</span></summary>
            <section className={styles.studio} aria-label="Interaktywny podgląd komputera">
              <div className={styles.previewPane}>{previewMounted && <PcPreview selectedParts={previewParts} activeCategory={activeCategory} onSelectCategory={activateCategory} />}</div>
              <details className={styles.partDetails}>
                <summary className={styles.partToggle}>
                  <PartCategoryIcon category={activeVisualCategory} />
                  Szczegóły części · {componentCategoryLabels[activeCategory]}
                </summary>
                <div className={styles.partBody}>
                  <PartThumbnail category={activeVisualCategory} part={activePart} />
                  <div className={styles.partCopy} aria-live="polite">
                    {activePart && <strong>{activePart.source === "own" ? "Własna część" : activePart.name}</strong>}
                    <p>{[activePart?.socket, activePart?.memoryType].filter(Boolean).join(" · ") || categoryDescriptions[activeVisualCategory]}</p>
                  </div>
                  <div className={styles.partActions}>
                    <button type="button" onClick={focusCatalog}>{activePart ? "Zmień część" : "Wybierz z katalogu"}</button>
                    {activePart ? (
                      <button type="button" onClick={() => updateParts(draft.components.filter((part) => part.category !== activeCategory))}>Usuń</button>
                    ) : (
                      <button type="button" onClick={() => chooseOwnPart(activeCategory)}>Mam własną</button>
                    )}
                  </div>
                </div>
              </details>
            </section>
          </details>
        </div>
        <div className={styles.builderMain}>
          <div className={styles.sectionHead}><div><p className={styles.eyebrow}>01 / PODZESPOŁY</p><h2>Wybierz część</h2></div><span className={styles.progress}>{representedCategories} <i>/ 8</i></span></div>
          <div className={styles.categoryGrid} role="group" aria-label="Kategorie podzespołów">
            {categories.map((category) => {
              const part = selected.get(category);
              const model = part?.source === "own" ? "Własna część" : part?.name.replace(/^(\S+(?:\s+\S+)?)\s+\1(?=\s)/i, "$1");
              return <button key={category} type="button" aria-pressed={activeCategory === category} aria-label={`${componentCategoryLabels[category]}${activeCategory === category ? ", aktualnie przeglądana" : ""}${part ? `, wybrano ${part.source === "own" ? "własną część" : part.name}` : ", nie wybrano"}`} className={`${styles.category} ${activeCategory === category ? styles.categoryActive : ""} ${part ? styles.categoryChosen : ""}`} onClick={() => activateCategory(category)}>
                <span className={styles.categoryIcon}><PartThumbnail category={category} part={part} decorative /></span>
                <span className={styles.categoryLabel}>{componentCategoryLabels[category]}</span>
                <span className={styles.categoryArrow} aria-hidden="true">{part ? "✓" : "＋"}</span>
                <span className={styles.categoryModel} title={model}>{model || "Nie wybrano"}</span>
              </button>;
            })}
          </div>

          <div className={styles.catalogPanel} id="parts-catalog">
            <div className={styles.catalogHead}>
              <div><p className={styles.eyebrow}>KATALOG CZĘŚCI</p><h3>{componentCategoryLabels[activeCategory]}</h3></div>
              <div className={styles.catalogTools}>
                {canFilterCompatibility && (
                  <button
                    className={styles.compatibleFilter}
                    type="button"
                    aria-pressed={filteringCompatibility}
                    title="Pokaż tylko modele z potwierdzoną zgodnością gniazda procesora lub typu pamięci RAM"
                    onClick={() => { setCompatibleOnly(!compatibleOnly); setResultLimit(resultsPerPage); }}
                  >
                    <span aria-hidden="true">{filteringCompatibility ? "✓" : ""}</span>
                    Tylko zgodne
                  </button>
                )}
                <label className={styles.search}>
                  <span aria-hidden="true">⌕</span>
                  <input type="search" maxLength={120} value={search} onChange={(event) => { setSearch(event.target.value); setResultLimit(resultsPerPage); }} placeholder="Szukaj modelu" aria-label="Szukaj części" />
                </label>
              </div>
            </div>
            {pinnedPart && (
              <CatalogProduct
                part={pinnedPart}
                hasSelection
                onChoose={choosePart}
                onRemove={() => updateParts(draft.components.filter((item) => item.category !== activeCategory))}
              />
            )}
            <div className={`${styles.ownCatalogRow} ${activePart?.source === "own" ? styles.ownCatalogRowSelected : ""}`}>
              <span className={styles.ownCatalogIcon}><PartCategoryIcon category={activeVisualCategory} /></span>
              {ownEditor?.category === activeCategory ? <form ref={ownFormRef} className={styles.ownCatalogForm} aria-label={`Parametry własnej części: ${componentCategoryLabels[activeCategory]}`} onSubmit={submitOwnPart}>
                <span className={styles.ownCatalogCopy}><strong>Własna część — uzupełnij parametry</strong><small>Podaj parametry potrzebne do sprawdzenia zgodności.</small></span>
                <div className={styles.ownCatalogFields}>
                  {(activeCategory === "cpu" || activeCategory === "motherboard") && <label className={styles.ownCatalogField}><span>Socket</span><input maxLength={32} value={ownEditor.socket} onChange={(event) => setOwnEditor((current) => current ? { ...current, socket: event.target.value, error: null } : current)} placeholder="np. AM5 lub LGA 1700" aria-describedby={ownEditor.error ? "own-part-error" : undefined} /> </label>}
                  {(activeCategory === "motherboard" || activeCategory === "memory") && <label className={styles.ownCatalogField}><span>Typ pamięci</span><input maxLength={32} value={ownEditor.memoryType} onChange={(event) => setOwnEditor((current) => current ? { ...current, memoryType: event.target.value, error: null } : current)} placeholder="np. DDR5" aria-describedby={ownEditor.error ? "own-part-error" : undefined} /></label>}
                </div>
                {ownEditor.error && <p className={styles.ownCatalogError} id="own-part-error" role="alert">{ownEditor.error}</p>}
                <div className={styles.ownCatalogFormActions}><button type="submit" className={styles.ownCatalogChoose}>Potwierdź</button><button type="button" className={styles.ownCatalogRemove} onClick={() => setOwnEditor(null)}>Anuluj</button></div>
              </form> : <>
                <span className={styles.ownCatalogCopy}><strong>Własna część</strong><small>Użyj posiadanego podzespołu. Nie doliczamy go do ceny zestawu.</small></span>
                {activePart?.source === "own" ? <><span className={styles.ownCatalogStatus}>Mam własną ✓</span>{isOwnEditableCategory(activeCategory) && <button type="button" className={styles.ownCatalogChoose} onClick={() => openOwnEditor(activeCategory)}>Edytuj parametry</button>}<button type="button" className={styles.ownCatalogRemove} onClick={() => updateParts(draft.components.filter((part) => part.category !== activeCategory))}>Usuń</button></> : <button type="button" className={styles.ownCatalogChoose} onClick={() => chooseOwnPart(activeCategory)}>Mam własną część</button>}
              </>}
            </div>
            {canSuggestNextCategory && nextCategory && <div className={styles.nextPart}><span>Następny krok</span><button type="button" onClick={() => { activateCategory(nextCategory); focusCatalog(); }}>Dalej: {componentCategoryLabels[nextCategory]} <span aria-hidden="true">→</span></button></div>}
            {loading ? <div className={styles.state}><span className={styles.spinner} /><strong>Pobieramy części z bazy</strong><span>Za chwilę pokażemy dostępne modele.</span></div> : catalogError ? <div className={styles.state}><span className={styles.stateIcon}>!</span><strong>Katalog jest chwilowo niedostępny</strong><span>{catalogError}</span><button type="button" className={styles.retry} onClick={() => void loadCatalog()}>Spróbuj ponownie ↗</button></div> : matchingParts.length && !listedParts.length ? (
              <div className={styles.resultInfo} role="status">Wybrana część jest jedynym pasującym modelem.</div>
            ) : filteringCompatibility && !listedParts.length ? (
              <div className={styles.state} role="status">
                <strong>Brak modeli z potwierdzoną zgodnością</strong>
                <span>Filtr pomija też modele bez danych potrzebnych do porównania.</span>
                <button type="button" className={styles.retry} onClick={() => setCompatibleOnly(false)}>Wyłącz filtr zgodności</button>
              </div>
            ) : listedParts.length === 0 ? <div className={styles.state}><span className={styles.stateIcon}>⌕</span><strong>{catalog.length ? "Brak pasujących części" : "Baza nie zawiera jeszcze części"}</strong><span>{catalog.length ? "Zmień wyszukiwaną frazę albo wybierz inną kategorię." : "Gdy dodasz produkty do bazy, pojawią się tutaj."}</span></div> : <div key={activeCategory + ":" + filteringCompatibility + ":" + search} className={styles.productList} role="region" aria-label="Wyniki katalogu części" tabIndex={0}>
              <div className={styles.resultInfo} role="status">{pinnedPart ? "Pozostałe modele" : "Wyniki"}: {listedParts.length}</div>
              {listedParts.slice(0, resultLimit).map((part) => (
                <CatalogProduct
                  key={part.id}
                  part={part}
                  hasSelection={Boolean(activePart)}
                  disabledReason={getCompatibilityConflict(asDraftComponent(part), selectedForCompatibility)?.detail}
                  onChoose={choosePart}
                />
              ))}
              {listedParts.length > resultLimit && <button className={styles.moreResults} type="button" onClick={() => setResultLimit((limit) => limit + resultsPerPage)}>Pokaż kolejne {Math.min(resultsPerPage, listedParts.length - resultLimit)} z {listedParts.length - resultLimit} pozostałych</button>}
            </div>}
          </div>
        </div>

        <aside className={styles.summary}>
          <div className={styles.summaryTop}><p className={styles.eyebrow}>02 / TWÓJ ZESTAW</p><span className={styles.countBadge}>{representedCategories} / 8</span></div>
          <h2>Podsumowanie</h2>
          <p className={styles.summaryIntro}>Wybrane podzespoły, suma cen i wstępna kontrola zestawu.</p>
          <ul className={styles.selectedList}>
            {categories.map((category) => {
              const part = selected.get(category);
              if (!part) return null;
              const price = priceOf(part);
              return (
                <li key={category}>
                  <button type="button" className={styles.editPart} onClick={() => { activateCategory(category); focusCatalog(); }}>
                    <small>{componentCategoryLabels[category]}</small>
                    <strong>{part.source === "own" ? "Własna część" : part.name}</strong>
                  </button>
                  <span>{part.source === "own" ? "Własna" : price !== null ? money(price) : "Brak ceny"}</span>
                  <button type="button" className={styles.removeSelection} aria-label={`Usuń: ${componentCategoryLabels[category]}`} onClick={() => {
                    updateParts(draft.components.filter((item) => item.category !== category));
                    if (ownEditor?.category === category) setOwnEditor(null);
                  }}>×</button>
                </li>
              );
            })}
          </ul>
          <div className={styles.summaryRule} />
          <div className={styles.totalRow} aria-live="polite"><span>Suma części z ceną</span><strong>{money(total)}</strong></div>
          {(ownCount > 0 || missingPrices > 0) && (
            <p className={styles.priceNote}>
              W sumie pominięto {ownCount > 0 && `części własne (${ownCount})`}
              {ownCount > 0 && missingPrices > 0 && " i "}
              {missingPrices > 0 && `części bez aktualnej ceny (${missingPrices})`}.
            </p>
          )}
          <button type="button" className={styles.goToSave} onClick={openLibrary}>Przejdź do zapisu zestawu <span aria-hidden="true">↑</span></button>
          <div className={styles.progressBlock}><div><span>Kompletność</span><strong>{Math.round(representedCategories / categories.length * 100)}%</strong></div><div className={styles.progressTrack}><i style={{ width: `${representedCategories / categories.length * 100}%` }} /></div><div className={styles.progressCaption}>{representedCategories === 8 ? "Wszystkie główne części dodane" : `Dodaj jeszcze ${8 - representedCategories} ${representedCategories === 7 ? "część" : "części"}`}</div></div>
          <div className={styles.checks}><div className={styles.checkHead}><span>Wstępna kontrola</span><span className={styles.beta}>BETA</span></div>{checks.map((check) => <div key={check.title} className={styles.checkRow}><i className={`${styles.checkDot} ${check.state === "compatible" ? styles.checkGood : check.state === "warning" ? styles.checkWarn : ""}`} /><div><strong>{check.title}</strong><span>{check.detail}</span></div></div>)}<p className={styles.checkDisclaimer}>Kontrola obejmuje socket procesora i typ pamięci. Pozostałe parametry sprawdź przed zakupem.</p></div>
        </aside>
      </section>
      <dialog
        ref={savedDialogRef}
        className={`${styles.savedDialog} ${savedConfigurationDialog?.type === "delete" ? styles.savedDeleteDialog : ""}`}
        aria-labelledby="saved-dialog-title"
        onCancel={(event) => { event.preventDefault(); closeSavedConfigurationDialog(); }}
        onPointerDown={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          backdropPointerRef.current = event.target === event.currentTarget
            && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
        }}
        onPointerUp={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const endedOnBackdrop = event.target === event.currentTarget
            && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
          const shouldClose = backdropPointerRef.current && endedOnBackdrop;
          backdropPointerRef.current = false;
          if (shouldClose) closeSavedConfigurationDialog();
        }}
      >
        {savedConfigurationDialog && <>
          <header className={styles.savedDialogHeader}>
            <div className={styles.savedDialogHeaderCopy}>
              <span className={styles.savedDialogEyebrow}>{savedConfigurationDialog.type === "details" ? "PODSUMOWANIE ZAPISU" : "USUWANIE ZAPISU"}</span>
              <h2 id="saved-dialog-title">{savedConfigurationDialog.type === "details" ? savedConfigurationDialog.saved.title : "Usunąć zapisany zestaw?"}</h2>
              {savedConfigurationDialog.type === "details" && <p>{categories.filter((category) => savedConfigurationDialog.saved.components.some((part) => part.category === category)).length} z 8 kategorii uzupełnionych</p>}
            </div>
            <button type="button" className={styles.savedDialogClose} disabled={deleting} aria-label="Zamknij okno" onClick={closeSavedConfigurationDialog}>×</button>
          </header>
          {savedConfigurationDialog.type === "details" ? <>
            <div className={styles.savedDialogBody}>
              <dl className={styles.savedDialogDates}>
                <div>
                  <dt>Utworzono</dt>
                  <dd><time dateTime={savedConfigurationDialog.saved.createdAt}>{displayDate(savedConfigurationDialog.saved.createdAt)}</time></dd>
                </div>
                <div>
                  <dt>Ostatni zapis</dt>
                  <dd><time dateTime={savedConfigurationDialog.saved.updatedAt}>{displayDate(savedConfigurationDialog.saved.updatedAt)}</time></dd>
                </div>
              </dl>
              {savedConfigurationDialog.saved.description?.trim() && <p className={styles.savedDescription}>{savedConfigurationDialog.saved.description}</p>}
              <ul className={styles.savedPartsList}>{categories.map((category) => {
                const part = savedConfigurationDialog.saved.components.find((item) => item.category === category);
                return <li key={category} className={part ? styles.savedDialogPart : styles.savedDialogMissing}>
                  <span>{componentCategoryLabels[category]}</span>
                  <strong>{!part ? "Nie wybrano" : part.source === "own" ? "Mam własną część" : part.name}</strong>
                </li>;
              })}</ul>
            </div>
            <footer className={styles.savedDialogFooter}><button type="button" className={styles.savedDialogNeutral} onClick={closeSavedConfigurationDialog}>Zamknij</button></footer>
          </> : <>
            <div className={styles.savedDialogBody}>
              {savedDialogError && <p className={styles.savedDialogError} role="alert">{savedDialogError}</p>}
              <p className={styles.savedDeleteDialogName}>„{savedConfigurationDialog.saved.title}”</p>
              <p className={styles.savedDeleteDialogCopy}>Usuniemy ten zapis z biblioteki. Bieżący zestaw w edytorze pozostanie bez zmian.</p>
            </div>
            <footer className={styles.savedDialogFooter}>
              <button type="button" className={styles.savedDialogNeutral} disabled={deleting} onClick={closeSavedConfigurationDialog}>Anuluj</button>
              <button type="button" className={styles.savedDialogDeleteAction} disabled={deleting || saving} onClick={() => { void confirmDeleteSavedConfiguration(savedConfigurationDialog.saved.id).then((deleted) => { if (deleted) closeSavedConfigurationDialog(); }); }}>{deleting ? "Usuwanie…" : "Usuń zestaw"}</button>
            </footer>
          </>}
        </>}
      </dialog>

      <p className={styles.footnote}>Ceny i dostępność pochodzą z katalogu bazy danych. Model komputera jest wizualizacją poglądową.</p>
    </div>
  );
}
