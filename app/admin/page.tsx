import { persistent } from "./store";
import Received from "./Received";
import SentEmails from "./SentEmails";
import EmailPanel from "./EmailPanel";
import Estimates from "./Estimates";
import Link from "next/link";
import { LockKeyhole, Truck, ArrowLeft, LogOut } from "lucide-react";
import { signedIn, configured } from "./auth";
import { login, logout, saveJob } from "./actions";
import { listJobs } from "./store";
import { stages, type Job } from "./model";
import Settings, { tabs } from "./Settings";
import InboxView from "./InboxView";
import { movePlan, priceRange } from "../estimator/calculation";

export const metadata = {
  title: "FloRemoval | Admin",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
const eur = (n: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    n,
  );
const input =
  "mt-1 block w-full min-w-0 rounded-xl border border-stone-300 bg-white p-3 text-base font-normal focus:outline-green-800";
const button =
  "rounded-full bg-green-900 px-6 py-3 font-bold text-white hover:bg-green-800";
const panel = "min-w-0 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6";
const range = (j: Job) =>
  j.distanceKm !== null && j.quote
    ? priceRange(j.quote.plan)
    : "Travel pending";

function Detail({ job: j }: { job: Job }) {
  const q = j.quote;
  const balance =
    j.price !== null && j.expense !== null ? j.price - j.expense : null;
  return (
    <>
      <Link
        href="/admin"
        className="mb-5 inline-flex items-center gap-2 text-sm font-bold"
      >
        <ArrowLeft size={16} />
        Quote inbox
      </Link>
      <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-5">
          <section className={panel}>
            <p className="text-sm text-stone-600">
              Received{" "}
              {new Date(j.received).toLocaleString("en-IE", {
                timeZone: "Europe/Dublin",
              })}{" "}
              · Office email {j.notification.toLowerCase()}
            </p>
            <h1 className="my-3 break-words text-3xl font-black">{j.name}</h1>
            <div className="flex flex-wrap gap-4 text-green-800 underline">
              <a href={"mailto:" + j.email} className="break-all">
                {j.email}
              </a>
              <Link
                className="font-bold"
                href={"/admin?tab=email&job=" + j.id}
                prefetch={false}
              >
                Email customer
              </Link>
              <a href={"tel:" + j.phone}>{j.phone}</a>
            </div>
            <dl className="my-5 grid gap-3 rounded-xl bg-[#f5f7f3] p-4 text-sm">
              {[
                ["Pickup", j.pickup],
                ["Delivery", j.destination],
                ["Requested date", j.date],
                [
                  "Distance",
                  j.distanceKm === null
                    ? "Pending"
                    : j.distanceKm +
                      " km" +
                      (j.manualDistance ? " (manual)" : ""),
                ],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7rem_1fr] gap-2">
                  <dt className="font-bold">{label}</dt>
                  <dd className="min-w-0 break-words">{value || "—"}</dd>
                </div>
              ))}
            </dl>
            <h2 className="font-bold">Request notes</h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-stone-700">
              {j.notes || "No notes"}
            </p>
          </section>
          {q && (
            <section className={panel}>
              <h2 className="mb-4 text-xl font-black">
                {q.totals.items} {q.totals.items === 1 ? "item" : "items"} ·{" "}
                {q.totals.volumeM3} m³
              </h2>
              {q.items.map((i) => (
                <div
                  key={i.id}
                  className="flex justify-between gap-3 border-t py-3 text-sm"
                >
                  <span>
                    {i.qty} × {i.name}
                  </span>
                  <span className="shrink-0">
                    {Number((i.volumeM3 * i.qty).toFixed(6))} m³
                  </span>
                </div>
              ))}
            </section>
          )}
        </div>
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl bg-[#123e30] p-6 text-white">
            <h2>Customer estimate incl. VAT</h2>
            <p className="my-2 text-2xl font-black text-[#d5ef9e]">
              {range(j)}
            </p>
            {q && <p className="text-sm">{movePlan(q.plan)}</p>}
            {q && j.distanceKm !== null ? (
              <dl className="mt-4 space-y-2 border-t border-white/30 pt-4 text-sm">
                {[
                  ["Estimated cost", eur(q.cost.total)],
                  ["Revenue ex VAT", eur(q.plan.preMin)],
                  ["Estimated profit", eur(q.plan.preMin - q.cost.total)],
                  ["Original margin", q.originalMargin.toFixed(1) + "%"],
                  ["Protected margin", q.margin.toFixed(1) + "%"],
                  ["Target", q.target + "%"],
                ].map(([label, value]) => (
                  <div className="flex justify-between" key={label}>
                    <dt>{label}</dt>
                    <dd className="font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm">
                Confirm the route before agreeing a price.
              </p>
            )}
          </section>
          <form
            action={saveJob}
            className={panel + " space-y-4 text-sm font-bold"}
          >
            <h2 className="text-xl font-black">Manage job</h2>
            <input type="hidden" name="id" value={j.id} />
            <input type="hidden" name="version" value={j.version} />
            <label className="block">
              Status
              <select name="status" defaultValue={j.status} className={input}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              Scheduled date
              <input
                name="scheduled"
                type="date"
                defaultValue={j.scheduled}
                className={input}
              />
            </label>
            <label className="block">
              Agreed price ex VAT (€)
              <input
                name="price"
                type="number"
                step=".01"
                min="0"
                defaultValue={j.price ?? ""}
                className={input}
              />
            </label>
            <label className="block">
              Actual cost ex VAT (€)
              <input
                name="expense"
                type="number"
                step=".01"
                min="0"
                defaultValue={j.expense ?? ""}
                className={input}
              />
            </label>
            {balance !== null && <p>Recorded profit {eur(balance)}</p>}
            <label className="block">
              Private notes
              <textarea
                rows={3}
                name="memo"
                maxLength={5000}
                defaultValue={j.memo}
                className={input}
              />
            </label>
            <p className="font-normal text-stone-600">
              Updates are internal. Customers won’t receive an email.
            </p>
            <button className={button}>Save changes</button>
          </form>
        </div>
      </div>
    </>
  );
}

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    message?: string;
    after?: string;
    before?: string;
    page?: string;
    job?: string;
    error?: string;
    saved?: string;
    tab?: string;
    updated?: string;
  }>;
}) {
  const params = await searchParams;
  if (!(await signedIn()))
    return (
      <div className="-mx-4 grid min-h-screen place-items-center bg-[#123e30] px-4 md:-mx-10">
        <form
          action={login}
          className="w-full max-w-md space-y-6 rounded-3xl bg-white p-7 text-green-950 shadow-xl sm:p-10"
        >
          <LockKeyhole size={32} />
          <h1 className="text-3xl font-black">FloRemoval admin</h1>
          {configured ? (
            <>
              <label className="block font-bold">
                Username
                <input
                  className={input}
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  maxLength={128}
                />
              </label>
              <label className="block font-bold">
                Password
                <input
                  className={input}
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={256}
                />
              </label>
              {params.updated === "1" && (
                <p role="status">Password changed. Sign in again.</p>
              )}
              {params.error === "login" && (
                <p role="alert" className="text-red-700">
                  Incorrect username or password.
                </p>
              )}
              <button className={button + " w-full"}>Sign in</button>
            </>
          ) : (
            <p>Admin access is not configured on this server.</p>
          )}
          <Link href="/" className="block text-center text-sm underline">
            Return to website
          </Link>
        </form>
      </div>
    );
  const available = (key: string) =>
    persistent || !["estimates", "users", "volumes"].includes(key);
  const tab =
    params.tab && available(params.tab) && Object.hasOwn(tabs, params.tab)
      ? (params.tab as keyof typeof tabs)
      : "inbox";
  const jobs =
    persistent && tab === "inbox" ? await listJobs().catch(() => null) : [];
  const job = jobs?.find((j) => j.id === params.job);
  return (
    <div className="-mx-4 min-h-screen bg-[#f6f6f1] px-4 pb-14 text-[#143c2f] md:-mx-10 md:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between border-b border-green-950/15 py-5">
          <Link href="/admin" className="flex items-center gap-2 font-black">
            <Truck size={26} />
            FloRemoval{" "}
            <span className="hidden text-sm font-normal sm:inline">Admin</span>
          </Link>
          <form action={logout}>
            <button className="flex items-center gap-2 text-sm font-bold">
              <LogOut size={16} />
              Sign out
            </button>
          </form>
        </header>
        <nav className="mb-6 flex flex-wrap gap-2" aria-label="Administration">
          {Object.entries(tabs)
            .filter(([id]) => available(id))
            .map(([id, title]) => (
              <Link
                key={id}
                prefetch={false}
                aria-current={tab === id ? "page" : undefined}
                href={id === "inbox" ? "/admin" : "/admin?tab=" + id}
                className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-bold hover:border-green-800 aria-[current=page]:bg-green-900 aria-[current=page]:text-white"
              >
                {!persistent && id === "inbox" ? "Overview" : title}
              </Link>
            ))}
        </nav>
        {params.saved === "1" && (job || tab !== "inbox") && (
          <p role="status" className="mb-5 rounded-xl bg-green-100 p-3">
            Changes saved.
          </p>
        )}
        {params.error && (
          <p role="alert" className="mb-5 rounded-xl bg-amber-100 p-3">
            {params.error === "password"
              ? "Check the current password and enter a different matching password of at least 8 characters."
              : params.error === "stale"
                ? "Another session saved settings first. Review the current values before saving again."
                : params.error === "value"
                  ? "Check each setting is within its allowed range."
                  : params.error === "conflict"
                    ? "This job changed in another session. Review the latest details and try again."
                    : "Check the amounts and scheduled date. A booking needs a date."}
          </p>
        )}
        {tab === "received" ? (
          <Received
            message={params.message}
            after={params.after}
            before={params.before}
          />
        ) : tab === "sent" ? (
          <SentEmails
            message={params.message}
            after={params.after}
            before={params.before}
          />
        ) : tab === "email" ? (
          <EmailPanel jobId={params.job} />
        ) : tab === "estimates" ? (
          <Estimates page={Number(params.page)} />
        ) : tab !== "inbox" ? (
          <Settings tab={tab} />
        ) : !persistent ? (
          <section className="rounded-2xl bg-white p-7">
            <h1 className="text-3xl font-black">Moves & enquiries</h1>
            <p className="my-4">
              Quote requests go to the office by email. Open Sent emails to see
              the notifications and Email inbox to check customer replies.
            </p>
            <Link className="font-bold underline" href="/admin?tab=sent">
              View sent emails
            </Link>
            <p className="mt-6 text-sm text-stone-600">
              This site runs without a database. Booking records and estimator
              activity are not saved. Pricing and inventory reflect the deployed
              configuration.
            </p>
          </section>
        ) : !jobs ? (
          <p role="alert">
            Storage unavailable. Check your database connection and reload.
          </p>
        ) : job ? (
          <Detail key={job.id + job.version} job={job} />
        ) : (
          <>
            <h1 className="mb-6 text-3xl font-black sm:text-4xl">
              Moves & enquiries
            </h1>
            <InboxView
              jobs={jobs.map((j) => ({
                id: j.id,
                name: j.name,
                received: j.received,
                pickup: j.pickup,
                destination: j.destination,
                scheduled: j.scheduled,
                price: j.price,
                expense: j.expense,
                notification: j.notification,
                status: j.status,
                phone: j.phone,
                email: j.email,
                range: range(j),
              }))}
            />
          </>
        )}
      </div>
    </div>
  );
}
