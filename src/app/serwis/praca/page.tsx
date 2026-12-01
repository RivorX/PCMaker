import ServiceWorkDesk from "@/components/ServiceWorkDesk";

export default async function ServiceWorkPage({ searchParams }: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  const initialView = view === "assigned" ? "assigned" : "available";
  return <ServiceWorkDesk key={initialView} initialView={initialView} />;
}
