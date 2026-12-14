import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";

export default function Hero() {
  return (
    <section className="rounded-3xl bg-[#f9f7f3]">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-6 py-10 md:grid-cols-2 md:px-10 lg:py-20">
        <div>
          <h1 className="text-4xl font-black leading-tight tracking-tight text-green-950 lg:text-6xl lg:leading-[1.08]">
            Home and office removals <span className="text-[#1B5E20]">across Ireland</span>
          </h1>
          <p className="my-6 max-w-md text-lg leading-relaxed text-stone-700">
            Moving a few boxes or an entire office? Tell us where you’re going and what you need packed, moved or stored.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/quote" className="inline-flex items-center gap-3 rounded-full bg-[#1B5E20] px-6 py-4 font-bold text-white hover:bg-green-900">
              Get a free quote <ArrowRight size={19} aria-hidden />
            </Link>
            <a href="tel:+353899703503" className="inline-flex items-center gap-2 font-bold text-green-950 hover:underline">
              <Phone size={18} aria-hidden /> 089 970 3503
            </a>
          </div>
        </div>
        <Image src="/images/about/hero2.png" alt="" width={1536} height={1024}
          sizes="(min-width: 1280px) 600px, (min-width: 768px) 46vw, 95vw"
          className="h-auto w-full rounded-2xl" priority />
      </div>
    </section>
  );
}
