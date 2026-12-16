"use server";
import { incoming, recipientOf, threadHeaders } from "./incoming";
import { Resend } from "resend";
import { randomUUID } from "node:crypto";
import { signedIn } from "./auth";
import { persistent, db, readReplyTo } from "./store";
import { revalidatePath } from "next/cache";

function valid(subject: string, body: string) {
  return (
    typeof subject === "string" &&
    typeof body === "string" &&
    subject.trim() &&
    body.trim() &&
    subject.length <= 200 &&
    body.length <= 12000 &&
    !/[\r\n]/.test(subject)
  );
}
export async function saveTemplate(
  id: string,
  version: number,
  name: string,
  subject: string,
  body: string,
  remove = false,
) {
  if (!(await signedIn())) return "Sign in again.";
  if (!persistent) return "Managed in site configuration.";
  if (!remove && (!valid(subject, body) || !name.trim() || name.length > 80))
    return "Enter a template name, subject and message.";
  const result = await (
    await db()
  ).execute(
    remove
      ? {
          sql: "DELETE FROM flo_templates WHERE id=? AND version=?",
          args: [id, version],
        }
      : id
        ? {
            sql: "UPDATE OR IGNORE flo_templates SET name=?,subject=?,body=?,version=version+1 WHERE id=? AND version=?",
            args: [name.trim(), subject, body, id, version],
          }
        : {
            sql: "INSERT OR IGNORE INTO flo_templates(id,name,subject,body) VALUES(?,?,?,?)",
            args: [randomUUID(), name.trim(), subject, body],
          },
  );
  if (!result.rowsAffected)
    return "Name already used or template changed. Refresh and try again.";
  revalidatePath("/admin");
  return "";
}
export async function saveReplyTo(value: string) {
  if (!(await signedIn())) return "Sign in again.";
  if (!persistent) return "Managed in site configuration.";
  if (typeof value !== "string") return "Enter one valid email address.";
  const address = value.trim();
  if (
    address &&
    (address.length > 254 ||
      address.split("@")[0].length > 64 ||
      !/^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
        address,
      ))
  )
    return "Enter one valid email address.";
  const client = await db();
  if (address)
    await client.execute({
      sql: "INSERT INTO flo_email_settings(id,reply_to) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET reply_to=excluded.reply_to",
      args: [address],
    });
  else await client.execute("DELETE FROM flo_email_settings WHERE id=1");
  revalidatePath("/admin");
  return "";
}
export async function sendEmail(
  to: string,
  subject: string,
  body: string,
  key: string,
  reviewedReply: string,
  threadId?: string,
) {
  if (!(await signedIn())) return "Sign in again.";
  if (
    typeof to !== "string" ||
    to.length > 254 ||
    !/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to) ||
    !valid(subject, body) ||
    /[{}]{2}/.test(subject + body) ||
    !/^[a-f0-9-]{36}$/.test(key)
  )
    return "Check the recipient, subject and message. Fill in all template fields.";
  if (!process.env.RESEND_API_KEY) return "Email delivery is not configured.";
  const reply = await readReplyTo();
  if (reply !== reviewedReply)
    return "The Reply-To address changed. Refresh and review the email again.";
  let headers;
  if (threadId) {
    const original = await incoming(threadId, reply);
    if (!original || recipientOf(original) !== to)
      return "Original message unavailable. Reopen the inbox.";
    headers = threadHeaders(original);
  }
  const safe = body
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/\r?\n/g, "<br>");
  const result = await new Resend(process.env.RESEND_API_KEY).emails.send(
    {
      from: "FloRemoval Ireland <noreply@notifications.floremoval.com>",
      headers,
      replyTo: reply || undefined,
      to: [to],
      subject,
      text: body,
      html:
        '<div style="max-width:580px;margin:auto;font:16px/1.6 Arial,sans-serif;color:#143c2f"><div style="background:#143c2f;color:white;font-size:21px;padding:20px"><strong>FloRemoval Ireland</strong></div><div style="padding:20px">' +
        safe +
        "</div></div>",
    },
    { idempotencyKey: "admin-email-" + key },
  );
  return result.data?.id
    ? ""
    : "Email was not confirmed. Check Resend before retrying.";
}
