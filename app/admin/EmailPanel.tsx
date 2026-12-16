import { persistent, db, readReplyTo } from "./store";
import type { RequestDetails } from "./model";
import { priceRange } from "../estimator/calculation";
import Composer from "./Composer";
export default async function EmailPanel({
  jobId,
  thread,
}: {
  jobId?: string;
  thread?: { id: string; to: string; subject: string };
}) {
  const client = persistent ? await db() : null;
  const row =
    jobId && client
      ? (
          await client.execute({
            sql: "SELECT details,scheduled FROM flo_jobs WHERE id=?",
            args: [jobId],
          })
        ).rows[0]
      : null;
  if (jobId && !row)
    return <p>Move unavailable. Return to Moves and select a customer.</p>;
  const job: RequestDetails | null = row
    ? JSON.parse(String(row.details))
    : null;
  const templates = !client
    ? []
    : (
        await client.execute(
          "SELECT id,name,subject,body,version FROM flo_templates ORDER BY name",
        )
      ).rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        subject: String(r.subject),
        body: String(r.body),
        version: Number(r.version),
      }));
  return (
    <Composer
      key={thread?.id || jobId || "manual"}
      thread={thread}
      persistent={persistent}
      templates={templates}
      reply={await readReplyTo()}
      recipient={thread?.to || job?.email || ""}
      initial={{
        reviewLink: process.env.GOOGLE_REVIEW_URL || "",
        name: job?.name || "",
        date: String(row?.scheduled || job?.date || ""),
        pickup: job?.pickup || "",
        delivery: job?.destination || "",
        estimate:
          job?.quote && job.distanceKm != null
            ? priceRange(job.quote.plan)
            : "",
      }}
    />
  );
}
