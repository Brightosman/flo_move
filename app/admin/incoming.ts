import "server-only";
import { load, valid } from "./mailApi";
export type Incoming = {
  id: string;
  from: string;
  to: string[];
  cc?: string[];
  reply_to?: string[];
  subject: string;
  created_at: string;
  message_id?: string;
  headers?: Record<string, string>;
  text?: string;
  html?: string;
  attachments?: { filename: string }[];
};
export function address(value: string) {
  const email = (value.match(/<([^<>]+)>\s*$/)?.[1] || value).trim();
  return /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ? email : "";
}
export function belongs(mail: Incoming, reply: string) {
  return [...mail.to, ...(mail.cc || [])].some((item) => {
    const target = address(item).toLowerCase();
    return (
      !!target &&
      (target === reply.toLowerCase() ||
        /@(?:notifications\.)?floremoval\.com$/.test(target))
    );
  });
}
export async function incoming(id: string, reply: string) {
  if (!valid(id)) return null;
  const mail = await load<Incoming>("/receiving/" + id);
  return belongs(mail, reply) ? mail : null;
}
export function recipientOf(mail: Incoming) {
  return address(mail.reply_to?.[0] || mail.from);
}
export function threadHeaders(mail: Incoming) {
  const id = mail.message_id?.trim();
  if (!id || !/^<[^<>\s]{1,500}>$/.test(id)) return undefined;
  const previous =
    Object.entries(mail.headers || {}).find(
      ([key]) => key.toLowerCase() === "references",
    )?.[1] || "";
  const refs = previous.match(/<[^<>\s]{1,500}>/g) || [];
  return { "In-Reply-To": id, References: [...refs.slice(-10), id].join(" ") };
}
