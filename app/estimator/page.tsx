"use client";

import { Autocomplete } from "@react-google-maps/api";
import PackingControls from "./PackingControls";
import PlanDetails from "./PlanDetails";
import { priceRange } from "./calculation";
import { useMove, eur, clamp } from "./useMove";

export default function EstimatorPage() {
  const {
    ready,catalogueError,removedItems,categories,pricing,activeCategory, setActiveCategory, search, setSearch, quantities, sizes, setSizes, setChoices,
    form, setForm, pickupRef, destinationRef, setPickupAC, setDestinationAC,
    pickupAddress, destinationAddress, setPickupAddress, setDestinationAddress,
    setPickupLL, setDestinationLL, manualKm, setManualKm, routeKm, distanceKm,
    floorsOrigin, setFloorsOrigin, floorsDest, setFloorsDest, longCarry, setLongCarry,
    parkingIssues, setParkingIssues, isLoaded, searchLower, itemsByCategory,
    totalVolume, totalSurcharge, totalItems, resetRoute, accessCost, pricingCalc, priceError, retryPrice, routePending,
    setQty, clearAll, shareLink, onPlaceChanged, applyPreset, sendRequest
  } = useMove();

  if(!ready)return <section className="bg-[#f9f7f3] min-h-screen py-6 sm:py-10 px-4 sm:px-6 md:px-10"><div className="max-w-6xl mx-auto bg-white shadow-lg rounded-2xl p-4 sm:p-6 md:p-8"><Intro/><p className="p-12 text-center" role="status">{catalogueError?"Catalogue unavailable. Please reload or call 089 970 3503.":"Loading items…"}</p></div></section>;
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!totalItems) return alert("Add at least one item before requesting a quote.");
    try {
      await sendRequest();
      alert("Thanks! We’ll get back to you shortly with a quote.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error sending request.");
    }
  }

  // ---------------- UI ----------------
  return (
    <section className="bg-[#f9f7f3] min-h-screen py-6 sm:py-10 px-4 sm:px-6 md:px-10">
      <div className="max-w-6xl mx-auto bg-white shadow-lg rounded-2xl p-4 sm:p-6 md:p-8">
        <Intro/>

        {/* Address + date + contact */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5 mb-6 sm:mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {(["pickup", "destination"] as const).map(which => {
              const pickup = which === "pickup";
              const input = (
                <input
                  key={which}
                  required
                  ref={pickup ? pickupRef : destinationRef}
                  placeholder={pickup ? "Pickup address" : "Destination address"}
                  className="w-full px-4 py-3 border rounded-lg"
                  value={pickup ? pickupAddress : destinationAddress}
                  onChange={event => {
                    resetRoute();
                    (pickup ? setPickupLL : setDestinationLL)(null);
                    (pickup ? setPickupAddress : setDestinationAddress)(event.target.value);
                  }}
                />
              );
              return isLoaded && window.google?.maps?.places?.Autocomplete ? (
                <Autocomplete key={which} onLoad={pickup ? setPickupAC : setDestinationAC}
                  options={{ fields: ["geometry", "formatted_address", "name"] }}
                  onPlaceChanged={() => onPlaceChanged(which)}>
                  {input}
                </Autocomplete>
              ) : input;
            })}
          </div>
          <div className="rounded-xl bg-green-50 p-4 text-sm text-green-950">
            <label className="flex flex-wrap items-center gap-3 font-semibold">
              One-way driving distance (km)
              <input type="number" step="any" min="0" max="10000" value={manualKm}
                placeholder={routeKm === null ? "Enter km" : String(routeKm)}
                onChange={event => setManualKm(event.target.value)}
                className="w-32 rounded-lg border p-2" />
            </label>
            <p className="mt-2">{manualKm ? "Using your distance. Clear it to use the map route."
              : routeKm !== null ? "Calculated from the selected addresses."
              : "Select both address suggestions or enter road kilometres above. Without a distance, travel is excluded."}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            <input
              type="text"
              placeholder="Your Full Name"
              className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <input
              type="email"
              placeholder="Email Address"
              className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              type="tel"
              placeholder="Phone Number"
              className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            <input
              type="date"
              className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
            <select
              className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
              onChange={(e) => { applyPreset(e.target.value as "Studio" | "1-bed" | "2-bed"); e.target.value = ""; }}
              defaultValue=""
            >
              <option value="" disabled>
                Load preset (replaces items)
              </option>
              <option value="Studio">Studio</option>
              <option value="1-bed">1 bed</option>
              <option value="2-bed">2 bed</option>
            </select>
            <textarea
              placeholder="Any additional notes or requests?"
              className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20] h-[48px]"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          {/* Access inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <LabeledNumberSm label="Floors (origin)" value={floorsOrigin} onChange={setFloorsOrigin} />
            <LabeledNumberSm label="Floors (destination)" value={floorsDest} onChange={setFloorsDest} />
            <label className="flex items-center gap-2 px-3 py-3 border rounded-lg">
              <input type="checkbox" className="h-5 w-5" checked={longCarry} onChange={(e) => setLongCarry(e.target.checked)} />
              <span className="text-sm">Long carry / no lift</span>
            </label>
            <label className="flex items-center gap-2 px-3 py-3 border rounded-lg">
              <input type="checkbox" className="h-5 w-5" checked={parkingIssues} onChange={(e) => setParkingIssues(e.target.checked)} />
              <span className="text-sm">Parking restrictions</span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit" disabled={!pricingCalc || routePending}
            className="w-full bg-[#1B5E20] hover:bg-[#155d28] text-white py-3 sm:py-3.5 rounded-xl text-base sm:text-lg font-semibold shadow-md transition"
          >
            {totalItems && !pricingCalc ? "Waiting for estimate" : "Submit Quote Request"}
          </button>
        </form>

        {removedItems&&<p role="status" className="mb-4 text-amber-900">Some saved items are no longer available. Review your selection.</p>}
        {/* Controls */}
        <div className="mb-4 sm:mb-6 flex flex-wrap items-center gap-2">
          {!searchLower && (
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 w-full sm:w-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`whitespace-nowrap rounded-2xl border px-3 py-2 text-sm ${
                    cat === activeCategory ? "bg-[#1B5E20] text-white" : "hover:bg-[#f0f8f2]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2 w-full">
            <input
              placeholder="Search all items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 w-full sm:flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E20] text-sm"
            />
            <button
              onClick={shareLink}
              className="flex-1 sm:flex-none rounded-2xl bg-[#1B5E20] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#155d28]"
            >
              Share inventory
            </button>
            <button
              onClick={clearAll}
              className="flex-1 sm:flex-none rounded-2xl border px-4 py-2.5 text-sm hover:bg-[#f0f8f2]"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* LEFT: Items */}
          <section className="lg:col-span-2">
            <div className="space-y-4 sm:space-y-6">
              {itemsByCategory.map(({ category, items, isSearch }) => (
                <div key={category} className={!isSearch && category !== activeCategory ? "hidden" : "block"}>
                  {!isSearch && <h2 className="mb-3 text-lg font-semibold">{category}</h2>}
                  {isSearch && <h2 className="mb-3 text-lg font-semibold">Search results</h2>}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {items.map((item) => {
                      const qty = quantities[item.id] || 0;
                      return (
                        <div key={item.id} className="rounded-2xl border p-4 shadow-sm transition hover:shadow-md">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="font-medium">{item.name}</div>
                              <div className="text-xs text-gray-500">
                                {Number(item.volumeM3.toFixed(6))} m³ each
                                {item.surchargeEUR ? ` · +${eur(item.surchargeEUR)} handling` : ""}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                aria-label={`Decrease ${item.name}`}
                                onClick={() => setQty(item.id, (qty || 0) - 1)}
                                className="h-10 w-10 sm:h-8 sm:w-8 rounded-full border text-lg leading-none disabled:opacity-40"
                                disabled={qty <= 0}
                              >
                                −
                              </button>
                              <input
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={qty || ""} placeholder="0" aria-label={item.name + " quantity"}
                                onChange={(e) => setQty(item.id, Number(e.target.value || 0))}
                                className="h-10 sm:h-8 w-16 rounded-xl border px-2 text-center text-sm"
                              />
                              <button
                                aria-label={`Increase ${item.name}`}
                                onClick={() => setQty(item.id, (qty || 0) + 1)}
                                className="h-10 w-10 sm:h-8 sm:w-8 rounded-full border text-lg leading-none"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          {!!qty && (
                            <div className="mt-2 text-xs text-gray-600">
                              {qty} × {item.volumeM3} m³ = {Number((item.volumeM3 * qty).toFixed(6))} m³
                              <PackingControls item={item} qty={qty} sizes={sizes} setSizes={setSizes} setChoices={setChoices} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {items.length === 0 && (
                    <div className="rounded-2xl border p-4 text-sm text-gray-600">No items match your search.</div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* RIGHT: Summary */}
          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-28 space-y-4">
              <div className="rounded-2xl border p-5 sm:p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold">Your summary</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-gray-500">Items</div>
                  <div className="text-right font-medium">{totalItems}</div>
                  <div className="text-gray-500">Total volume</div>
                  <div className="text-right font-medium">{Number(totalVolume.toFixed(6))} m³</div>
                  <div className="text-gray-500">Handling surcharges</div>
                  <div className="text-right font-medium">{eur(totalSurcharge)}</div>
                  <div className="text-gray-500">Distance</div>
                  <div className="text-right font-medium">{distanceKm !== null ? `${Number(distanceKm.toFixed(3))} km` : "—"}</div>
                </div>
                {!totalItems ? <p className="mt-4 text-green-900">Add items or choose a preset to see your estimate.</p> : !pricingCalc ? <div role="status" className="mt-4">{priceError ? <button type="button" className="underline" onClick={retryPrice}>Estimate unavailable. Try again</button> : "Updating estimate…"}</div> : <>
                <hr className="my-3" />
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Base fee</div>
                  <div className="text-right">{eur(pricing.baseFeeEUR)}</div>
                  <div>Volume @ {eur(pricing.ratePerM3EUR)}/m³{totalVolume > pricing.bulkThresholdM3 && <small className="block">{eur(pricing.bulkRateEUR)}/m³ above {pricing.bulkThresholdM3} m³</small>}</div>
                  <div className="text-right">{eur(pricingCalc.volumeCost)}</div>
                  <div>Distance @ {eur(pricing.ratePerKmEUR)}/km</div>
                  <div className="text-right">{distanceKm === null ? "Pending" : eur(pricingCalc.distanceCost)}</div>
                  <div>Access (stairs/parking)</div>
                  <div className="text-right">{eur(accessCost)}</div>
                  {pricingCalc.weekendCost > 0 && <><div>Weekend premium</div><div className="text-right">{eur(pricingCalc.weekendCost)}</div></>}
                  {pricingCalc.minimumAdjustment > 0 && <>
                    <div>Service minimum adjustment</div>
                    <div className="text-right">{eur(pricingCalc.minimumAdjustment)}</div>
                  </>}
                  <div className="font-medium">Subtotal before VAT</div>
                  <div className="text-right font-medium">{eur(pricingCalc.preMin)}</div>
                  {pricing.includeVAT && (
                    <>
                      <div>VAT @ {Number((pricing.vatRate * 100).toFixed(2))}%</div>
                      <div className="text-right">{eur(pricingCalc.vat)}</div>
                    </>
                  )}
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <div className="text-sm text-gray-500">{distanceKm === null ? "Before travel" : "Estimated range incl. VAT"}</div>
                  <div className="text-2xl font-bold text-[#1B5E20]">{priceRange(pricingCalc)}</div>
                </div>
                <PlanDetails pricing={pricing} plan={pricingCalc} date={form.date} />
                {distanceKm === null && <p className="mt-2 text-sm text-amber-800">Travel excluded. Enter a distance for a full estimate.</p>}
                </>}
              </div>

              <div className="rounded-2xl border p-5 sm:p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold">Export</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => window.print()}
                    className="rounded-2xl border px-4 py-2 text-sm hover:bg-[#f0f8f2]"
                  >
                    Print / Save PDF
                  </button>
                  <button
                    onClick={shareLink}
                    className="rounded-2xl bg-[#1B5E20] px-4 py-2 text-sm font-medium text-white hover:bg-[#155d28]"
                  >
                    Share inventory
                  </button>
                  <button
                    onClick={clearAll}
                    className="rounded-2xl border px-4 py-2 text-sm hover:bg-[#f0f8f2]"
                  >
                    Clear items
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <footer className="mt-6 sm:mt-8 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} FloRemoval — This tool is for guidance only.
        </footer>
      </div>
    </section>
  );
}

function LabeledNumberSm({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 px-3 py-3 border rounded-lg">
      <span className="text-sm">{label}</span>
      <input
        type="number"
        step={1}
        min={0}
        max={20}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value), 0, 20))}
        className="w-24 rounded-lg border px-3 py-2 text-right text-sm focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
      />
    </label>
  );
}

function Intro(){return (<> <header className="mb-4 sm:mb-6 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1B5E20]">Volume & Cost Estimator</h1>
          <p className="mt-1 text-sm sm:text-base text-[#555]">
            Choose a preset or add items below. For a closer estimate, enter packed dimensions and driving distance. Contact details are only needed to request a quote. We save estimate details for service planning, without your contact details or addresses.
          </p>
        </header> </>)}
