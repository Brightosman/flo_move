import { CATALOG, type Item } from "./catalog";
import { DEFAULT_PRICING, packingOptions } from "./calculation";

export type CatalogueEntry = {
  name: string;
  category: string;
  volumes: Record<string, number>;
  handling: number;
  twoMovers?: boolean;
  keywords?: string[];
};
export type PublicRates = {
  activity?: boolean;
  version: number;
  pricing: typeof DEFAULT_PRICING;
  catalogue: Record<string, CatalogueEntry>;
  categories: string[];
};
export function defaultCatalogue(): PublicRates["catalogue"] {
  return Object.fromEntries(
    CATALOG.map((item) => {
      const options = packingOptions(item.id, item.volumeM3);
      return [
        item.id,
        {
          name: item.name,
          category: item.category,
          keywords: item.keywords,
          volumes: Object.keys(options).length
            ? options
            : { Standard: item.volumeM3 },
          handling: item.surchargeEUR ?? 0,
        },
      ];
    }),
  );
}
export function catalogueItems(catalogue: PublicRates["catalogue"]) {
  return Object.entries(catalogue).map(([id, entry]) => {
    const { volumes } = entry;
    const item: Item = {
      id,
      name: entry.name,
      category: entry.category,
      keywords: entry.keywords,
      volumeM3: volumes.Medium ?? volumes.Standard ?? Object.values(volumes)[0],
      surchargeEUR: entry.handling,
    };
    return {
      ...item,
      configuredOptions: Object.keys(volumes).length > 1 ? volumes : {},
    };
  });
}
