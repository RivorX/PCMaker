import { adminDataConnect } from "@/lib/firebase-admin";
import type { ListServiceTypesData } from "@pcmaker/dataconnect";
import type { ServiceTypesResponse } from "@/types/api";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { data } = await adminDataConnect.executeQuery<ListServiceTypesData>("ListServiceTypes");
    return Response.json({ data: data.serviceTypes } satisfies ServiceTypesResponse, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Nie udało się pobrać typów usług:", error);
    return Response.json({
      error: "service_unavailable",
      message: "Nie udało się pobrać typów usług. Spróbuj ponownie później.",
    }, { status: 503 });
  }
}
