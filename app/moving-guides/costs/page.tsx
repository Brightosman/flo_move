import Link from "next/link";
import { seo } from "../../seo";
import { calculateQuote } from "../../api/quote/protectedPricing";
import { priceRange } from "../../estimator/calculation";
export const metadata = seo(
  "/moving-guides/costs",
  "How Much Do Removals Cost in Ireland?",
  "Compare example removal prices for boxes, a furniture delivery and a longer move. See how load size, stairs and driving distance change the estimate.",
);
const examples: {
  title: string;
  km: number;
  quantities: Record<string, number>;
}[] = [
  { title: "Moving boxes across town", km: 8, quantities: { box_medium: 10 } },
  {
    title: "Transporting living room furniture",
    km: 25,
    quantities: { sofa_3: 1, armchair: 2, box_large: 6 },
  },
  {
    title: "Moving between counties",
    km: 180,
    quantities: {
      sofa_3: 1,
      armchair: 2,
      box_large: 6,
      mattress_double: 1,
      dining_chair: 4,
      box_medium: 20,
    },
  },
];
export default function Costs() {
  return (
    <article>
      <Link href="/moving-guides">Moving guides</Link>
      <h1>How much do removals cost in Ireland?</h1>
      <p>
        Two moves with the same driving distance can cost different amounts. A
        van carrying boxes may need one mover, while a sofa can require a second
        person even if there is plenty of room in the van.
      </p>
      <h2>Three example price ranges</h2>
      <p>
        These examples use FloRemoval’s standard calculator settings for a
        weekday with ground-floor access, nearby parking and no long carry. They
        illustrate a budget. Your current quote can vary with rates, access,
        date and measured sizes.
      </p>
      <div className="mt-6 space-y-4">
        {examples.map(({ title, km, quantities }) => {
          const { plan, items, totals } = calculateQuote({
            distanceKm: km,
            quantities,
          });
          return (
            <section key={title} className="rounded-2xl bg-green-50 p-6">
              <div className="flex flex-wrap justify-between gap-2">
                <h3 className="font-bold">{title}</h3>
                <strong>{priceRange(plan)}</strong>
              </div>
              <p>{items.map((i) => i.qty + " × " + i.name).join(", ")}</p>
              <p className="text-sm">
                {km} km · {Number(totals.volumeM3.toFixed(2))} m³ ·{" "}
                {plan.movers} {plan.movers === 1 ? "mover" : "movers"}
              </p>
            </section>
          );
        })}
      </div>
      <h2>Why moving twice as much may cost less than double</h2>
      <p>
        Small jobs still involve sending a vehicle and crew. A few more boxes
        may fit within the same minimum charge. A larger inventory can change
        the number of people or van loads required, which has a bigger effect on
        the price.
      </p>
      <h2>How to compare quotes</h2>
      <p>
        Give each mover the same inventory, route and access details. Check
        whether each price includes VAT, stairs, extra stops, packing materials
        and waiting time. For a{" "}
        <Link href="/services/long-distance-removals">long distance move</Link>,
        ask what happens if everything cannot travel in one load.
      </p>
      <p>
        Before booking, use the{" "}
        <Link href="/moving-guides/checklist">moving checklist</Link> to spot
        access issues that might affect your estimate.
      </p>
    </article>
  );
}
