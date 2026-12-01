"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { displayDate } from "@/lib/drafts";
import { ticketPriorities, ticketStatusLabels } from "@/lib/service-ticket-labels";
import type { ServiceApiError, ServiceTicketsResponse } from "@/types/api";

export default function ServiceTicketList({ mode = "client" }: { mode?: "client" | "available" | "assigned" | "admin" }) {
  const router = useRouter();
  const claimRef = useRef(false);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ServiceTicketsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [status, setStatus] = useState("active");
  const [numberInput, setNumberInput] = useState("");
  const [number, setNumber] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setNeedsLogin(false);
    setResult(null);
    async function load() {
      try {
        const endpoint = mode === "client" ? "/api/v1/service-tickets?" : mode === "admin" ? "/api/v1/admin/service-tickets?" : `/api/v1/staff/service-tickets?view=${mode}&`;
        const query = new URLSearchParams({ page: String(page), limit: "10", status, number });
        const response = await fetch(`${endpoint}${query}`, {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) {
          const body: ServiceApiError = await response.json();
          if (controller.signal.aborted) return;
          setError(body.message || "Nie udało się pobrać zgłoszeń.");
          setNeedsLogin(response.status === 401 || (response.status === 403 && !["staff_required", "admin_required"].includes(body.error)));
          return;
        }
        const body: ServiceTicketsResponse = await response.json();
        if (!controller.signal.aborted) setResult(body);
      } catch {
        if (!controller.signal.aborted) setError("Nie udało się pobrać zgłoszeń. Sprawdź połączenie i spróbuj ponownie.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [page, attempt, mode, status, number]);

  async function claim(id: string) {
    if (claimRef.current) return;
    claimRef.current = true;
    setClaiming(id);
    setActionError(null);
    try {
      const response = await fetch(`/api/v1/service-tickets/${id}/claim`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      if (!response.ok) {
        const body: ServiceApiError = await response.json();
        setActionError(body.message || "Nie udało się przyjąć zgłoszenia.");
        if (response.status === 409) setAttempt((value) => value + 1);
        return;
      }
      router.push(`/serwis/${id}`);
    } catch {
      setActionError("Nie udało się potwierdzić przyjęcia. Sprawdź Moje zadania przed ponowieniem.");
    } finally {
      claimRef.current = false;
      setClaiming(null);
    }
  }

  const title = mode === "available" ? "Kolejka zgłoszeń" : mode === "assigned" ? "Moje zadania" : mode === "admin" ? "Wszystkie zgłoszenia" : "Moje zgłoszenia";
  const hint = mode === "available" ? "Nowe zgłoszenia bez przypisanego pracownika, od najstarszych. Przyjmij zgłoszenie, aby rozpocząć obsługę."
    : mode === "admin" ? "Zgłoszenia wszystkich klientów. Otwórz szczegóły, aby przypisać pracownika lub zmienić wycenę."
    : mode === "assigned" ? "Zgłoszenia przyjęte przez Ciebie, od ostatnio aktualizowanych. Zmień filtr, aby zobaczyć zamknięte zadania."
      : "Zgłoszenia przypisane do Twojego konta, od najnowszych.";

  return <section className="card service-ticket-list" id="my-service-tickets" aria-labelledby="ticket-list-title" aria-busy={loading}>
    <div className="card-heading">
      <div><span className="section-kicker">{mode === "client" ? "TWOJE ZGŁOSZENIA" : "OBSŁUGA SERWISU"}</span><h2 id="ticket-list-title">{title}</h2></div>
      <button type="button" className="button secondary" disabled={loading || !!claiming} onClick={() => setAttempt((value) => value + 1)}>Odśwież</button>
    </div>
    <p className="ticket-list-hint">{hint}</p>
    <form className="ticket-filters" onSubmit={(event) => { event.preventDefault(); setPage(1); setNumber(numberInput.trim().toUpperCase()); }}>
      {mode !== "available" && <label>Status zgłoszeń
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="active">Aktywne</option><option value="closed">Zamknięte</option><option value="all">Wszystkie statusy</option>
          {Object.entries(ticketStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>}
      <label>Numer zgłoszenia<input value={numberInput} maxLength={30} placeholder="np. SRV- lub LOCAL-0001"
        onChange={(event) => setNumberInput(event.target.value)} /></label>
      <button className="button secondary" type="submit" disabled={!!claiming}>Szukaj</button>
      <button className="button secondary" type="button" disabled={!!claiming} onClick={() => {
        setStatus("active"); setNumber(""); setNumberInput(""); setPage(1);
      }}>Wyczyść filtry</button>
    </form>
    {actionError && <div className="toast error" role="alert">{actionError}</div>}
    {loading && <p role="status">Ładowanie zgłoszeń…</p>}
    {!loading && error && <div className="toast error" role="alert">
      {error} {needsLogin && <Link href="/">Przejdź do logowania</Link>}
    </div>}
    {!loading && result && <>
      {!result.data.length ? <p role="status">{page === 1 ? "Brak zgłoszeń pasujących do filtrów. Możesz zmienić status lub wyszukiwany numer."
        : "Na tej stronie nie ma zgłoszeń. Wróć do poprzedniej strony."}</p>
        : <div className="ticket-table-scroll" role="region" aria-label="Tabela zgłoszeń" tabIndex={0}>
          <table className="ticket-table">
            <thead><tr><th scope="col">Zgłoszenie</th><th scope="col">Usługa i sprzęt</th><th scope="col">Status</th><th scope="col">Priorytet</th><th scope="col">Utworzono</th>{mode === "admin" && <th scope="col">Pracownik</th>}{mode === "available" && <th scope="col">Obsługa</th>}</tr></thead>
            <tbody>{result.data.map((ticket) => <tr key={ticket.id}>
              <th scope="row">{mode === "available" ? <><strong>{ticket.title}</strong><small>{ticket.ticketNumber}</small></>
                : <Link className="ticket-details-link" href={`/serwis/${ticket.id}`}><strong>{ticket.title}</strong><small>{ticket.ticketNumber}</small></Link>}</th>
              <td>{ticket.serviceType.name}<small>{ticket.deviceName || "Nie podano sprzętu"}</small></td>
              <td><span className={`ticket-status ticket-status-${ticket.status.toLowerCase()}`}>{ticketStatusLabels[ticket.status]}</span></td>
              <td>{ticketPriorities.find((priority) => priority.value === ticket.priority)?.label ?? ticket.priority}</td>
              <td>{displayDate(ticket.createdAt)}</td>
              {mode === "admin" && <td>{ticket.technician ? `${ticket.technician.firstName} ${ticket.technician.lastName}` : "Nie przypisano"}</td>}
              {mode === "available" && <td><button className="button primary" type="button" disabled={!!claiming}
                aria-label={`Przyjmij zgłoszenie ${ticket.ticketNumber}`} onClick={() => void claim(ticket.id)}>
                {claiming === ticket.id ? "Przyjmowanie…" : "Przyjmij zgłoszenie"}</button></td>}
            </tr>)}</tbody>
          </table>
        </div>}
    </>}
    <nav className="ticket-pagination" aria-label="Strony listy zgłoszeń">
      <button type="button" className="button secondary" disabled={loading || !!claiming || page === 1} onClick={() => setPage((value) => value - 1)}>Poprzednia</button>
      <span aria-live="polite">Strona {page}</span>
      <button type="button" className="button secondary" disabled={loading || !!claiming || !result?.pagination.hasMore} onClick={() => setPage((value) => value + 1)}>Następna</button>
    </nav>
  </section>;
}
