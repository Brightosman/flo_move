import "server-only";
export const valid = (value?: string) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
export const date = new Intl.DateTimeFormat("en-IE", {
  timeZone: "Europe/Dublin",
  dateStyle: "medium",
  timeStyle: "short",
});
export async function load<T>(suffix: string): Promise<T> {
  const result = await fetch("https://api.resend.com/emails" + suffix, {
    cache: "no-store",
    headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY },
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok) throw Error("History unavailable");
  return result.json();
}
export type Params = { message?: string; after?: string; before?: string };
