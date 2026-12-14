import { seo } from "../seo";
import Link from "next/link";
export const metadata = seo(
  "/moving-guides",
  "Moving Guides for Ireland",
  "Plan a move in Ireland with a moving day checklist and worked examples of how distance, furniture and access affect removal costs.",
);
export default function Guides() {
  return (
    <section className="mx-auto max-w-5xl py-14 text-green-950">
      <h1 className="text-4xl font-black">Moving guides for Ireland</h1>
      <p className="mt-4 text-lg">
        Start with a budget, then plan the handover at both addresses.
      </p>
      <div className="my-8 grid gap-5 md:grid-cols-2">
        {[
          [
            "costs",
            "How much does a move cost?",
            "Compare three example loads, from a few boxes to a move between counties.",
          ],
          [
            "checklist",
            "What to do before moving day",
            "Work through packing, lift bookings and the final handover in order.",
          ],
        ].map(([slug, title, text]) => (
          <Link
            className="rounded-2xl bg-green-50 p-7 hover:bg-green-100"
            key={slug}
            href={"/moving-guides/" + slug}
          >
            <h2 className="text-2xl font-bold">{title}</h2>
            <p className="my-4">{text}</p>
            <span className="font-bold underline">Read guide →</span>
          </Link>
        ))}
      </div>
      <Link href="/services" className="font-bold underline">
        Browse our moving services
      </Link>
    </section>
  );
}
