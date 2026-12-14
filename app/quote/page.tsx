"use client";

import PackingControls from "../estimator/PackingControls";
import { useRef, useState } from "react";
import { Autocomplete } from "@react-google-maps/api";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  MapPin,
  Phone,
  Truck,
  Search,
  Minus,
  Plus,
  CalendarDays,
  Package,
  Sofa,
  CookingPot,
  BedDouble,
  Warehouse,
  LayoutGrid,
} from "lucide-react";
import PlanDetails from "../estimator/PlanDetails";
import { priceRange } from "../estimator/calculation";
import { clamp, eur, useMove } from "../estimator/useMove";

const roomIcons: Record<string, typeof Sofa> = {
  "Living & Dining Room": Sofa,
  "Kitchen & Appliances": CookingPot,
  "Bedroom(s) & Office": BedDouble,
  "Garage & Cellar": Warehouse,
  Others: Package,
  "All items": LayoutGrid,
};

const steps = ["Items", "Route", "Contact"];
const headings = [
  "What are you taking?",
  "Where are you moving?",
  "How can we reach you?",
];
const field =
  "mt-2 block w-full min-w-0 rounded-xl border border-stone-300 bg-white px-4 py-3 text-base font-normal text-stone-900 outline-none placeholder:text-stone-500 focus:border-green-800 focus:ring-4 focus:ring-green-800/10";
const action =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1B5E20] px-6 py-3 font-bold text-white transition hover:bg-green-900 disabled:opacity-60";

export default function QuotePage() {
  const m = useMove();
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const title = useRef<HTMLHeadingElement>(null);
  const selected = m.inventory.filter((item) => m.quantities[item.id]);
  const [allRooms, setAllRooms] = useState(false);
  const room = allRooms ? "All items" : m.activeCategory;
  const items = m.searchLower
    ? m.filteredAll
    : allRooms
      ? m.inventory
      : m.inventory.filter((item) => item.category === m.activeCategory);
  const busy = status === "sending";

  function go(next: number) {
    setStep(next);
    setStatus("idle");
    requestAnimationFrame(() => title.current?.focus());
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || (step === 2 && (m.routePending || !m.pricingCalc))) return;
    if (step === 0 && !m.totalItems) return setStatus("error");
    if (step < 2) return go(step + 1);
    setStatus("sending");
    try {
      await m.sendRequest();
      setStatus("sent");
      requestAnimationFrame(() => title.current?.focus());
    } catch {
      setStatus("error");
    }
  }

  if (!m.ready)
    return (
      <section className="-mx-4 min-h-screen bg-[#f7f6f0] px-4 py-8 text-[#153e2c] md:-mx-10 md:px-10 md:py-12"><div className="mx-auto max-w-6xl"><Intro/><p className="p-12 text-center" role="status">
        {m.catalogueError
          ? "Catalogue unavailable. Please reload or call 089 970 3503."
          : "Loading items…"}
      </p></div></section>
    );
  if (status === "sent")
    return (
      <section className="mx-auto my-16 max-w-xl rounded-3xl bg-green-50 p-10 text-center text-green-950">
        <CircleCheck className="mx-auto mb-5" size={48} />
        <h1 ref={title} tabIndex={-1} className="text-3xl font-bold">
          Quote request sent
        </h1>
        <p className="my-5">
          Thanks, {m.form.name}. Our team will review your move and contact you
          about your quote.
        </p>
        <a href="/" className={action}>
          Back to home
        </a>
      </section>
    );

  return (
    <section className="-mx-4 bg-[#f7f6f0] px-4 py-8 text-[#153e2c] md:-mx-10 md:px-10 md:py-12">
      <div className="mx-auto max-w-6xl">
        <Intro/>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]">
          <form
            onSubmit={submit}
            className="min-w-0 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8"
          >
            {m.removedItems && (
              <p role="status" className="mb-4 text-amber-900">
                Some saved items are no longer available. Review your selection
                before continuing.
              </p>
            )}
            <ol className="mb-7 flex items-center border-b border-stone-200 pb-6">
              {steps.map((label, i) => (
                <li
                  key={label}
                  aria-current={step === i ? "step" : undefined}
                  className={`flex items-center ${i ? "flex-1 before:mx-2 before:h-px before:flex-1 before:bg-stone-200 sm:before:mx-5" : ""}`}
                >
                  <button
                    type="button"
                    disabled={i >= step || busy}
                    onClick={() => go(i)}
                    className={`flex items-center gap-1.5 text-xs font-bold sm:text-base ${i > step ? "text-stone-500" : ""}`}
                  >
                    <span
                      className={`grid h-6 w-6 place-items-center rounded-full text-sm sm:h-8 sm:w-8 ${i === step ? "bg-green-800 text-white" : i < step ? "bg-green-100" : "bg-stone-100"}`}
                    >
                      {i < step ? <Check size={16} /> : i + 1}
                    </span>
                    {label}
                  </button>
                </li>
              ))}
            </ol>
            <h2
              tabIndex={-1}
              ref={title}
              className="mb-5 scroll-mt-32 text-2xl font-bold outline-none"
            >
              {headings[step]}
            </h2>
            <fieldset
              disabled={busy}
              className="min-w-0 space-y-5 text-sm font-bold"
            >
              {step === 1 && (
                <>
                  {(["pickup", "destination"] as const).map((which) => {
                    const pickup = which === "pickup";
                    const input = (
                      <input
                        id={which}
                        required
                        pattern=".*\S.*"
                        className={field}
                        ref={pickup ? m.pickupRef : m.destinationRef}
                        placeholder="Street address, town or Eircode"
                        value={pickup ? m.pickupAddress : m.destinationAddress}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            document.querySelector(
                              ".pac-container:not([style*='display: none']) .pac-item",
                            )
                          )
                            e.preventDefault();
                        }}
                        onChange={(e) => {
                          m.resetRoute();
                          (pickup ? m.setPickupLL : m.setDestinationLL)(null);
                          (pickup
                            ? m.setPickupAddress
                            : m.setDestinationAddress)(e.target.value);
                        }}
                      />
                    );
                    return (
                      <div key={which}>
                        <label htmlFor={which}>
                          {pickup ? "Moving from" : "Moving to"}
                        </label>
                        {m.isLoaded &&
                        window.google?.maps?.places?.Autocomplete ? (
                          <Autocomplete
                            onLoad={pickup ? m.setPickupAC : m.setDestinationAC}
                            options={{
                              fields: ["geometry", "formatted_address", "name"],
                            }}
                            onPlaceChanged={() => m.onPlaceChanged(which)}
                          >
                            {input}
                          </Autocomplete>
                        ) : (
                          input
                        )}
                      </div>
                    );
                  })}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="min-w-0">
                      Preferred moving date
                      <input
                        type="date"
                        required
                        className={field}
                        value={m.form.date}
                        min={new Date().toLocaleDateString("sv-SE", {
                          timeZone: "Europe/Dublin",
                        })}
                        onChange={(e) =>
                          m.setForm({ ...m.form, date: e.target.value })
                        }
                      />
                    </label>
                    <div>
                      Driving distance
                      <div
                        role="status"
                        className="mt-2 rounded-xl bg-green-50 p-3 text-base font-normal"
                      >
                        {m.routeKm !== null
                          ? m.routeKm + " km one way"
                          : m.routePending
                            ? "Calculating route…"
                            : m.routeFailed
                              ? "Route unavailable"
                              : "Enter both addresses"}
                      </div>
                    </div>
                  </div>
                  {m.routeFailed && (
                    <div className="rounded-xl bg-amber-50 p-4 font-normal">
                      We couldn’t find a driving route. Check the addresses or
                      leave the distance blank for our team to confirm.
                      <button
                        type="button"
                        className="ml-2 font-bold underline"
                        onClick={m.retryRoute}
                      >
                        Try again
                      </button>
                      <label className="mt-3 block font-bold">
                        One-way distance (km, optional)
                        <input
                          type="number"
                          step="any"
                          min={0}
                          max={10000}
                          className={field}
                          value={m.manualKm}
                          onChange={(e) => m.setManualKm(e.target.value)}
                        />
                      </label>
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(["Pickup", "Delivery"] as const).map((label, i) => {
                      const lift = i ? m.deliveryLift : m.pickupLift;
                      const setLift = i ? m.setDeliveryLift : m.setPickupLift;
                      const setFloors = i ? m.setFloorsDest : m.setFloorsOrigin;
                      return (
                        <fieldset
                          key={label}
                          className="min-w-0 rounded-xl border border-stone-200 p-4"
                        >
                          <legend className="px-1">{label} access</legend>
                          <div className="flex gap-2">
                            {["Lift", "No lift"].map((choice) => (
                              <label
                                key={choice}
                                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border py-3 has-[:checked]:border-green-800 has-[:checked]:bg-green-50"
                              >
                                <input
                                  className="accent-green-800"
                                  type="radio"
                                  name={label}
                                  required
                                  value={choice}
                                  checked={lift === choice}
                                  onChange={() => {
                                    setLift(choice);
                                    if (choice === "Lift") setFloors(0);
                                  }}
                                />
                                {choice}
                              </label>
                            ))}
                          </div>
                          {lift === "No lift" && (
                            <label className="mt-3 block">
                              Floors by stairs
                              <input
                                className={field}
                                type="number"
                                min={0}
                                max={20}
                                value={i ? m.floorsDest : m.floorsOrigin}
                                onChange={(e) =>
                                  setFloors(
                                    clamp(Number(e.target.value), 0, 20),
                                  )
                                }
                              />
                              <span className="font-normal">
                                Use 0 for ground level.
                              </span>
                            </label>
                          )}
                        </fieldset>
                      );
                    })}
                  </div>
                  <div className="rounded-xl bg-[#f5f7f3] p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label>
                        <input
                          type="checkbox"
                          checked={m.longCarry}
                          onChange={(e) => m.setLongCarry(e.target.checked)}
                        />{" "}
                        Long carry
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={m.parkingIssues}
                          onChange={(e) => m.setParkingIssues(e.target.checked)}
                        />{" "}
                        Parking restrictions
                      </label>
                    </div>
                  </div>
                </>
              )}
              {step === 0 && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(["Studio", "1-bed", "2-bed"] as const).map((size) => (
                      <button
                        type="button"
                        className="rounded-full border border-green-800/30 px-4 py-2 hover:bg-green-50"
                        key={size}
                        onClick={() => {
                          if (
                            m.totalItems &&
                            !confirm(
                              "Replace your current items with this preset?",
                            )
                          )
                            return;
                          m.applyPreset(size);
                          m.setSearch("");
                        }}
                      >
                        {size} preset
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search
                      className="absolute left-4 top-4 text-stone-500"
                      size={18}
                    />
                    <input
                      aria-label="Search all items"
                      placeholder="Search all rooms"
                      type="search"
                      className={field + " pl-11"}
                      value={m.search}
                      onChange={(e) => m.setSearch(e.target.value)}
                    />
                  </div>
                  <fieldset>
                    <legend className="mb-2 text-base">Browse by room</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {[...m.categories, "All items"].map((category) => {
                        const Icon = Object.hasOwn(roomIcons, category)
                          ? roomIcons[category]
                          : Package;
                        const active = !m.searchLower && category === room;
                        const count =
                          category === "All items"
                            ? m.totalItems
                            : selected.reduce(
                                (sum, item) =>
                                  item.category === category
                                    ? sum + m.quantities[item.id]
                                    : sum,
                                0,
                              );
                        return (
                          <button
                            key={category}
                            type="button"
                            aria-pressed={active}
                            aria-controls="quote-items"
                            onClick={() => {
                              m.setSearch("");
                              setAllRooms(category === "All items");
                              if (category !== "All items")
                                m.setActiveCategory(category);
                            }}
                            className={`relative flex min-h-20 min-w-0 [overflow-wrap:anywhere] flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center leading-tight focus-visible:outline-offset-2 focus-visible:outline-green-800 ${active ? "border-green-900 bg-green-900 text-white" : "border-stone-200 bg-stone-50 hover:border-green-700 hover:bg-green-50"}`}
                          >
                            <Icon aria-hidden size={22} strokeWidth={1.7} />
                            {category === "Bedroom(s) & Office"
                              ? "Bedrooms & Office"
                              : category}
                            {count > 0 && (
                              <span className="absolute right-1 top-1 rounded-full bg-[#d5ef9e] px-1.5 py-0.5 text-xs text-green-950">
                                {count}
                                <span className="sr-only"> selected</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                  <h3 aria-live="polite">
                    {m.searchLower
                      ? "Search results"
                      : room === "Bedroom(s) & Office"
                        ? "Bedrooms & Office"
                        : room}{" "}
                    · {items.length}
                  </h3>
                  <div
                    id="quote-items"
                    key={m.searchLower || room}
                    className="max-h-[28rem] divide-y overflow-y-auto rounded-xl border px-3"
                  >
                    {items.map((item) => {
                      const qty = m.quantities[item.id] || 0;
                      return (
                        <div key={item.id} className="py-3">
                          <div className="flex items-center justify-between gap-2">
                            <span>
                              {item.name}
                              <small className="block font-normal text-stone-600">
                                {Number(item.volumeM3.toFixed(6))} m³ each
                              </small>
                            </span>
                            <div className="flex items-center">
                              <button
                                type="button"
                                disabled={!qty}
                                className="rounded-full bg-green-50 p-3 disabled:opacity-30"
                                aria-label={"Remove " + item.name}
                                onClick={() => m.setQty(item.id, qty - 1)}
                              >
                                <Minus size={16} />
                              </button>
                              <input
                                aria-label={item.name + " quantity"}
                                className="w-10 text-center text-base"
                                inputMode="numeric"
                                value={qty || ""}
                                placeholder="0"
                                onChange={(e) =>
                                  m.setQty(item.id, Number(e.target.value))
                                }
                              />
                              <button
                                type="button"
                                className="rounded-full bg-green-100 p-3"
                                aria-label={"Add " + item.name}
                                onClick={() => m.setQty(item.id, qty + 1)}
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                          {qty > 0 && (
                            <PackingControls
                              item={item}
                              qty={qty}
                              sizes={m.sizes}
                              setSizes={m.setSizes}
                              setChoices={m.setChoices}
                            />
                          )}
                        </div>
                      );
                    })}
                    {!items.length && (
                      <p className="py-4">
                        No matches. Try a shorter search or mention the item in
                        your notes.
                      </p>
                    )}
                  </div>
                  <p className="font-normal">
                    {m.totalItems} items selected ·{" "}
                    {Number(m.totalVolume.toFixed(6))} m³
                  </p>
                </>
              )}
              {step === 2 && (
                <>
                  {(["name", "email", "phone"] as const).map((key, i) => (
                    <label key={key} className="block">
                      {["Full name", "Email address", "Phone number"][i]}
                      <input
                        required
                        className={field}
                        autoComplete={["name", "email", "tel"][i]}
                        type={["text", "email", "tel"][i]}
                        value={m.form[key]}
                        onChange={(e) =>
                          m.setForm({ ...m.form, [key]: e.target.value })
                        }
                      />
                    </label>
                  ))}
                  <label className="block">
                    Additional notes (optional)
                    <textarea
                      rows={3}
                      className={field}
                      placeholder="Extra items, packing requests or date flexibility"
                      value={m.form.notes}
                      onChange={(e) =>
                        m.setForm({ ...m.form, notes: e.target.value })
                      }
                    />
                  </label>
                  <p className="font-normal text-stone-600">
                    Sending this request won’t book your move.
                  </p>
                </>
              )}
            </fieldset>
            {status === "error" && (step !== 0 || !m.totalItems) && (
              <p role="alert" className="mt-4 text-red-800">
                {m.priceChanged
                  ? "Rates changed. Review the updated estimate and submit again."
                  : step === 0
                    ? "Add an item or choose a preset to continue."
                    : "We couldn’t send your request. Please try again or call us."}
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              {step > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  className="flex items-center gap-2 font-bold"
                  onClick={() => go(step - 1)}
                >
                  <ArrowLeft size={17} />
                  Back
                </button>
              )}
              <button
                type="submit"
                disabled={
                  busy ||
                  !m.ready ||
                  (step === 2 && (m.routePending || !m.pricingCalc))
                }
                className={action + " ml-auto"}
              >
                {busy
                  ? "Sending…"
                  : ["Enter route", "Contact details", "Request free quote"][
                      step
                    ]}
                <ArrowRight size={18} />
              </button>
            </div>
          </form>
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-28">
            <section className="overflow-hidden rounded-3xl bg-[#123e30] p-6 text-white sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Your move</h2>
                <Truck size={36} strokeWidth={1.5} className="text-[#d5ef9e]" />
              </div>
              <div className="relative space-y-5 before:absolute before:left-[9px] before:top-5 before:h-[calc(100%-2.5rem)] before:border-l before:border-dashed before:border-white/50">
                {[m.pickupAddress, m.destinationAddress].map((address, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <MapPin
                      className="z-10 shrink-0 bg-[#123e30] text-[#d5ef9e]"
                      size={20}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-widest text-green-100/80">
                        {i ? "To" : "From"}
                      </p>
                      <p className="mt-1 break-words">
                        {address || (i ? "Delivery address" : "Pickup address")}
                      </p>
                      <p className="text-sm text-green-100">
                        {i ? m.deliveryLift : m.pickupLift}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="my-6 space-y-4 border-y border-white/20 py-5">
                <p className="flex items-center gap-4">
                  <CalendarDays size={20} className="text-[#d5ef9e]" />
                  {m.form.date
                    ? new Date(m.form.date + "T12:00").toLocaleDateString(
                        "en-IE",
                        { dateStyle: "long" },
                      )
                    : "Date to be chosen"}
                </p>
                <p className="flex items-center gap-4">
                  <Package size={20} className="text-[#d5ef9e]" />
                  {m.totalItems} items · {Number(m.totalVolume.toFixed(6))} m³
                </p>
                {!!selected.length && (
                  <details>
                    <summary className="cursor-pointer text-sm underline underline-offset-4">
                      Review selected items
                    </summary>
                    <ul className="mt-3 max-h-44 overflow-auto text-sm print:max-h-none">
                      {selected.map((item) => (
                        <li className="py-1" key={item.id}>
                          {m.quantities[item.id]} × {item.description}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <div aria-live="polite">
                {m.totalItems && !m.pricingCalc ? (
                  m.priceError ? (
                    <button
                      type="button"
                      onClick={m.retryPrice}
                      className="underline"
                    >
                      Estimate unavailable. Try again
                    </button>
                  ) : (
                    <p>Updating estimate…</p>
                  )
                ) : m.pricingCalc ? (
                  <>
                    <p className="text-sm">
                      {m.distanceKm === null
                        ? "Estimate before travel"
                        : "Estimated range including VAT"}
                    </p>
                    <p className="mt-1 text-2xl font-black text-[#d5ef9e]">
                      {priceRange(m.pricingCalc)}
                    </p>
                    <PlanDetails
                      pricing={m.pricing}
                      plan={m.pricingCalc}
                      date={m.form.date}
                    />
                    <p className="mt-2 text-sm text-green-100">
                      {m.distanceKm === null
                        ? m.routePending
                          ? "Calculating driving distance…"
                          : "Travel excluded until the distance is known."
                        : m.distanceKm + " km one way"}
                    </p>
                  </>
                ) : (
                  <p className="text-green-100">
                    Add items to see an estimated price.
                  </p>
                )}
              </div>
              {m.pricingCalc && (
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer underline underline-offset-4">
                    How we calculated the estimate
                  </summary>
                  <dl className="mt-3 space-y-2">
                    {Object.entries({
                      "Base fee": m.pricing.baseFeeEUR,
                      Volume: m.pricingCalc.volumeCost,
                      Handling: m.totalSurcharge,
                      Access: m.accessCost,
                      Travel:
                        m.distanceKm === null
                          ? null
                          : m.pricingCalc.distanceCost,
                      "Service minimum adjustment":
                        m.pricingCalc.minimumAdjustment,
                      "Weekend premium": m.pricingCalc.weekendCost,
                      VAT: m.pricingCalc.vat,
                      "Calculated amount": m.pricingCalc.grand,
                    }).map(([label, value]) => (
                      <div key={label} className="flex justify-between">
                        <dt>{label}</dt>
                        <dd>{value === null ? "Pending" : eur(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </section>
            <a
              className="flex items-center justify-center gap-3 text-sm font-bold hover:underline"
              href="tel:+353899703503"
            >
              <Phone size={17} /> Need help? Call 089 970 3503
            </a>
            {!!m.totalItems && (
              <div className="flex justify-center gap-5 text-sm underline print:hidden">
                <button onClick={m.shareLink}>Share inventory</button>
                <button onClick={() => window.print()}>Print</button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Clear all selected items?")) {
                      m.clearAll();
                      if (step > 0) go(0);
                    }
                  }}
                >
                  Clear items
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}

function Intro(){return (<> <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
          Get a free moving quote
        </h1>
        <p className="mb-7 mt-3 text-stone-600">
          Tell us about your move. We’ll review the details and confirm your
          price. We save estimate details for service planning, without your contact details or addresses.
        </p> </>)}
