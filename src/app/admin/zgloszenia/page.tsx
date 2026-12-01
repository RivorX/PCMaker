import ServiceTicketList from "@/components/ServiceTicketList";

export default function AdminTicketsPage() {
  return <div className="page-stack">
    <section className="page-heading"><p className="eyebrow">ADMINISTRACJA SERWISU</p>
      <h1>Nadzór zgłoszeń</h1><p className="lede">Przeglądaj zgłoszenia i przydzielaj pracę serwisantom.</p></section>
    <ServiceTicketList mode="admin" />
  </div>;
}
