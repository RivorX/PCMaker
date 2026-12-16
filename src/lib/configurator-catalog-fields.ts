import type { CatalogComponent } from "../types/catalog.ts";

export interface ConfiguratorCatalogFields {
  id: string;
  category: CatalogComponent["category"];
  name: string;
  manufacturer: string;
  description: string;
  price: number | null;
  socket: string;
  memoryType: string;
}

export function toConfiguratorCatalogFields(component: CatalogComponent): ConfiguratorCatalogFields {
  return {
    id: component.id,
    category: component.category,
    name: component.name,
    manufacturer: component.manufacturer,
    description: component.description,
    price: component.price,
    socket: component.specifications.socket || component.specifications.Socket || "",
    memoryType: component.specifications.memoryType
      || component.specifications["Typ pamięci"]
      || component.specifications["Pamięć"]
      || "",
  };
}

export function comparableCatalogId(id: string): string {
  if (/^[0-9a-f]{32}$/i.test(id)) return id.toLowerCase();
  if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return id.replace(/-/g, "").toLowerCase();
  return id;
}
