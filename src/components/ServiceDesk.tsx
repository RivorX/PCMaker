"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { displayDate, emptyServiceDraft, readServiceDraft, saveServiceDraft, type ServiceDraft } from "@/lib/drafts";
import type { CreateServiceTicketRequest, CreateServiceTicketResponse, ServiceApiError, ServiceType, ServiceTypesResponse } from "@/types/api";

const priorities: { value: ServiceDraft["priority"]; className: string; label: string; detail: string }[] = [
  { value: "LOW", className: "low", label: "Niski", detail: "sprzęt działa, problem można zaplanować" },
  { value: "NORMAL", className: "normal", label: "Normalny", detail: "standardowa usterka do diagnozy" },
  { value: "HIGH", className: "high", label: "Wysoki", detail: "praca jest mocno utrudniona" },
  { value: "URGENT", className: "critical", label: "Krytyczny", detail: "sprzęt lub infrastruktura nie działa" },
];

export default function ServiceDesk() {
  const [draft, setDraft] = useState<ServiceDraft>(emptyServiceDraft);
  const [hydrated, setHydrated] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [typesLoading, setTypesLoading] = useState(true);
  const [typesError, setTypesError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [needsLogin, setNeedsLogin] = useState(false);
  const [created, setCreated] = useState<CreateServiceTicketResponse["data"] | null>(null);

  useEffect(() => {
    const stored = readServiceDraft();
    if (stored) setDraft(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setTypesLoading(true);
    setTypesError(null);
    async function load() {
      try {
        const response = await fetch("/api/v1/service-types", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Nie udało się pobrać typów usług.");
        const result: ServiceTypesResponse = await response.json();
        if (!controller.signal.aborted) setServiceTypes(result.data);
      } catch {
        if (!controller.signal.aborted) setTypesError("Nie udało się pobrać typów usług. Spróbuj ponownie.");
      } finally {
        if (!controller.signal.aborted) setTypesLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [loadAttempt]);

  const update = (patch: Partial<ServiceDraft>) => {
    setDraft((current) => ({ ...current, ...patch, updatedAt: new Date().toISOString() }));
    setSavedAt(null);
    setSaveError(null);
    setSubmitError(null);
    setFieldErrors({});
  };

  const persist = () => {
    if (!hydrated || submittingRef.current) return;
    const next = { ...draft, updatedAt: new Date().toISOString() };
    setDraft(next);
    if (saveServiceDraft(next)) {
      setSavedAt(next.updatedAt);
      setSaveError(null);
    } else {
      setSavedAt(null);
      setSaveError("Nie udało się zapisać wersji roboczej w przeglądarce.");
    }
  };

  const complete = Boolean(draft.title.trim() && draft.description.trim() &&
    serviceTypes.some((service) => service.id === draft.serviceTypeId));

  async function submit() {
    if (!hydrated || !complete || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});
    setNeedsLogin(false);
    setCreated(null);
    // Preserve the form if the request fails or the session has expired.
    saveServiceDraft(draft);
    const payload: CreateServiceTicketRequest = {
      title: draft.title,
      serviceTypeId: draft.serviceTypeId,
      description: draft.description,
      deviceName: draft.deviceName,
      deviceSerialNumber: draft.deviceSerialNumber,
      priority: draft.priority,
    };
    try {
      const response = await fetch("/api/v1/service-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const error: ServiceApiError = await response.json();
        setSubmitError(error.message || "Nie udało się wysłać zgłoszenia.");
        setFieldErrors(error.fields ?? {});
        setNeedsLogin(response.status === 401 || error.error === "account_required" || error.error === "account_unavailable");
        return;
      }
      const result: CreateServiceTicketResponse = await response.json();
      setCreated(result.data);
      const empty = emptyServiceDraft();
      setDraft(empty);
      setSavedAt(null);
      setSaveError(saveServiceDraft(empty) ? null : "Zgłoszenie zostało zapisane w bazie, ale nie udało się wyczyścić lokalnej wersji roboczej.");
    } catch {
      setSubmitError("Nie udało się potwierdzić zapisu zgłoszenia. Formularz pozostaje uzupełniony; ponowne wysłanie może utworzyć kolejne zgłoszenie.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const fieldError = (name: string) => fieldErrors[name]
    ? <span className="service-field-error" id={`${name}-error`}>{fieldErrors[name]}</span>
    : null;

  return <div className="page-stack">
    <section className="page-heading split-heading">
      <div>
        <p className="eyebrow">SERWIS SPRZĘTU</p>
        <h1>Opisz problem</h1>
        <p className="lede">Wyślij zgłoszenie do serwisu lub zapisz wersję roboczą w tej przeglądarce.</p>
      </div>
      <div className="draft-actions">
        <span className="draft-state"><span className="status-dot" /> {hydrated ? "Wersja robocza" : "Ładowanie formularza"}</span>
        <button className="button secondary" disabled={!hydrated || submitting} onClick={persist} type="button">Zapisz draft</button>
      </div>
    </section>
    {created && <div className="toast" role="status">Zgłoszenie <strong>{created.ticketNumber}</strong> zostało zapisane. Status: nowe.</div>}
    {savedAt && <div className="toast" role="status">Draft zapisany lokalnie · {displayDate(savedAt)}</div>}
    {saveError && <div className="toast error" role="alert">{saveError}</div>}
    {submitError && <div className="toast error" role="alert">
      {submitError} {needsLogin && <Link href="/">Przejdź do logowania</Link>}
    </div>}
    <div className="service-layout">
      <section className="card service-form-card">
        <div className="card-heading">
          <div><span className="section-kicker">01 / ZGŁOSZENIE</span><h2>Nowe zgłoszenie</h2></div>
          <span className={`form-status ${complete ? "ready" : ""}`}>{complete ? "Gotowe do wysłania" : "Wersja robocza"}</span>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void submit(); }} aria-busy={submitting}>
          <fieldset className="service-fields" disabled={!hydrated || submitting}>
            <label>Tytuł zgłoszenia *
              <input required maxLength={200} value={draft.title} onChange={(event) => update({ title: event.target.value })}
                placeholder="np. Komputer nie uruchamia się" aria-invalid={!!fieldErrors.title} aria-describedby={fieldErrors.title ? "title-error" : undefined} />
              {fieldError("title")}
            </label>
            <div className="form-grid">
              <label>Typ usługi *
                <select required value={draft.serviceTypeId} disabled={typesLoading || !!typesError || !serviceTypes.length}
                  onChange={(event) => update({ serviceTypeId: event.target.value })}
                  aria-invalid={!!fieldErrors.serviceTypeId} aria-describedby={fieldErrors.serviceTypeId ? "serviceTypeId-error" : undefined}>
                  <option value="">{typesLoading ? "Ładowanie usług…" : "Wybierz typ usługi"}</option>
                  {serviceTypes.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
                </select>
                {fieldError("serviceTypeId")}
              </label>
              <label>Priorytet
                <select value={draft.priority} onChange={(event) => update({ priority: event.target.value as ServiceDraft["priority"] })}>
                  {priorities.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
                </select>
              </label>
            </div>
            {typesError && <div className="service-field-error" role="alert">{typesError} <button className="button secondary" type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Ponów pobieranie</button></div>}
            {!typesLoading && !typesError && !serviceTypes.length && <p role="status">Brak dostępnych usług. Skontaktuj się z obsługą serwisu; możesz zapisać draft.</p>}
            {draft.serviceTypeId && !typesLoading && !typesError && !serviceTypes.some((service) => service.id === draft.serviceTypeId) &&
              <p className="service-field-error">Usługa z wersji roboczej jest już niedostępna. Wybierz inną usługę.</p>}
            <label>Sprzęt lub stanowisko
              <input maxLength={200} placeholder="np. komputer biurowy / stanowisko 04" value={draft.deviceName} onChange={(event) => update({ deviceName: event.target.value })} />
            </label>
            <label>Numer seryjny (opcjonalnie)
              <input maxLength={100} value={draft.deviceSerialNumber} onChange={(event) => update({ deviceSerialNumber: event.target.value })} />
            </label>
            <label>Co się stało? *
              <textarea required maxLength={2000} placeholder="Opisz objawy, moment wystąpienia i działania, które zostały już wykonane."
                value={draft.description} onChange={(event) => update({ description: event.target.value })}
                aria-invalid={!!fieldErrors.description} aria-describedby={fieldErrors.description ? "description-error" : undefined} />
              <span className="field-counter">{draft.description.length} / 2000</span>
              {fieldError("description")}
            </label>
            <div className="form-footer">
              <span className="form-hint">* Pola wymagane. Wysyłka wymaga zalogowania.</span>
              <button className="button primary" disabled={!complete || typesLoading || !!typesError} type="submit">{submitting ? "Wysyłanie…" : "Wyślij zgłoszenie"}</button>
            </div>
          </fieldset>
        </form>
      </section>
      <aside className="service-side">
        <section className="card priority-card">
          <div className="card-heading"><div><span className="section-kicker">02 / PRIORYTET</span><h2>Jak pilny jest problem?</h2></div></div>
          <div className="priority-list">{priorities.map((priority) =>
            <button className={`priority-option ${draft.priority === priority.value ? "selected" : ""}`} key={priority.value}
              disabled={!hydrated || submitting} onClick={() => update({ priority: priority.value })} type="button" aria-pressed={draft.priority === priority.value}>
              <span className={`priority-indicator ${priority.className}`} /><span><strong>{priority.label}</strong><small>{priority.detail}</small></span>
              {draft.priority === priority.value && <span className="selected-mark">✓</span>}
            </button>)}</div>
        </section>
        <section className="card notice-card">
          <span className="notice-icon">i</span><div><strong>Zgłoszenie przypiszemy do Twojego konta</strong>
            <p>Po wysłaniu otrzymasz numer zgłoszenia. Zapis draftu zachowuje formularz tylko w tej przeglądarce.</p>
          </div>
        </section>
      </aside>
    </div>
  </div>;
}
