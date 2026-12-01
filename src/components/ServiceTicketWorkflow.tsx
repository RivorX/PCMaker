"use client";

import { useState } from "react";
import { useTicketAction } from "@/components/useTicketAction";
import { ticketStatusLabels } from "@/lib/service-ticket-labels";
import type { TicketStatus } from "@/types/api";

export default function ServiceTicketWorkflow({ id, status, allowedStatuses, reload }: {
  id: string; status: TicketStatus; allowedStatuses: TicketStatus[]; reload: () => void;
}) {
  const [nextStatus, setNextStatus] = useState(allowedStatuses[0] ?? "");
  const [comment, setComment] = useState("");
  const { pending, error, submit } = useTicketAction(id, reload);

  return <section className="ticket-workflow" aria-labelledby="ticket-workflow-title">
    <h3 id="ticket-workflow-title">Obsługa zgłoszenia</h3>
    {!allowedStatuses.length ? <p>To zgłoszenie jest zamknięte. Historia obsługi pozostaje dostępna poniżej.</p>
      : <form onSubmit={(event) => { event.preventDefault(); void submit("status", { status: nextStatus, expectedStatus: status, comment }); }} aria-busy={pending}>
        <fieldset className="service-fields" disabled={pending}>
          <label>Nowy status
            <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as TicketStatus)}>
              {allowedStatuses.map((value) => <option key={value} value={value}>{ticketStatusLabels[value]}</option>)}
            </select>
          </label>
          <label>Komentarz do zmiany (opcjonalnie)
            <textarea maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)}
              placeholder="np. Oczekujemy na dostawę zasilacza" />
          </label>
          <p className="form-hint">Komentarz będzie widoczny dla klienta w historii zgłoszenia.</p>
          <div><button type="submit" className="button primary">{pending ? "Zapisywanie…" : "Zapisz status"}</button></div>
        </fieldset>
      </form>}
    {error && <div className="toast error" role="alert">{error} <button className="button secondary" type="button" disabled={pending} onClick={reload}>Odśwież szczegóły</button></div>}
  </section>;
}
