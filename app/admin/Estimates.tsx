import Link from "next/link";
import { recentEstimates } from "./activity";
import RefreshActivity from "./RefreshActivity";
const money = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const time = new Intl.DateTimeFormat("en-IE", {
  timeZone: "Europe/Dublin",
  dateStyle: "medium",
  timeStyle: "short",
});
const url = "/admin?tab=estimates&page=";
export default async function Estimates({ page }: { page: number }) {
  if (!Number.isSafeInteger(page * 25) || !Number.isInteger(page) || page < 1)
    page = 1;
  const rows = await recentEstimates(page).catch(() => null);
  return (
    <section className="rounded-2xl border bg-white p-5 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black">Estimator activity</h1>
        <RefreshActivity />
      </header>
      <p className="mb-6 mt-3 max-w-3xl text-sm text-stone-600">
        Latest price per page visit, including visits without a quote request.
        Showing the past 90 days in Irish local time. Select Refresh to see new
        activity.
      </p>
      {!rows ? (
        <p role="alert">Activity unavailable. Check the database connection.</p>
      ) : !rows.length ? (
        <p className="rounded-xl bg-stone-50 p-6">
          No estimates here yet. Prices appear once a visitor selects items.
        </p>
      ) : (
        rows.slice(0, 25).map(({ id, updated, data: d }) => {
          const t = d.totals;
          return (
            <details key={id} className="group border-t py-4">
              <summary className="flex cursor-pointer flex-wrap items-center gap-3 rounded-lg hover:bg-stone-50">
                <div className="w-48">
                  <strong className="rounded-md bg-green-50 px-2 py-1 text-xs text-green-900">
                    {d.source}
                  </strong>
                  <p className="mt-2 text-sm text-stone-600">
                    {time.format(updated)}
                  </p>
                </div>
                <div className="min-w-40 flex-1">
                  <strong>
                    {t.items} {t.items === 1 ? "item" : "items"} ·{" "}
                    {Number(t.volumeM3.toFixed(3))} m³
                  </strong>
                  <p className="text-sm text-stone-600">
                    {d.km === null ? "Travel excluded" : d.km + " km"} ·{" "}
                    {d.date || "No date selected"}
                  </p>
                </div>
                <strong className="text-lg">
                  {money.format(t.rangeLowEUR)} – {money.format(t.rangeHighEUR)}
                </strong>
                <span className="text-sm font-bold underline group-open:hidden">
                  Details
                </span>
                <span className="hidden text-sm font-bold underline group-open:inline">
                  Close
                </span>
              </summary>
              <div className="mt-4 grid gap-5 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <h2 className="mb-2 font-bold">Inventory</h2>
                  {d.items.map((item, i) => (
                    <p key={i} className="break-words py-1">
                      {item.qty} × {item.name} · {item.volumeM3} m³ each
                    </p>
                  ))}
                </div>
                <div className="space-y-1">
                  <h2 className="font-bold">Move details</h2>
                  <p>
                    Pickup lift · {d.pickup} · Stair floors {d.originFloors}
                  </p>
                  <p>
                    Delivery lift · {d.delivery} · Stair floors {d.destFloors}
                  </p>
                  <p>Long carry · {d.carry ? "Yes" : "No"}</p>
                  <p>Parking restrictions · {d.parking ? "Yes" : "No"}</p>
                  <p>
                    Movers · {d.movers} · Van loads · {d.loads}
                  </p>
                  <p className="pt-2 font-bold">
                    Calculated total · {money.format(t.totalEUR)}
                  </p>
                </div>
              </div>
            </details>
          );
        })
      )}
      <nav className="mt-5 flex justify-between font-bold">
        {page > 1 ? (
          <Link prefetch={false} href={url + (page - 1)}>
            ← Newer
          </Link>
        ) : (
          <span />
        )}
        {rows && rows.length > 25 && (
          <Link prefetch={false} href={url + (page + 1)}>
            Older →
          </Link>
        )}
      </nav>
    </section>
  );
}
