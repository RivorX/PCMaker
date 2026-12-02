import { updateTicket } from "@/lib/service-ticket-actions";

export const runtime = "nodejs";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return updateTicket(request, (await params).id, "assignment");
}
