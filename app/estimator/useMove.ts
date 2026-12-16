"use client";

import {
  DEFAULT_PRICING,
  estimate,
  movePlan,
  priceRange,
  measuredVolume,
  type Sizes,
  packedItem,
  type Choices,
} from "./calculation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { drivingRoute } from "./drivingRoute";
import { useJsApiLoader } from "@react-google-maps/api";

import { catalogueItems, type PublicRates } from "./rates";
import { type Category } from "./catalog";
export { CATEGORIES, type Category, type Item } from "./catalog";

// ---------------- Helpers ----------------
export function eur(value: number) {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(value);
}
export function clamp(n: number, min = 0, max = 999) {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}
export const PRESETS = ["Studio", "1-bed", "2-bed", "3-bed"] as const;
export type Preset = (typeof PRESETS)[number];
const LS_KEY = "floremoval_estimator_v3";

// Google Maps loader
const libraries: Array<"places"> = ["places"];

// ---------------- Main Component ----------------
export function useMove() {
  const [rates, setRates] = useState<PublicRates>({
    version: -1,
    pricing: DEFAULT_PRICING,
    catalogue: {},
    categories: [],
  });
  const { pricing } = rates;
  const [catalogueError, setCatalogueError] = useState(false);
  const [removedItems, setRemovedItems] = useState(false);
  const categories = useMemo(
    () =>
      rates.categories.filter((c) =>
        Object.values(rates.catalogue).some((i) => i.category === c),
      ),
    [rates],
  );

  const [priceChanged, setPriceChanged] = useState(false);
  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/quote/estimate", {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Catalogue unavailable");
        setCatalogueError(false);
        const next: PublicRates = await response.json();
        setRates((old) => (next.version > old.version ? next : old));
      } catch {
        setCatalogueError(true);
      }
    }
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, []);
  const [current, setActiveCategory] = useState<Category>("");
  const activeCategory = categories.includes(current)
    ? current
    : (categories[0] ?? "");
  const [search, setSearch] = useState("");
  const [countsById, setQuantities] = useState<Record<string, number>>({});
  const quantities = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(countsById).filter(([id]) =>
          Object.hasOwn(rates.catalogue, id),
        ),
      ),
    [countsById, rates.catalogue],
  );
  useEffect(() => {
    if (Object.keys(quantities).length !== Object.keys(countsById).length) {
      setRemovedItems(true);
      setQuantities(quantities);
    }
  }, [countsById, quantities]);
  const [choices, setChoices] = useState<Choices>({});
  const [sizes, setSizes] = useState<Sizes>({});
  const [ready, setReady] = useState(false);

  // Quote form fields
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    notes: "",
  });

  // Address + Maps
  const [pickupAddress, setPickupAddress] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [pickupLL, setPickupLL] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [destinationLL, setDestinationLL] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [routeKm, setRouteKm] = useState<number | null>(null);
  const [manualKm, setManualKm] = useState("");
  const distanceKm =
    manualKm && Number(manualKm) >= 0 && Number(manualKm) <= 10000
      ? Number(manualKm)
      : routeKm;
  const [driveDurationMin, setDriveDurationMin] = useState<number>(0);

  // Access surcharges
  const [floorsOrigin, setFloorsOrigin] = useState(0);
  const [floorsDest, setFloorsDest] = useState(0);
  const [longCarry, setLongCarry] = useState(false);
  const [parkingIssues, setParkingIssues] = useState(false);

  const [pickupLift, setPickupLift] = useState("");
  const [deliveryLift, setDeliveryLift] = useState("");
  const [routeError, setRouteError] = useState("");
  const routeFailed = !!routeError;
  const [retry, setRetry] = useState(0);
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey:
      (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY as string | undefined) ??
      (process.env.NEXT_PUBLIC_Maps_API_KEY as string | undefined) ??
      "",
    libraries,
  });

  useEffect(() => {
    if (ready || rates.version < 0) return;
    try {
      const params = new URLSearchParams(location.search);
      const data = params.has("q")
        ? {
            quantities: Object.fromEntries(
              params
                .get("q")!
                .split(",")
                .map((pair) => pair.split(":")),
            ),
            choices: JSON.parse(params.get("choices") || "{}"),
            sizes: JSON.parse(params.get("sizes") || "{}"),
          }
        : JSON.parse(localStorage.getItem(LS_KEY) || "{}");
      const counts: Record<string, number> = {};
      const dimensions: Sizes = {};
      const restored: Choices = {};
      if (
        Object.entries(data.quantities ?? {}).some(
          ([id, n]) => Number(n) > 0 && !Object.hasOwn(rates.catalogue, id),
        )
      )
        setRemovedItems(true);
      for (const id of Object.keys(rates.catalogue)) {
        const qty = clamp(Number(data.quantities?.[id]));
        if (!qty) continue;
        counts[id] = qty;
        if (typeof data.choices?.[id] === "string")
          restored[id] = data.choices[id];
        const size = data.sizes?.[id];
        if (Array.isArray(size) && measuredVolume(size))
          dimensions[id] = size.map(String);
      }
      setChoices(restored);
      setQuantities(counts);
      setSizes(dimensions);
    } catch {
      /* Storage may be disabled. */
    }
    setReady(true);
  }, [ready, rates]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({ quantities, sizes, choices }),
      );
    } catch {
      /* Keep the estimator usable without storage. */
    }
  }, [ready, quantities, sizes, choices]);

  const inventory = useMemo(
    () =>
      catalogueItems(rates.catalogue).map((item) => ({
        ...item,
        ...packedItem(item, choices[item.id], sizes[item.id]),
      })),
    [sizes, choices, rates.catalogue],
  );

  // Build filtered items (search across entire catalog, regardless of category)
  const searchLower = search.trim().toLowerCase();
  const filteredAll = useMemo(() => {
    if (!searchLower) return inventory;
    return inventory.filter(
      (i) =>
        i.name.toLowerCase().includes(searchLower) ||
        i.id.toLowerCase().includes(searchLower) ||
        (i.keywords || []).some((k) => k.toLowerCase().includes(searchLower)),
    );
  }, [searchLower, inventory]);

  const itemsByCategory = useMemo(() => {
    // When searching, show ALL results in a single list, ignore category tabs
    if (searchLower)
      return [
        { category: "Others" as Category, items: filteredAll, isSearch: true },
      ];
    return categories.map((cat) => ({
      category: cat,
      items: inventory.filter((i) => i.category === cat),
      isSearch: false,
    }));
  }, [searchLower, filteredAll, inventory, categories]);

  // Totals
  const { totalVolume, totalSurcharge, totalItems } = useMemo(() => {
    let volume = 0,
      surcharge = 0,
      count = 0;
    for (const item of inventory) {
      const q = quantities[item.id] || 0;
      if (!q) continue;
      volume += item.volumeM3 * q;
      if (item.surchargeEUR) surcharge += item.surchargeEUR * q;
      count += q;
    }
    return {
      totalVolume: volume,
      totalSurcharge: surcharge,
      totalItems: count,
    };
  }, [quantities, inventory]);

  function resetRoute() {
    setManualKm("");
    setRouteError("");
    setRouteKm(null);
    setDriveDurationMin(0);
  }

  const hasRoute = !!(pickupAddress.trim() && destinationAddress.trim());
  const routePending = hasRoute && distanceKm === null && !routeFailed;
  const mapsUrl =
    "https://www.google.com/maps/dir/?" +
    new URLSearchParams({
      api: "1",
      origin: pickupAddress.trim(),
      destination: destinationAddress.trim(),
      travelmode: "driving",
    });

  useEffect(() => {
    if (!hasRoute) return;
    let active = true;
    const timeout = window.setTimeout(() => {
      active = false;
      setRouteError("The route lookup timed out.");
    }, 12000);

    const timer = window.setTimeout(
      async () => {
        if (!isLoaded && !loadError) return;
        const missing =
          "No driving route found. Check both addresses or try the Eircodes.";
        try {
          if (loadError) throw loadError;
          const route = await drivingRoute(
            pickupLL ?? pickupAddress.trim(),
            destinationLL ?? destinationAddress.trim(),
          );
          if (!active) return;
          if (!route) {
            setRouteError(missing);
            return;
          }
          setRouteKm(route.km);
          setDriveDurationMin(route.minutes);
          setRouteError("");
        } catch (error) {
          if (!active) return;
          const code = String((error as { code?: string })?.code ?? "");
          setRouteError(
            ["NOT_FOUND", "ZERO_RESULTS"].includes(code)
              ? missing
              : "Automatic driving distance is unavailable.",
          );
          if (process.env.NODE_ENV === "development")
            console.warn("Google Routes lookup failed", code || "Unavailable");
        } finally {
          window.clearTimeout(timeout);
        }
      },
      pickupLL && destinationLL ? 0 : 800,
    );
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.clearTimeout(timeout);
    };
  }, [
    hasRoute,
    isLoaded,
    loadError,
    pickupLL,
    destinationLL,
    pickupAddress,
    destinationAddress,
    retry,
  ]);

  const visit = useRef({ id: "", revision: 0 });
  // Pricing calc
  const accessCost = useMemo(() => {
    const floorsCost = (floorsOrigin + floorsDest) * pricing.stairsPerFloorEUR;
    const longCarryCost = longCarry ? pricing.longCarryEUR : 0;
    const parkingCost = parkingIssues ? pricing.parkingRestrictionEUR : 0;
    return floorsCost + longCarryCost + parkingCost;
  }, [floorsOrigin, floorsDest, longCarry, parkingIssues, pricing]);

  // No contact details or addresses are sent for a price preview.
  const pricingKey = totalItems
    ? JSON.stringify({
        pickupLift,
        deliveryLift,
        version: rates.version,
        quantities,
        choices,
        sizes,
        floorsOrigin,
        floorsDest,
        parkingIssues,
        longCarry,
        distanceKm,
        driveDurationMin: manualKm ? 0 : driveDurationMin,
        date: form.date,
      })
    : "";
  const [preview, setPreview] = useState<{
    key: string;
    plan: ReturnType<typeof estimate> | null;
  }>();
  const [attempt, setAttempt] = useState(0);
  const pricingCalc = preview?.key === pricingKey ? preview.plan : null;
  const priceError =
    !!pricingKey && preview?.key === pricingKey && !preview.plan;
  function retryPrice() {
    setPreview(undefined);
    setAttempt((n) => n + 1);
  }

  useEffect(() => {
    if (!pricingKey) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 10000);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/quote/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: pricingKey,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Price unavailable");
        const plan = await response.json();
        if (active && plan.rates) setRates(plan.rates);
        else if (active) setPreview({ key: pricingKey, plan });
      } catch {
        if (active) setPreview({ key: pricingKey, plan: null });
      } finally {
        clearTimeout(timeout);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [pricingKey, attempt]);

  // Keep instant price previews separate from delayed activity writes.
  const pendingActivity = useRef<string | null>(null);
  const flush = useCallback(() => {
    const body = pendingActivity.current;
    if (!body) return;
    pendingActivity.current = null;
    void fetch("/api/quote/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }, []);
  useEffect(() => {
    function onVisibility() {
      if (document.hidden) flush();
    }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);
  useEffect(() => {
    if (!rates.activity || !pricingCalc) return;
    pendingActivity.current = JSON.stringify({
      ...JSON.parse(pricingKey),
      visit: (visit.current.id ||= Array.from(
        crypto.getRandomValues(new Uint8Array(16)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("")),
      revision: ++visit.current.revision,
      source: window.location.pathname.startsWith("/quote")
        ? "quote"
        : "estimator",
    });
    const timer = setTimeout(flush, 10000);
    return () => clearTimeout(timer);
  }, [pricingCalc, pricingKey, flush, rates.activity]);

  // Quantity helpers
  function setQty(id: string, next: number) {
    setQuantities((prev) => ({ ...prev, [id]: clamp(next) }));
  }
  function clearAll() {
    setQuantities({});
    setSizes({});
    setChoices({});
  }

  // Share link
  function shareLink() {
    const params = new URLSearchParams();
    params.set(
      "q",
      Object.entries(quantities)
        .filter(([, v]) => v && v > 0)
        .map(([k, v]) => `${k}:${v}`)
        .join(","),
    );
    params.set("choices", JSON.stringify(choices));
    params.set("sizes", JSON.stringify(sizes));
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    navigator.clipboard
      .writeText(url)
      .then(() => alert("Inventory link copied"))
      .catch(() => window.prompt("Copy your inventory link", url));
  }

  function changeAddress(which: "pickup" | "destination", address: string, location: google.maps.LatLngLiteral | null) {
    const pickup = which === "pickup";
    resetRoute();
    (pickup ? setPickupAddress : setDestinationAddress)(address);
    (pickup ? setPickupLL : setDestinationLL)(location);
  }

  // Apply preset quantities
  function applyPreset(preset: Preset) {
    const q: Record<string, number> = {};
    const add = (id: string, n: number) => {
      if (Object.hasOwn(rates.catalogue, id)) q[id] = (q[id] || 0) + n;
    };

    if (preset === "Studio") {
      add("armchair", 1);
      add("coffee_table", 1);
      add("tv_55", 1);
      add("box_medium", 15);
      add("box_large", 5);
      add("desk_std", 1);
      add("office_chair", 1);
      add("bed_double", 1);
      add("mattress_double", 1);
    }
    if (preset === "1-bed") {
      add("sofa_3", 1);
      add("armchair", 1);
      add("coffee_table", 1);
      add("tv_55", 1);
      add("dining_table", 1);
      add("dining_chair", 4);
      add("bookcase", 1);
      add("fridge_freezer", 1);
      add("washing_machine", 1);
      add("bed_double", 1);
      add("mattress_double", 1);
      add("wardrobe_2dr", 1);
      add("box_medium", 25);
      add("box_large", 10);
    }
    if (preset === "2-bed" || preset === "3-bed") {
      add("sofa_3", 1);
      add("armchair", 2);
      add("coffee_table", 1);
      add("tv_55", 1);
      add("dining_table", 1);
      add("dining_chair", 6);
      add("bookcase", 2);
      add("fridge_freezer", 1);
      add("washing_machine", 1);
      add("dishwasher", 1);
      add("bed_double", 2);
      add("mattress_double", 2);
      add("wardrobe_2dr", 2);
      add("box_medium", 40);
      add("box_large", 16);
    }
    if (preset === "3-bed") {
      add("bed_single", 1);
      add("mattress_single", 1);
      add("wardrobe_2dr", 1);
      add("chest_drawers", 1);
      add("bedside", 1);
      add("box_medium", 15);
      add("box_large", 6);
    }

    setQuantities(q);
    setSizes({});
    setChoices({});
  }

  async function sendRequest() {
    if (!pricingCalc || routePending) throw new Error("Wait for the estimate");
    const itemsDetailed = Object.entries(quantities)
      .filter(([, q]) => (q || 0) > 0)
      .map(([id, q]) => {
        const it = inventory.find((x) => x.id === id)!;
        return {
          id,
          name: it.description,
          volumeM3: it.volumeM3,
          surchargeEUR: it.surchargeEUR || 0,
          qty: q,
        };
      });

    const payload = {
      ...form,
      version: rates.version,
      sizes,
      choices,
      floorsOrigin,
      floorsDest,
      longCarry,
      parkingIssues,
      notes: [
        form.notes,
        "Provisional plan: " + movePlan(pricingCalc),
        (distanceKm === null ? "Before travel: " : "Estimated range: ") +
          priceRange(pricingCalc),
        distanceKm !== null &&
          "Billable distance including returns: " +
            pricingCalc.billableKm +
            " km",
        pricingCalc.weekendCost > 0 &&
          "Weekend premium before VAT: " + eur(pricingCalc.weekendCost),
        "Stair floors at pickup / delivery: " +
          floorsOrigin +
          " / " +
          floorsDest,
        pickupLift && "Pickup: " + pickupLift,
        deliveryLift && "Delivery: " + deliveryLift,
        longCarry && (pickupLift ? "Long carry" : "Long carry or no lift"),
        parkingIssues && "Parking restrictions",
      ]
        .filter(Boolean)
        .join("\n"),
      pickup: pickupAddress,
      destination: destinationAddress,
      distanceKm,
      driveDurationMin: manualKm ? 0 : driveDurationMin,
      manualDistance: !!manualKm,
      quantities,
      itemsDetailed,
      totals:
        distanceKm === null
          ? undefined
          : {
              items: totalItems,
              volumeM3: totalVolume,
              handlingSurchargesEUR: totalSurcharge,
              distanceCostEUR: pricingCalc.distanceCost,
              accessCostEUR: accessCost,
              weekendEUR: pricingCalc.weekendCost,
              rangeLowEUR: pricingCalc.low,
              rangeHighEUR: pricingCalc.high,
              subtotalEUR: pricingCalc.preMin,
              vatEUR: pricing.includeVAT ? pricingCalc.vat : 0,
              totalEUR: pricingCalc.grand,
            },
      pricing,
    };

    const res = await fetch("/api/quote/request-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.status === 409) {
      setRates(await res.json());
      setPriceChanged(true);
      throw new Error(
        "Rates changed. Review the updated estimate and submit again.",
      );
    }
    setPriceChanged(false);
    if (!res.ok) throw new Error("Quote request failed");
  }

  return {
    activeCategory,
    categories,
    catalogueError,
    removedItems,
    setActiveCategory,
    search,
    setSearch,
    quantities,
    sizes,
    setSizes,
    setChoices,
    form,
    setForm,
    pickupAddress,
    destinationAddress,
    manualKm,
    setManualKm,
    pickupLift,
    setPickupLift,
    deliveryLift,
    setDeliveryLift,
    routePending,
    routeFailed,
    routeError,
    mapsUrl,
    retryRoute: () => {
      resetRoute();
      setRetry((n) => n + 1);
    },
    routeKm,
    distanceKm,
    floorsOrigin,
    setFloorsOrigin,
    floorsDest,
    setFloorsDest,
    longCarry,
    setLongCarry,
    parkingIssues,
    setParkingIssues,
    isLoaded,
    searchLower,
    itemsByCategory,
    totalVolume,
    totalSurcharge,
    totalItems,
    resetRoute,
    accessCost,
    pricingCalc,
    pricing,
    priceChanged,
    priceError,
    retryPrice,
    setQty,
    clearAll,
    shareLink,
    changeAddress,
    applyPreset,
    sendRequest,
    inventory,
    filteredAll,
    ready,
  };
}
