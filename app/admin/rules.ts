import "server-only";
import { db, persistent } from "./store";
import { defaultRules } from "../api/quote/protectedPricing";
import { defaultCatalogue } from "../estimator/rates";

export type Rules = typeof defaultRules & { version: number };
export async function readRules(): Promise<Rules> {
  if (!persistent) return { ...structuredClone(defaultRules), version: 0 };
  const row = (
    await (
      await db()
    ).execute("SELECT version,data FROM flo_settings WHERE id=1")
  ).rows[0];
  const data = row ? JSON.parse(String(row.data)) : {};
  // Legacy settings only stored volume and fee overrides. Once the full
  // catalogue has been saved, never merge deleted seed items back in.
  const catalogue = data.categories ? data.catalogue : defaultCatalogue();
  if (!data.categories) {
    for (const id of Object.keys(catalogue))
      Object.assign(catalogue[id], data.catalogue?.[id]);
  }
  return {
    version: Number(row?.version ?? 0),
    pricing: { ...defaultRules.pricing, ...data.pricing },
    costs: { ...defaultRules.costs, ...data.costs },
    margins: { ...defaultRules.margins, ...data.margins },
    catalogue,
    categories: data.categories ?? [...defaultRules.categories],
  };
}
export function publicRates({
  version,
  pricing,
  catalogue,
  categories,
}: Rules) {
  return { version, pricing, catalogue, categories, activity: persistent };
}
export async function storeRules({ version, ...values }: Rules) {
  if (!persistent) return false;
  const client = await db();
  const data = JSON.stringify(values);
  const result = await client.execute(
    version === 0
      ? {
          sql: "INSERT OR IGNORE INTO flo_settings(id,version,data) VALUES(1,1,?)",
          args: [data],
        }
      : {
          sql: "UPDATE flo_settings SET version=version+1,data=? WHERE id=1 AND version=?",
          args: [data, version],
        },
  );
  return result.rowsAffected === 1;
}
