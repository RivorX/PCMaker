import type { ConfiguratorCatalogFields } from "./configurator-catalog-fields";

export type ConfiguratorCatalogComponent = ConfiguratorCatalogFields;

export async function fetchCatalog(signal?: AbortSignal): Promise<ConfiguratorCatalogComponent[]> {
  const response = await fetch("/api/v1/configurator/catalog", { cache: "no-store", signal });
  const body = await response.json() as {
    data?: ConfiguratorCatalogComponent[];
    message?: string;
  };

  if (!response.ok || !Array.isArray(body.data)) {
    throw new Error(body.message ?? "Nie udało się pobrać katalogu.");
  }

  return body.data;
}
