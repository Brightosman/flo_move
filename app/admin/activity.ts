import "server-only";
import { db } from "./store";
import type {
  calculateQuote,
  PricingInput,
} from "../api/quote/protectedPricing";
const dayMs = 86400000;
const retention = 90 * dayMs;
type Preview = PricingInput & {
  visit: string;
  revision: number;
  source: string;
  pickupLift: string;
  deliveryLift: string;
};
function details(input: Preview, q: ReturnType<typeof calculateQuote>) {
  const lift = (value: string) =>
    value === "Lift" || value === "No lift" ? value : "Unspecified";
  return {
    source: input.source === "quote" ? "Quote form" : "Estimator",
    date:
      typeof input.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
        ? input.date
        : null,
    km: input.distanceKm,
    pickup: lift(input.pickupLift),
    delivery: lift(input.deliveryLift),
    originFloors: input.floorsOrigin ?? 0,
    destFloors: input.floorsDest ?? 0,
    parking: !!input.parkingIssues,
    carry: !!input.longCarry,
    items: q.items.map(({ name, qty, volumeM3 }) => ({
      name: name.slice(0, 200),
      qty,
      volumeM3,
    })),
    totals: q.totals,
    movers: q.plan.movers,
    loads: q.plan.loads,
  };
}
export async function recordEstimate(
  input: Preview,
  q: ReturnType<typeof calculateQuote>,
) {
  const { visit, revision } = input;
  if (
    typeof visit !== "string" ||
    !/^[a-f0-9]{32}$/.test(visit) ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  )
    return;
  const now = Date.now();
  const day = Math.floor(now / dayMs);
  await (
    await db()
  ).batch(
    [
      {
        sql: "INSERT INTO flo_estimates(id,revision,updated,details) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,updated=excluded.updated,details=excluded.details WHERE excluded.revision>flo_estimates.revision",
        args: [visit, revision, now, JSON.stringify(details(input, q))],
      },
      // The write transaction serializes the daily cleanup across server instances.
      {
        sql: "INSERT OR REPLACE INTO flo_estimate_cleanup(id, day) SELECT 1,? WHERE NOT EXISTS (SELECT 1 FROM flo_estimate_cleanup WHERE day>=?)",
        args: [day, day],
      },
    ],
    "write",
  );
}
export async function recentEstimates(page: number) {
  const result = await (
    await db()
  ).execute({
    sql: "SELECT id,updated,details FROM flo_estimates WHERE updated>=? ORDER BY updated DESC,rowid DESC LIMIT 26 OFFSET ?",
    args: [Date.now() - retention, (page - 1) * 25],
  });
  return result.rows.map((row) => ({
    id: String(row.id),
    updated: Number(row.updated),
    data: JSON.parse(String(row.details)) as ReturnType<typeof details>,
  }));
}
