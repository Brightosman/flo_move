import Link from "next/link";

import {seo} from "../seo";
export const metadata=seo("/faq","Moving FAQs: Quotes, Packing & Access","Find out how to request a moving quote, prepare for moving day and arrange packing for your home or office move in Ireland.");

export default function FAQPage() {
  return (
    <section className="mx-auto max-w-3xl py-16 text-gray-800">
      <h1 className="mb-10 text-4xl font-bold text-[#1B5E20]">
        Frequently asked questions
      </h1>
      <div className="space-y-8 [&_a]:text-[#1B5E20] [&_a]:underline [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold">
        <div>
          <h2>How do I get a quote?</h2>
          <p>
            <Link href="/quote">Request a free quote</Link> with your pickup and
            delivery locations. Include details about bulky items, stairs and
            parking so the team can plan your move.
          </p>
        </div>
        <div>
          <h2>Can you move my home or office?</h2>
          <p>
            Yes. See our <Link href="/services/house-removals">house removals</Link> and{" "}
            <Link href="/services/office-removals">office removals</Link> pages
            for details.
          </p>
        </div>
        <div>
          <h2>Can you help with packing?</h2>
          <p>
            We can pack everything, selected items or just your fragile belongings.
            Tell us what you need when you request your quote.
          </p>
        </div>
        <div>
          <h2>Do you cover my area?</h2>
          <p>
            We serve <Link href="/services/dublin-removals">Dublin</Link> and{" "}
            <Link href="/services/cork-removals">Cork</Link>. For other routes,{" "}
            <Link href="/contact">contact us</Link> with both locations and your
            preferred moving date.
          </p>
        </div>
      </div>
    </section>
  );
}
