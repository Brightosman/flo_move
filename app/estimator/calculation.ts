export const DEFAULT_PRICING = {
  baseFeeEUR: 60,
  ratePerM3EUR: 25,
  ratePerKmEUR: 1.2, // distance-based pricing
  minChargeEUR: 90,
  standardMinimumEUR: 135,
  smallMoveM3: 3,
  bulkThresholdM3: 15,
  bulkRateEUR: 22,
  // Approx. 6 × 2.2 × 2.4 m with 15% left for packing gaps. Confirm interior and payload.
  vanCapacityM3: 27,
  includedReturnKm: 50,
  weekendRate: 0.1,
  rangeMargin: 0.08,
  includeVAT: true,
  vatRate: 0.23,
  // Access surcharges
  stairsPerFloorEUR: 15, // per floor, origin + destination
  longCarryEUR: 25, // long carry / elevator unavailable
  parkingRestrictionEUR: 20,
};

export type Sizes = Record<string, string[]>;

export function measuredVolume(size?: string[]) {
  if (!size || size.length !== 3) return null;
  const cm = size.map(Number);
  if (!cm.every((n) => Number.isFinite(n) && n >= 0.1 && n <= 2000))
    return null;
  return (cm[0] * cm[1] * cm[2]) / 1_000_000;
}

export function estimate(
  volume: number,
  handling: number,
  access: number,
  km: number | null,
  date = "",
  itemIds: string[] = [],
  p = DEFAULT_PRICING,
  requireTwoMovers = false,
) {
  const cents = (n: number) => Math.round(n * 100 + 1e-7);
  const m3 = Number(volume.toFixed(9));
  const small = m3 <= p.smallMoveM3;
  const bulk = Math.max(0, m3 - p.bulkThresholdM3);
  const category = small
    ? "Small delivery"
    : bulk
      ? "House removal"
      : "Apartment move";
  const minimum = small ? p.minChargeEUR : p.standardMinimumEUR;
  const loads = Math.ceil(m3 / p.vanCapacityM3);
  const heavy =
    requireTwoMovers ||
    handling > 0 ||
    itemIds.some((id) =>
      /^(sofa_|wardrobe_|bed_|mattress_|bookcase|recliner|dining_table|tv_65_plus|tool_chest|garden_set|shelves_garage)/.test(
        id,
      ),
    );
  const movers = !loads
    ? 0
    : itemIds.includes("piano_upright") || bulk
      ? 3
      : heavy || !small
        ? 2
        : 1;
  const volumeCharge = cents(
    Math.min(m3, p.bulkThresholdM3) * p.ratePerM3EUR + bulk * p.bulkRateEUR,
  );

  // One van shuttles between addresses. Each additional load requires
  // a full return to pickup. Only the final return gets a local allowance.
  const oneWay = km ?? 0;
  const shuttleKm = Math.max(0, loads - 1) * oneWay * 2;
  const returnKm = Math.max(0, oneWay - p.includedReturnKm);
  const billableKm = loads
    ? Number((oneWay + shuttleKm + returnKm).toFixed(3))
    : 0;
  const travel = cents(billableKm * p.ratePerKmEUR);
  const weekend = [0, 6].includes(new Date(date + "T12:00:00Z").getUTCDay());
  const service = cents(p.baseFeeEUR + handling + access) + volumeCharge;
  const base = service + travel;
  const adjustment = loads ? Math.max(0, cents(minimum) - base) : 0;
  const premium =
    loads && weekend ? Math.round(service * p.weekendRate + 1e-7) : 0;
  const subtotal = loads ? base + adjustment + premium : 0;
  const tax = p.includeVAT ? Math.round(subtotal * p.vatRate + 1e-7) : 0;
  const grand = (subtotal + tax) / 100;
  const floor = minimum * (p.includeVAT ? 1 + p.vatRate : 1);
  const low = loads
    ? Math.max(
        cents(floor) / 100,
        Math.round((grand * (1 - p.rangeMargin)) / 5) * 5,
      )
    : 0;
  const high = loads ? Math.ceil((grand * (1 + p.rangeMargin)) / 5) * 5 : 0;
  return {
    category,
    movers,
    loads,
    minimum,
    billableKm,
    shuttleKm,
    returnKm,
    low,
    high,
    weekendCost: premium / 100,
    volumeCost: volumeCharge / 100,
    distanceCost: travel / 100,
    minimumAdjustment: adjustment / 100,
    preMin: subtotal / 100,
    vat: tax / 100,
    grand,
  };
}

export function priceRange(plan: ReturnType<typeof estimate>) {
  const euros = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const amount = (n: number) =>
    Number.isInteger(n)
      ? euros.format(n)
      : new Intl.NumberFormat("en-IE", {
          style: "currency",
          currency: "EUR",
        }).format(n);
  return amount(plan.low) + " – " + amount(plan.high);
}

export function movePlan(plan: ReturnType<typeof estimate>) {
  return [
    plan.category,
    plan.movers + (plan.movers === 1 ? " mover" : " movers"),
    "1 × 20 ft van",
    plan.loads + (plan.loads === 1 ? " load" : " loads"),
  ].join(" · ");
}

// Planning allowances in cubic metres per packed item. The catalogue holds
// the default volume so presets and unselected rows use the same value.
export type Choices = Record<string, string>;
const sizeBands: Record<string, [number, number]> = {
  sofa_corner: [1.8, 3.5],
  recliner: [0.6, 1],
  frame_large: [0.05, 0.18],
  fridge_under: [0.3, 0.55],
  pc_tower: [0.05, 0.16],
  monitor: [0.04, 0.14],
  tool_chest: [0.15, 0.6],
  garden_set: [0.65, 2],
  rug: [0.08, 0.3],
  planter: [0.06, 0.3],
  artwork: [0.025, 0.12],
  treadmill: [0.5, 1.2],
};

const dismantled: Record<string, number> = {
  wardrobe_2dr: 0.45,
  wardrobe_3dr: 0.65,
  shelves_garage: 0.3,
  bed_single: 0.25,
  bed_double: 0.35,
  bed_king: 0.45,
  bed_super_king: 0.55,
};

export function packingOptions(
  id: string,
  base: number,
): Record<string, number> {
  const limits = sizeBands[id];
  if (limits) return { Small: limits[0], Medium: base, Large: limits[1] };
  if (dismantled[id]) return { Assembled: base, Dismantled: dismantled[id] };
  if (id.startsWith("mattress_"))
    return { Thin: base * 0.75, Standard: base, Thick: base * 1.25 };
  if (id === "tv_65_plus")
    return { "65–74″": base, "75–84″": 0.52, "85″+": 0.75 };
  return {};
}

export function packedItem(
  item: {
    id: string;
    name: string;
    volumeM3: number;
    configuredOptions?: Record<string, number>;
  },
  choice?: string,
  size?: string[],
) {
  const options =
    item.configuredOptions ?? packingOptions(item.id, item.volumeM3);
  const option =
    choice && Object.hasOwn(options, choice)
      ? choice
      : options.Medium !== undefined
        ? "Medium"
        : options.Standard !== undefined
          ? "Standard"
          : Object.keys(options)[0];
  const measured = measuredVolume(size);
  const volumeM3 = measured ?? (option ? options[option] : item.volumeM3);
  const description = [item.name, option, measured && size?.join(" × ") + " cm"]
    .filter(Boolean)
    .join(" · ");
  return {
    options,
    option,
    description,
    volumeM3: Number(volumeM3.toFixed(9)),
  };
}
