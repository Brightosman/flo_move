import Link from "next/link";
import { convert } from "html-to-text";
import { readReplyTo } from "./store";
import { load, date, valid, type Params } from "./mailApi";
import {
  incoming,
  belongs,
  recipientOf,
  address,
  type Incoming,
} from "./incoming";
import EmailPanel from "./EmailPanel";
import RefreshActivity from "./RefreshActivity";
const base = "/admin?tab=received";
async function contents({ message, after, before }: Params, reply: string) {
  const cursor = valid(after)
    ? "&after=" + after
    : valid(before)
      ? "&before=" + before
      : "";
  if (message) {
    const mail = await incoming(message, reply);
    if (!mail) return <p>Message unavailable for this inbox.</p>;
    const to = recipientOf(mail);
    const subject = (
      "Re: " +
      (mail.subject || "(No subject)")
        .replace(/^(re:\s*)+/i, "")
        .replace(/[\r\n]/g, " ")
    ).slice(0, 200);
    return (
      <>
        <Link
          prefetch={false}
          href={base + cursor}
          className="font-bold underline"
        >
          ← Back to inbox
        </Link>
        <article className="my-5 space-y-3 break-words rounded-xl bg-stone-50 p-5">
          <h2 className="text-2xl font-bold">
            {mail.subject || "(No subject)"}
          </h2>
          <p>From · {mail.from}</p>
          <p>To · {mail.to.join(", ")}</p>
          <time className="block text-sm">
            {date.format(new Date(mail.created_at))}
          </time>
          <div className="whitespace-pre-wrap border-t pt-4">
            {mail.text ||
              (mail.html
                ? convert(mail.html, { wordwrap: false })
                : "No message text")}
          </div>
          {!!mail.attachments?.length && (
            <p>
              Attachments in Resend ·{" "}
              {mail.attachments.map((a) => a.filename).join(", ")}
            </p>
          )}
        </article>
        {to && to !== address(mail.from) && (
          <p className="mb-3 rounded-xl bg-amber-50 p-4">
            The sender requested replies at a different address. Check {to}{" "}
            before sending.
          </p>
        )}
        {to ? (
          <EmailPanel thread={{ id: mail.id, to, subject }} />
        ) : (
          <p>No valid reply address.</p>
        )}
      </>
    );
  }
  const result = await load<{ data: Incoming[]; has_more: boolean }>(
    "/receiving?limit=25" + cursor,
  );
  const rows = result.data.filter((mail) => belongs(mail, reply));
  const first = result.data[0],
    last = result.data.at(-1);
  return (
    <>
      {!rows.length && (
        <p className="rounded-xl bg-stone-50 p-6">
          No incoming emails on this page.
        </p>
      )}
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
                  {mail.from}
                </p>
              </div>
              <time className="text-sm">
                {date.format(new Date(mail.created_at))}
              </time>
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
export default async function Received(params: Params) {
  const reply = await readReplyTo();
  const content = process.env.RESEND_API_KEY ? (
    await contents(params, reply).catch(() => (
      <p role="alert">
        Could not load messages. Try Refresh or check Resend read access.{" "}
        <Link className="underline" href={base}>
          Return to inbox
        </Link>
      </p>
    ))
  ) : (
    <p>Resend is not configured.</p>
  );
  return (
    <section className="rounded-2xl border bg-white p-5 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black">Email inbox</h1>
        <RefreshActivity />
      </header>
      <div className="my-5 break-words text-sm text-stone-600">
        {reply.endsWith(".resend.app") ? (
          <p>Receiving address · {reply}</p>
        ) : (
          <p>
            To receive replies here, copy your receiving address from{" "}
            <a
              className="underline"
              href="https://resend.com/emails/receiving"
              target="_blank"
              rel="noreferrer"
            >
              Resend
            </a>{" "}
            and save it as your{" "}
            <Link className="underline" href="/admin?tab=email">
              Reply-To email
            </Link>
            . An external mailbox won’t sync here.
          </p>
        )}
        <p>Messages from Resend · Irish local time · Manual refresh</p>
      </div>
      {content}
    </section>
  );
}
