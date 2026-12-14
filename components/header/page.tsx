"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const pages = [
  ["/", "Home"],
  ["/services", "Services"],
  ["/about", "About"],
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className="sticky top-0 z-50 border-b border-green-950/10 bg-white"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 md:px-8">
        <Link href="/" className="mr-auto" onClick={() => setOpen(false)}>
          <Image src="/logo.png" alt="FloRemoval home" width={88} height={88} className="w-16 md:w-[88px]" />
        </Link>
        <button
          ref={toggle}
          type="button"
          className="order-last rounded-lg p-2 text-green-950 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="primary"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="primary" aria-label="Main" className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full max-h-[75vh] flex-col overflow-auto bg-white p-4 shadow-lg lg:static lg:mr-8 lg:flex lg:flex-row lg:gap-6 lg:p-0 lg:shadow-none`}>
          {pages.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}
              aria-current={pathname === href ? "page" : undefined}
              className="rounded-lg px-3 py-3 font-semibold text-green-950 hover:bg-green-50 aria-[current=page]:text-green-700 aria-[current=page]:underline underline-offset-8">
              {label}
            </Link>
          ))}
        </nav>
        <Link href="/quote" onClick={() => setOpen(false)} className="rounded-full bg-[#1B5E20] px-5 py-3 text-sm font-bold text-white hover:bg-green-900">
          Get a free quote
        </Link>
      </div>
    </header>
  );
}
