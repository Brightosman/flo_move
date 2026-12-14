import { valid, date, load, type Params } from "./mailApi";
import "server-only";
import Link from "next/link";
import type { GetEmailResponseSuccess as Email } from "resend";
import { convert } from "html-to-text";
import RefreshActivity from "./RefreshActivity";

const base = "/admin?tab=sent";
const ours = (mail: Email) =>
  /^(?:[^<>]*<noreply@notifications\.floremoval\.com>|noreply@notifications\.floremoval\.com)$/i.test(
    mail.from.trim(),
  );
function Metadata({ mail }: { mail: Email }) {
  const failed = [
    "failed",
    "bounced",
    "complained",
    "suppressed",
    "canceled",
  ].includes(mail.last_event);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-stone-600">
      <span
        className={
          "rounded-full px-3 py-1 font-bold capitalize " +
          (failed ? "bg-red-50 text-red-800" : "bg-stone-100 text-green-950")
        }
      >
        {(mail.last_event || "unknown").replaceAll("_", " ")}
      </span>
      <time>{date.format(new Date(mail.created_at))}</time>
    </div>
  );
}
async function history({ message, after, before }: Params) {
  const cursor = valid(after)
    ? "&after=" + after
    : valid(before)
      ? "&before=" + before
      : "";
  if (message) {
    const back = (
      <Link
        prefetch={false}
        href={base + cursor}
        className="font-bold underline"
      >
        ← Back to sent emails
      </Link>
    );
    const mail = valid(message) ? await load<Email>("/" + message) : null;
    if (!mail || !ours(mail))
      return (
        <>
          {back}
          <p>Message unavailable.</p>
        </>
      );
    return (
      <article className="space-y-4 break-words">
        {back}
        <h2 className="text-2xl font-bold">{mail.subject}</h2>
        <Metadata mail={mail} />
        <dl className="space-y-2 rounded-xl bg-stone-50 p-4 text-sm">
          {[
            ["From", mail.from],
            ["To", mail.to.join(", ")],
            ["Cc", mail.cc?.join(", ")],
            ["Bcc", mail.bcc?.join(", ")],
            ["Reply-To", mail.reply_to?.join(", ")],
          ].map(([label, value]) =>
            value ? (
              <div key={label} className="grid gap-1 sm:grid-cols-[6rem_1fr]">
                <dt className="font-bold">{label}</dt>
                <dd className="min-w-0 break-all">{value}</dd>
              </div>
            ) : null,
          )}
        </dl>
        <div className="whitespace-pre-wrap leading-7">
          {mail.text ||
            (mail.html
              ? convert(mail.html, { wordwrap: false })
              : "Message content unavailable.")}
        </div>
      </article>
    );
  }
  const result = await load<{ data: Email[]; has_more: boolean }>(
    "?limit=25" + cursor,
  );
  const rows = result.data.filter(ours);
  const first = result.data[0],
    last = result.data.at(-1);
  return (
    <>
      {!rows.length && <p>No FloRemoval messages on this page.</p>}
      <ul className="divide-y">
        {rows.map((mail) => (
          <li key={mail.id}>
            <Link
              prefetch={false}
              href={base + cursor + "&message=" + mail.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 hover:bg-green-50"
            >
              <div className="min-w-0 flex-auto break-words sm:basis-1/2">
                <h2 className="font-bold">{mail.subject || "(No subject)"}</h2>
                <p className="mt-1 break-all text-sm text-stone-600">
                  {mail.to.join(", ")}
                </p>
              </div>
              <Metadata mail={mail} />
            </Link>
          </li>
        ))}
      </ul>
      <nav className="mt-5 flex justify-between font-bold">
        {cursor && (
          <Link href={base} prefetch={false}>
            Latest
          </Link>
        )}
        {first && cursor && (!before || result.has_more) && (
          <Link href={base + "&before=" + first.id} prefetch={false}>
            ← Newer
          </Link>
        )}
        {last && (before || result.has_more) && (
          <Link
            className="ml-auto"
            href={base + "&after=" + last.id}
            prefetch={false}
          >
            Older →
          </Link>
        )}
      </nav>
    </>
  );
}
export default async function SentEmails(params: Params) {
  const content = process.env.RESEND_API_KEY ? (
    await history(params).catch(() => (
      <p role="alert">
        Could not load email history. Try Refresh or check Resend read access.{" "}
        <Link className="underline" href={base}>
          Return to latest
        </Link>
      </p>
    ))
  ) : (
    <p>Resend is not configured.</p>
  );
  return (
    <section className="rounded-2xl border bg-white p-5 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black">Sent emails</h1>
        <RefreshActivity />
      </header>
      <p className="mb-6 mt-2 text-sm text-stone-600">
        Dashboard and automated emails available in Resend. Times shown in
        Ireland. Status reflects the latest reported event.
      </p>
      {content}
    </section>
  );
}
