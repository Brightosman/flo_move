import Hero from "@/components/Hero/page";
import Solutions from "@/components/About/Solutions";
import ScrollUp from "@/components/scrollToTop/scrollUp";
import Link from "next/link";
import { seo, origin, JsonLd } from "./seo";
export const metadata = seo(
  "/",
  "House & Office Removals Across Ireland",
  "Moving home or relocating an office? FloRemoval offers packing and transport across Ireland. Estimate your moving costs or call 089 970 3503 for a quote.",
);
export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@type": "MovingCompany",
          "@id": origin + "/#company",
          name: "FloRemoval",
          url: origin,
          telephone: "+353899703503",
          logo: origin + "/logo.png",
          image: origin + "/images/about/hero2.png",
          areaServed: { "@type": "Country", name: "Ireland" },
        }}
      />
      <ScrollUp />
      <Hero />
      <Solutions />
      <section className="mx-auto mb-12 max-w-5xl rounded-2xl bg-green-50 p-8 text-green-950">
        <h2 className="text-2xl font-bold">Planning a move in Ireland?</h2>
        <p className="mt-3 leading-7 [&_a]:font-semibold [&_a]:underline">
          Explore{" "}
          <Link href="/services/dublin-removals">removals in Dublin</Link> or{" "}
          <Link href="/services/cork-removals">removals in Cork</Link>. For a{" "}
          <Link href="/services/long-distance-removals">
            move between counties
          </Link>
          , use our <Link href="/estimator">moving cost calculator</Link> to see
          how distance and load size affect the estimate.
        </p>
      </section>
    </>
  );
}
