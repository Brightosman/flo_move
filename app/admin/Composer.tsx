"use client";
import { useState } from "react";
import { saveReplyTo, saveTemplate, sendEmail } from "./emailActions";
type Template = {
  id: string;
  name: string;
  subject: string;
  body: string;
  version: number;
};
const starters = [
  [
    "Moving estimate",
    "Your moving estimate from FloRemoval",
    "Thanks for getting in touch. Based on the details you provided, we estimate your move from {{pickup}} to {{delivery}} will cost {{estimate}}.\n\nThis is an estimate. Please contact us to confirm the final price and availability.",
  ],
  [
    "Booking confirmation",
    "Your move is booked for {{date}}",
    "We’ve booked your move for {{date}}.\n\nPickup: {{pickup}}\nDelivery: {{delivery}}\n\nPlease let us know if your access arrangements change.",
  ],
  [
    "Moving day reminder",
    "A reminder about your move on {{date}}",
    "We’re looking forward to helping you move on {{date}}. Please have your boxes sealed and labelled, and make sure we can park near the entrance.",
  ],
  [
    "Follow-up",
    "Any questions about your move?",
    "I’m following up on your moving enquiry. Is there anything we can clarify about your estimate or the next steps?",
  ],
  [
    "Google review request",
    "How did your move go?",
    "Thank you for choosing FloRemoval. If you have a moment, please share an honest Google review of your move. What went well, and what could we improve?\n\n{{reviewLink}}\n\nYour feedback is optional and helps other people plan their move.",
  ],
  [
    "Thank you",
    "Thank you for choosing FloRemoval",
    "Thank you for trusting us with your move. We hope you’re settling in well. We’d love to hear how it went.",
  ],
].map(([name, subject, text], i) => ({
  id: "starter" + i,
  name,
  subject,
  version: 0,
  body: "Hi {{name}},\n\n" + text + "\n\nKind regards,\nThe FloRemoval team",
}));
const empty = { id: "", version: 0, name: "", subject: "", body: "" };
const field =
  "mt-1 block w-full min-w-0 rounded-xl border border-stone-300 bg-white p-3 font-normal focus:outline-green-800";
const button =
  "rounded-full bg-green-900 px-5 py-3 font-bold text-white disabled:opacity-50";
export default function Composer({
  thread,
  persistent,
  templates,
  recipient,
  initial,
  reply,
}: {
  thread?: { id: string; subject: string };
  persistent: boolean;
  templates: Template[];
  recipient: string;
  initial: Record<string, string>;
  reply: string;
}) {
  const initialDraft = thread ? { ...empty, subject: thread.subject } : empty;
  const [draft, setDraft] = useState(initialDraft);
  const [to, setTo] = useState(recipient);
  const [values, setValues] = useState(initial);
  const [status, setStatus] = useState("");
  const [replyStatus, setReplyStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState("");
  const [sent, setSent] = useState(false);
  const render = (text: string) =>
    text.replace(
      /{{(\w+)}}/g,
      (token, key) =>
        (Object.hasOwn(values, key) && values[key].trim()) || token,
    );
  const subject = render(draft.subject),
    body = render(draft.body);
  const fields = Object.keys(values).filter((key) =>
    (draft.subject + draft.body).includes("{{" + key + "}}"),
  );
  const saved = draft.version > 0;
  async function run(
    task: () => Promise<string>,
    success: string,
    done: () => void,
  ) {
    setBusy(true);
    setStatus("");
    try {
      const error = await task();
      if (error) setStatus(error);
      else {
        done();
        setStatus(success);
      }
    } catch {
      setStatus("Could not confirm the action. Check before retrying.");
    } finally {
      setBusy(false);
    }
  }
  function persist(remove = false, copy = false) {
    if (remove && !window.confirm("Delete this shared template?")) return;
    run(
      () =>
        saveTemplate(
          copy || !saved ? "" : draft.id,
          draft.version,
          draft.name,
          draft.subject,
          draft.body,
          remove,
        ),
      remove ? "Template deleted." : "Template saved for all admins.",
      () => setDraft(remove ? empty : { ...draft, id: "", version: 0 }),
    );
  }
  return (
    <section className="rounded-2xl border bg-white p-5 sm:p-8">
      {thread ? (
        <h2 className="text-2xl font-black">Reply</h2>
      ) : (
        <>
          {" "}
          <h1 className="text-3xl font-black">Email customer</h1>
          {persistent ? (
            <>
              {" "}
              <form
                className="mt-5 rounded-xl bg-green-50 p-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const address = String(
                    new FormData(e.currentTarget).get("replyTo") ?? "",
                  ).trim();
                  setBusy(true);
                  setReplyStatus("");
                  try {
                    const error = await saveReplyTo(address);
                    setReplyStatus(
                      error ||
                        (address
                          ? "Reply-To saved for all admins."
                          : "Default restored."),
                    );
                  } catch {
                    setReplyStatus(
                      "Could not confirm the change. Refresh and check the address.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <fieldset
                  disabled={busy || !!review || sent}
                  className="flex min-w-0 flex-wrap items-end gap-3 disabled:opacity-60"
                >
                  <label className="min-w-0 flex-auto text-sm font-bold">
                    Reply-To email
                    <input
                      key={reply}
                      className={field}
                      type="email"
                      name="replyTo"
                      maxLength={254}
                      defaultValue={reply}
                      placeholder="office@example.com"
                      onChange={() => setReplyStatus("")}
                    />
                  </label>
                  <button className={button}>Save Reply-To</button>
                </fieldset>
                <p className="mt-2 text-sm">
                  Applies to emails sent by all admins from this page. Clear and
                  save to restore the default.
                </p>
                <p role="status" className="font-bold text-sm">
                  {replyStatus}
                </p>
              </form>
              <p className="mt-2 text-sm text-stone-600">
                Open a move to fill customer details automatically, or enter
                them here. Templates are shared with all admins.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm">
              Choose a built-in template or write a custom message. Replies use
              the server’s FLO_REPLY_TO address when configured.
            </p>
          )}
        </>
      )}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <fieldset
          disabled={busy || !!review || sent}
          className="min-w-0 space-y-4 text-sm font-bold disabled:opacity-60"
          onChange={() => setStatus("")}
        >
          <label className="block">
            Template
            <select
              className={field}
              value={draft.id}
              onChange={(e) => {
                const selected =
                  [...starters, ...templates].find(
                    (t) => t.id === e.target.value,
                  ) || empty;
                setDraft(
                  thread ? { ...selected, subject: thread.subject } : selected,
                );
              }}
            >
              <option value="">Custom message</option>
              {[starters, templates].map((group, i) => (
                <optgroup
                  key={i}
                  label={i ? "Saved templates" : "Starter templates"}
                >
                  {group.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block">
            Recipient email
            <input
              className={field}
              type="email"
              readOnly={!!thread}
              value={to}
              onChange={(e) => setTo(e.target.value.trim())}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((key) => (
              <label key={key} className="capitalize">
                {key}
                <input
                  className={field}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              </label>
            ))}
          </div>
          <label className="block">
            Subject
            <input
              className={field}
              maxLength={200}
              value={draft.subject}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
            />
          </label>
          <label className="block">
            Message
            <textarea
              className={field}
              rows={9}
              maxLength={12000}
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            />
          </label>
          <p className="font-normal text-stone-600">
            Use these fields in the subject or message
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.keys(values).map((k) => (
              <code className="rounded bg-green-50 p-1" key={k}>
                {"{{" + k + "}}"}
              </code>
            ))}
          </div>
          <details hidden={!!thread || !persistent} className="border-t pt-4">
            <summary className="cursor-pointer">Manage template</summary>
            <p className="my-2 font-normal">
              Save placeholders instead of personal information. Sending a
              message leaves the saved template unchanged.
            </p>
            <label>
              Template name
              <input
                className={field}
                value={draft.name}
                maxLength={80}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-4">
              <button onClick={() => persist()}>
                {saved ? "Update template" : "Save template"}
              </button>
              {saved && (
                <>
                  <button onClick={() => persist(false, true)}>
                    Save as new
                  </button>
                  <button
                    className="text-red-700"
                    onClick={() => persist(true)}
                  >
                    Delete template
                  </button>
                </>
              )}
            </div>
          </details>
        </fieldset>
        <div className="min-w-0 space-y-4 break-words rounded-2xl bg-stone-50 p-5 lg:sticky lg:top-5">
          <h2 className="text-xl font-black">
            {sent ? "Submitted" : review ? "Confirm email" : "Preview"}
          </h2>
          <p>To · {to || "Enter recipient"}</p>
          <p className="text-sm">
            {reply
              ? "Replies go to " + reply
              : "Sent from a no-reply address. Include contact details if needed."}
          </p>
          <strong className="block">{subject || "Your subject"}</strong>
          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="bg-[#143c2f] p-5 text-xl font-bold text-white">
              FloRemoval Ireland
            </div>
            <div className="whitespace-pre-wrap p-5">
              {body || "Your message"}
            </div>
          </div>
          <p role="status" className="font-bold">
            {busy ? "Working…" : status}
          </p>
          {sent ? (
            <button
              className={button}
              onClick={() => {
                setSent(false);
                setDraft(initialDraft);
                setStatus("");
              }}
            >
              {thread ? "Another reply" : "New message"}
            </button>
          ) : review ? (
            <div className="flex flex-wrap gap-4">
              <button
                disabled={busy}
                onClick={() => {
                  setReview("");
                  setStatus("");
                }}
              >
                Back to edit
              </button>
              <button
                disabled={busy}
                className={button}
                onClick={() =>
                  run(
                    () =>
                      sendEmail(to, subject, body, review, reply, thread?.id),
                    "Accepted by Resend for delivery.",
                    () => {
                      setSent(true);
                      setReview("");
                    },
                  )
                }
              >
                Send email
              </button>
            </div>
          ) : (
            <button
              className={button}
              disabled={busy}
              onClick={() => {
                if (
                  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ||
                  !subject.trim() ||
                  !body.trim() ||
                  /[{}]{2}/.test(subject + body)
                ) {
                  setStatus(
                    "Enter a recipient, subject and message and complete all template fields.",
                  );
                  return;
                }
                setStatus("Check the recipient and message before sending.");
                setReview(crypto.randomUUID());
              }}
            >
              Review email
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
