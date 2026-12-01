"use client";

import { useEffect, useState } from "react";
import { useTicketAction } from "@/components/useTicketAction";
import type { ServiceApiError, ServiceStaffResponse, ServiceTicketDetail, ServiceTicketDetailResponse } from "@/types/api";

export default function ServiceTicketActions({ ticket, workflow, reload }: {
  ticket: ServiceTicketDetail; workflow: ServiceTicketDetailResponse["workflow"]; reload: () => void;
}) {
  const { pending, error, submit } = useTicketAction(ticket.id, reload);
  const [estimated, setEstimated] = useState(ticket.estimatedCost?.toString() ?? "");
  const [final, setFinal] = useState(ticket.finalCost?.toString() ?? "");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [technicianId, setTechnicianId] = useState("");
  const [staff, setStaff] = useState<ServiceStaffResponse | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffPage, setStaffPage] = useState(1);
  const [staffAttempt, setStaffAttempt] = useState(0);
  useEffect(() => {
    if (!workflow.canAssign) return;
    const controller = new AbortController();
    setStaff(null); setStaffError(null); setTechnicianId("");
    async function load() {
      try {
        const response = await fetch(`/api/v1/admin/service-staff?page=${staffPage}&limit=50`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) { const result: ServiceApiError = await response.json(); throw new Error(result.message); }
        const result: ServiceStaffResponse = await response.json();
        if (!controller.signal.aborted) setStaff(result);
      } catch (error) {
        if (!controller.signal.aborted) setStaffError(error instanceof Error ? error.message : "Nie udało się pobrać pracowników.");
      }
    }
    void load(); return () => controller.abort();
  }, [workflow.canAssign, staffPage, staffAttempt]);

  const version = { expectedUpdatedAt: ticket.updatedAt ?? null };
  return <div className="ticket-actions">
    {workflow.canCancel && <section className="ticket-workflow" aria-label="Anulowanie zgłoszenia">
      <h3>Anulowanie zgłoszenia</h3>
      <p>Możesz anulować zgłoszenie, dopóki serwis go nie przyjmie.</p>
      {!confirmCancel ? <button className="button secondary" disabled={pending} onClick={() => setConfirmCancel(true)}>Anuluj zgłoszenie</button>
        : <div><p>Potwierdź anulowanie. Zgłoszenie pozostanie w historii i nie będzie można go ponownie otworzyć.</p>
          <div className="work-view-switch"><button className="button primary" disabled={pending} onClick={() => void submit("cancel", {}, "POST")}>Potwierdź anulowanie</button>
            <button className="button secondary" disabled={pending} onClick={() => setConfirmCancel(false)}>Wróć</button></div></div>}
    </section>}
    {workflow.canAssign && <section className="ticket-workflow" aria-label="Przypisanie pracownika">
      <h3>Przypisanie pracownika</h3>
      <p>Wybierz aktywnego pracownika. Nowe zgłoszenie zostanie przyjęte; przekazanie już przyjętego zachowa jego status.</p>
      {staffError && <p role="alert">{staffError} <button className="button secondary" onClick={() => setStaffAttempt((n) => n + 1)}>Ponów pobieranie</button></p>}
      {!staff && !staffError && <p role="status">Ładowanie pracowników…</p>}
      {staff && <form onSubmit={(event) => { event.preventDefault(); void submit("assignment", { technicianId, ...version }); }}>
        <fieldset className="service-fields" disabled={pending}>
          <label>Pracownik serwisu<select value={technicianId} required onChange={(event) => setTechnicianId(event.target.value)}>
            <option value="">Wybierz pracownika</option>
            {staff.data.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName} ({person.email})</option>)}
          </select></label>
          {!staff.data.length && <p>Brak aktywnych pracowników na tej stronie.</p>}
          {(staffPage > 1 || staff.pagination.hasMore) && <div className="work-view-switch">
            <button type="button" className="button secondary" disabled={staffPage === 1} onClick={() => setStaffPage((n) => n - 1)}>Poprzedni pracownicy</button>
            <span>Strona {staffPage}</span><button type="button" className="button secondary" disabled={!staff.pagination.hasMore} onClick={() => setStaffPage((n) => n + 1)}>Następni pracownicy</button>
          </div>}
          <div><button className="button primary" type="submit" disabled={!technicianId}>{pending ? "Zapisywanie…" : "Zapisz przypisanie"}</button></div>
        </fieldset>
      </form>}
    </section>}
    {workflow.canEditCosts && <section className="ticket-workflow" aria-label="Wycena naprawy">
      <h3>Wycena naprawy</h3><p>Kwoty w PLN są widoczne dla klienta. Puste pole oznacza nieustalony koszt; zero oznacza bezpłatną usługę.</p>
      <form onSubmit={(event) => { event.preventDefault(); void submit("costs", {
        estimatedCost: estimated === "" ? null : Number(estimated), finalCost: final === "" ? null : Number(final), ...version,
      }); }}>
        <fieldset className="service-fields" disabled={pending}>
          <label>Koszt szacunkowy (PLN)<input type="number" min="0" max="99999999.99" step="0.01" value={estimated} onChange={(event) => setEstimated(event.target.value)} /></label>
          <label>Koszt końcowy (PLN)<input type="number" min="0" max="99999999.99" step="0.01" value={final} onChange={(event) => setFinal(event.target.value)} /></label>
          <div><button className="button primary" type="submit">{pending ? "Zapisywanie…" : "Zapisz wycenę"}</button></div>
        </fieldset>
      </form>
    </section>}
    {error && <div className="toast error" role="alert">{error} <button className="button secondary" disabled={pending} onClick={reload}>Odśwież szczegóły</button></div>}
  </div>;
}
