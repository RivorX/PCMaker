"use client";

import { useState } from "react";
import ServiceTicketList from "@/components/ServiceTicketList";

export default function ServiceWorkDesk({ initialView }: { initialView: "available" | "assigned" }) {
  const [view, setView] = useState(initialView);
  return <div className="page-stack">
    <section className="page-heading">
      <p className="eyebrow">OBSŁUGA SERWISU</p>
      <h1>Praca serwisu</h1>
      <p className="lede">Przyjmuj zgłoszenia i aktualizuj przebieg swoich napraw.</p>
    </section>
    <div className="work-view-switch" role="group" aria-label="Widok pracy serwisu">
      <button className={`button ${view === "available" ? "primary" : "secondary"}`} type="button"
        aria-pressed={view === "available"} onClick={() => setView("available")}>Do przyjęcia</button>
      <button className={`button ${view === "assigned" ? "primary" : "secondary"}`} type="button"
        aria-pressed={view === "assigned"} onClick={() => setView("assigned")}>Moje zadania</button>
    </div>
    <ServiceTicketList key={view} mode={view} />
  </div>;
}
