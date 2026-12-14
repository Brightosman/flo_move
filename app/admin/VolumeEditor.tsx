"use client";
import { useState } from "react";
import { catalogueItems } from "../estimator/rates";
import type { PublicRates } from "../estimator/rates";

export default function VolumeEditor({
  catalogue,
  categories,
}: {
  categories: string[];
  catalogue: PublicRates["catalogue"];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const items = catalogueItems(catalogue);
  const matches = items.filter(
    (item) =>
      (!category || item.category === category) &&
      item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Find an item"
          placeholder="Find an item"
          className="min-w-0 flex-1 rounded-xl border p-3"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Room"
          className="max-w-full rounded-xl border bg-white p-3"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All rooms</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="text-sm">
          {matches.length} of {items.length} items
        </span>
      </div>
      {!matches.length && <p>No matching items.</p>}
      {items.map((item) => {
        const entry = catalogue[item.id];
        return (
          <fieldset
            key={item.id}
            className={
              matches.includes(item)
                ? "grid min-w-0 gap-3 border-t py-4 sm:grid-cols-[1fr_2fr]"
                : "hidden"
            }
          >
            <div>
              <h3 className="font-bold">{item.name}</h3>
              <span className="text-xs text-stone-600">{item.category}</span>
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
              {Object.entries({
                ...entry.volumes,
                handling: entry.handling,
              }).map(([label, n]) => {
                const handling = label === "handling";
                const text = handling ? "Handling (€)" : label + " (m³)";
                return (
                  <label className="text-xs font-bold" key={label}>
                    {text}
                    <input
                      type="number"
                      aria-label={item.name + " " + text}
                      name={item.id + "." + label}
                      defaultValue={Number(n.toFixed(4))}
                      required
                      min={handling ? 0 : 0.0001}
                      max={handling ? 100000 : 200}
                      step={handling ? 0.01 : 0.0001}
                      className="mt-1 w-full rounded-lg border p-2 text-base font-normal"
                      onInvalid={() => {
                        setCategory("");
                        setQuery("");
                      }}
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </>
  );
}
