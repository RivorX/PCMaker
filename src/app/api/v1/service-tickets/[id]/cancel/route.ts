import { updateTicket } from "@/lib/service-ticket-actions";

export const runtime = "nodejs";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return updateTicket(request, (await params).id, "cancel");
}
