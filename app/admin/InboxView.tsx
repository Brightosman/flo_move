"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Search,
  CalendarDays,
  Inbox,
  CircleCheck,
  Wallet,
} from "lucide-react";
import { stages, type Job } from "./model";

export type Summary = Pick<
  Job,
  | "id"
  | "received"
  | "name"
  | "pickup"
  | "destination"
  | "scheduled"
  | "status"
  | "price"
  | "expense"
  | "notification"
> & { range: string; phone: string; email: string };

const euros = (n: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    n,
  );
export default function InboxView({ jobs }: { jobs: Summary[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const booked = jobs.filter((j) => j.status === "Booked").length;
  const completed = jobs.filter((j) => j.status === "Completed");
  const recorded = completed.filter(
    (j) => j.expense !== null && j.price !== null,
  );
  const profit = recorded.reduce((n, j) => n + j.price! - j.expense!, 0);
  const rows = jobs.filter(
    (j) =>
      (filter === "All" || j.status === filter) &&
      [j.name, j.pickup, j.destination, j.phone, j.email, j.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (filter === "Booked")
    rows.sort((a, b) => a.scheduled.localeCompare(b.scheduled));
  return (
    <>
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "New enquiries",
            value: jobs.filter((j) => j.status === "New").length,
            icon: Inbox,
            stage: "New",
          },
          {
            label: "Booked moves",
            value: booked,
            icon: CalendarDays,
            stage: "Booked",
          },
          {
            label: "Completed",
            value: completed.length,
            icon: CircleCheck,
            stage: "Completed",
          },
          {
            label: "Recorded profit",
            value: recorded.length ? euros(profit) : "—",
            icon: Wallet,
            stage: "Completed",
          },
        ].map(({ label, value, icon: Icon, stage }, i) => (
          <button
            key={label}
            onClick={() => {
              setFilter(stage);
              setQuery("");
            }}
            className={`rounded-2xl border p-4 text-left transition hover:border-green-600 sm:p-5 ${i === 0 ? "border-green-950 bg-[#123e30] text-white" : "border-stone-200 bg-white"}`}
          >
            <span className="flex items-center justify-between gap-2 text-sm font-bold">
              {label}
              <Icon size={18} />
            </span>
            <span className="mt-3 block break-words text-xl font-black sm:text-3xl">
              {value}
            </span>
            {i === 3 && (
              <span className="text-xs text-stone-600">
                {recorded.length} of {completed.length} completed jobs · ex VAT
              </span>
            )}
          </button>
        ))}
      </div>
      <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <h2 className="text-xl font-black">
            {filter === "Booked" ? "Booking schedule" : "Quote inbox"}{" "}
            <span className="text-sm text-stone-500">({rows.length})</span>
          </h2>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 py-2">
              <Search size={17} />
              <input
                aria-label="Search quotes"
                placeholder="Customer, route or phone"
                className="min-w-0 flex-1 text-sm"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Filter by status"
              className="rounded-xl border bg-white p-2 text-sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              {stages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="hidden grid-cols-[1.2fr_1.7fr_1fr_1fr_0.8fr_24px] gap-4 bg-stone-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-stone-600 md:grid">
          <span>Customer</span>
          <span>Route</span>
          <span>Move date</span>
          <span>Estimate incl. VAT</span>
          <span>Status</span>
        </div>
        {rows.map((j) => (
          <Link
            key={j.id}
            href={"/admin?job=" + j.id}
            prefetch={false}
            className="grid items-center gap-2 border-t border-stone-100 p-5 hover:bg-green-50 md:grid-cols-[1.2fr_1.7fr_1fr_1fr_0.8fr_24px] md:gap-4"
          >
            <span className="min-w-0 break-words font-bold">
              {j.name}
              <span className="block text-xs font-normal text-stone-500">
                {new Date(j.received).toLocaleDateString("en-IE", {
                  timeZone: "Europe/Dublin",
                })}
              </span>
            </span>
            <span className="min-w-0 break-words text-sm">
              {j.pickup} → {j.destination}
            </span>
            <span className="text-sm">{j.scheduled || "Unscheduled"}</span>
            <span className="text-sm font-bold">{j.range}</span>
            <span>
              <span className="inline-block rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-900">
                {j.status}
              </span>
              {j.notification === "Failed" && (
                <span className="block text-xs text-amber-800">
                  Email failed
                </span>
              )}
            </span>
            <ArrowUpRight size={18} className="hidden md:block" />
          </Link>
        ))}
        {!rows.length && (
          <div className="border-t px-6 py-14 text-center">
            <Inbox className="mx-auto mb-4 text-green-700" size={34} />
            <h3 className="text-lg font-bold">
              {jobs.length ? "No matching requests" : "Your inbox is ready"}
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              {jobs.length
                ? "Try another status or search term."
                : "New requests from the quote form and estimator will appear here."}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
