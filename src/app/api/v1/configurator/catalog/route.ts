import { CatalogUnavailableError, loadCatalogDataset } from "@/lib/catalog";
import type { CatalogErrorResponse } from "@/types/catalog";
import { toConfiguratorCatalogFields } from "@/lib/configurator-catalog-fields";

const unavailableResponse = (): Response => Response.json(
  {
    error: "catalog_unavailable",
    message: "Katalog danych jest obecnie niedostępny.",
    source: "components",
  } satisfies CatalogErrorResponse,
  { status: 503 },
);

export async function GET() {
  try {
    const dataset = await loadCatalogDataset();
    return Response.json(
      { data: dataset.components.map(toConfiguratorCatalogFields) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return unavailableResponse();
    throw error;
  }
}
