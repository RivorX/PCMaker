"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { displayDate } from "@/lib/drafts";
import { ticketPriorities, ticketStatusLabels } from "@/lib/service-ticket-labels";
import ServiceTicketWorkflow from "@/components/ServiceTicketWorkflow";
import ServiceTicketActions from "@/components/ServiceTicketActions";
import type { ServiceApiError, ServiceTicketDetail, ServiceTicketDetailResponse } from "@/types/api";

const currency = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
const cost = (value: number | null | undefined) => value == null ? "Nie ustalono" : currency.format(value);

export default function ServiceTicketDetails({ id }: { id: string }) {
  const [ticket, setTicket] = useState<ServiceTicketDetail | null>(null);
  const [workflow, setWorkflow] = useState<ServiceTicketDetailResponse["workflow"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; needsLogin: boolean; retry: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setTicket(null);
    setWorkflow(null);
    setError(null);
    async function load() {
      try {
        const response = await fetch(`/api/v1/service-tickets/${encodeURIComponent(id)}`, {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) {
          const body: ServiceApiError = await response.json();
          if (!controller.signal.aborted) setError({
            message: body.message || "Nie udało się pobrać zgłoszenia.",
            needsLogin: response.status === 401 || response.status === 403,
            retry: response.status >= 500,
          });
          return;
        }
        const body: ServiceTicketDetailResponse = await response.json();
        if (!controller.signal.aborted) { setTicket(body.data); setWorkflow(body.workflow); }
      } catch {
        if (!controller.signal.aborted) setError({
          message: "Nie udało się pobrać zgłoszenia. Sprawdź połączenie i spróbuj ponownie.",
          needsLogin: false, retry: true,
        });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [id, attempt]);

  return <div className="page-stack">
    <div className="work-view-switch"><Link className="button secondary" href="/serwis#my-service-tickets">← Moje zgłoszenia</Link>
      {workflow?.canManage && <Link className="button secondary" href="/serwis/praca?view=assigned">← Moje zadania</Link>}
      {workflow?.isAdmin && <Link className="button secondary" href="/admin/zgloszenia">← Nadzór zgłoszeń</Link>}</div>
    <section className="page-heading">
      <p className="eyebrow">SERWIS SPRZĘTU</p>
      <h1>Szczegóły zgłoszenia</h1>
    </section>
    <section className="card ticket-details" aria-busy={loading} aria-label="Szczegóły zgłoszenia">
      {loading && <p role="status">Ładowanie zgłoszenia…</p>}
      {!loading && error && <div className="toast error" role="alert">
        <p>{error.message}</p>
        {error.needsLogin && <Link className="button secondary" href="/">Przejdź do logowania</Link>}
        {error.retry && <button className="button secondary" type="button" onClick={() => setAttempt((value) => value + 1)}>Spróbuj ponownie</button>}
      </div>}
      {!loading && ticket && <>
        <div className="card-heading ticket-detail-heading">
          <div><span className="section-kicker">{ticket.ticketNumber}</span><h2>{ticket.title}</h2></div>
          <span className={`ticket-status ticket-status-${ticket.status.toLowerCase()}`}>{ticketStatusLabels[ticket.status]}</span>
        </div>
        <dl className="ticket-detail-grid">
          <div><dt>Usługa</dt><dd>{ticket.serviceType.name}</dd></div>
          <div><dt>Priorytet</dt><dd>{ticketPriorities.find((item) => item.value === ticket.priority)?.label ?? ticket.priority}</dd></div>
          <div><dt>Sprzęt lub stanowisko</dt><dd>{ticket.deviceName || "Nie podano"}</dd></div>
          <div><dt>Numer seryjny</dt><dd>{ticket.deviceSerialNumber || "Nie podano"}</dd></div>
          <div><dt>Pracownik serwisu</dt><dd>{ticket.technician ? `${ticket.technician.firstName} ${ticket.technician.lastName}` : "Jeszcze nie przypisano"}</dd></div>
        </dl>
        <section className="ticket-description" aria-labelledby="ticket-description-title">
          <h3 id="ticket-description-title">Opis problemu</h3>
          <p>{ticket.description}</p>
        </section>
        <dl className="ticket-detail-grid">
          <div><dt>Koszt szacunkowy</dt><dd>{cost(ticket.estimatedCost)}</dd></div>
          <div><dt>Koszt końcowy</dt><dd>{cost(ticket.finalCost)}</dd></div>
          <div><dt>Utworzono</dt><dd>{displayDate(ticket.createdAt)}</dd></div>
          <div><dt>Ostatnia aktualizacja</dt><dd>{ticket.updatedAt ? displayDate(ticket.updatedAt) : "Brak aktualizacji"}</dd></div>
          <div><dt>Zakończono</dt><dd>{ticket.completedAt ? displayDate(ticket.completedAt) : "Brak daty zakończenia"}</dd></div>
        </dl>
        {workflow?.canManage && <ServiceTicketWorkflow key={`${ticket.id}-${ticket.status}`} id={ticket.id}
          status={ticket.status} allowedStatuses={workflow.allowedStatuses} reload={() => setAttempt((value) => value + 1)} />}
        {workflow && <ServiceTicketActions key={`${ticket.id}-${ticket.updatedAt}`} ticket={ticket} workflow={workflow}
          reload={() => setAttempt((value) => value + 1)} />}
        <section className="ticket-history" aria-labelledby="ticket-history-title">
          <h3 id="ticket-history-title">Historia zgłoszenia</h3>
          {!ticket.history.length ? <p>Brak zarejestrowanych zmian.</p> : <ol>
            {ticket.history.map((entry) => <li key={entry.id}>
              <strong>{entry.oldStatus && entry.oldStatus !== entry.newStatus ? `${ticketStatusLabels[entry.oldStatus]} → ` : ""}{ticketStatusLabels[entry.newStatus]}</strong>
              <small>{displayDate(entry.changedAt)} · {entry.changedBy.firstName} {entry.changedBy.lastName}</small>
              {entry.comment && <p>{entry.comment}</p>}
            </li>)}
          </ol>}
          {ticket.historyHasMore && <p>Wyświetlono 50 ostatnich zmian.</p>}
        </section>
      </>}
    </section>
  </div>;
}
