"use client";
import { useEffect, useRef, useState } from "react";

type Prediction = google.maps.places.PlacePrediction;
type Props = {
  id: string;
  className: string;
  placeholder: string;
  value: string;
  ready: boolean;
  onAddress: (
    address: string,
    location: google.maps.LatLngLiteral | null,
  ) => void;
};

export default function AddressInput({
  value,
  ready,
  onAddress,
  ...input
}: Props) {
  const [search, setSearch] = useState(false);
  const [items, setItems] = useState<Prediction[]>([]);
  const [active, setActive] = useState(-1);
  const token = useRef<google.maps.places.AutocompleteSessionToken | null>(
    null,
  );
  const version = useRef(0);
  const list = input.id + "-suggestions";
  const open = search && items.length > 0;
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  useEffect(() => {
    const query = value.trim();
    if (!search || !ready || query.length < 3) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const places = google.maps.places;
        token.current ??= new places.AutocompleteSessionToken();
        const { suggestions } =
          await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: query,
            sessionToken: token.current,
            includedRegionCodes: ["ie"],
            language: "en",
          });
        if (!cancelled)
          setItems(
            suggestions.flatMap((s) =>
              s.placePrediction ? [s.placePrediction] : [],
            ),
          );
      } catch {
        if (!cancelled) setItems([]);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, ready, search]);

  function close() {
    setSearch(false);
    setItems([]);
    setActive(-1);
  }
  async function choose(item: Prediction) {
    close();
    token.current = null;
    const current = ++version.current;
    const address = item.text.toString();
    onAddress(address, null);
    try {
      const place = item.toPlace();
      await place.fetchFields({ fields: ["location"] });
      if (current === version.current && place.location)
        onAddress(address, place.location.toJSON());
    } catch {
      // The route lookup can still use the full prediction text.
    }
  }
  return (
    <div className="relative min-w-0">
      <input
        {...input}
        value={value}
        required
        pattern=".*\S.*"
        autoComplete="off"
        role="combobox"
        aria-label={input.id === "pickup" ? "Moving from" : "Moving to"}
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={open ? list : undefined}
        aria-activedescendant={open && active >= 0 ? list + active : undefined}
        onBlur={close}
        onChange={(e) => {
          version.current++;
          setItems([]);
          setActive(-1);
          setSearch(true);
          if (!e.target.value.trim()) token.current = null;
          onAddress(e.target.value, null);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") {
            close();
            return;
          }
          if (!open) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const index =
              e.key === "ArrowDown"
                ? (active + 1) % items.length
                : active <= 0
                  ? items.length - 1
                  : active - 1;
            setActive(index);
            document
              .getElementById(list + index)
              ?.scrollIntoView({ block: "nearest" });
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            void choose(items[active]);
          }
        }}
      />
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white text-left text-sm font-normal text-gray-900 shadow-lg">
          <ul
            id={list}
            role="listbox"
            aria-label="Address suggestions"
            className="max-h-60 overflow-y-auto"
          >
            {items.map((item, i) => (
              <li
                key={item.placeId}
                role="option"
                aria-selected={i === active}
                id={list + i}
                className="cursor-pointer border-b border-gray-100 px-4 py-3 hover:bg-green-50 aria-selected:bg-green-100"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void choose(item)}
              >
                {item.text.toString()}
              </li>
            ))}
          </ul>
          <div
            className="px-4 py-2 text-right text-xs text-gray-600"
            translate="no"
          >
            Google Maps
          </div>
        </div>
      )}
    </div>
  );
}
