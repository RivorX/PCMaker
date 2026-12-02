import ServiceTicketDetails from "@/components/ServiceTicketDetails";

export default async function ServiceTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ServiceTicketDetails key={id} id={id} />;
}
