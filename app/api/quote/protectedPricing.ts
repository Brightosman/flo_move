import {
  DEFAULT_PRICING,
  estimate,
  packedItem,
  type Sizes,
  type Choices,
} from "../../estimator/calculation";
import { CATEGORIES } from "../../estimator/catalog";
import { catalogueItems, defaultCatalogue } from "../../estimator/rates";
import { operatingCost, DEFAULT_COSTS } from "./request-quote/operatingCost";

export type PricingInput = {
  quantities: Record<string, number>;
  choices?: Choices;
  sizes?: Sizes;
  floorsOrigin?: number;
  floorsDest?: number;
  parkingIssues?: boolean;
  longCarry?: boolean;
  distanceKm: number | null;
  driveDurationMin?: number;
  date?: string;
};

function bounded(value: number, max: number, integer = false) {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    throw new Error("Invalid move inputs");
  }
  return value;
}

export const defaultRules = {
  pricing: DEFAULT_PRICING,
  margins: {
    single: 10,
    small: 15,
    studio: 20,
    apartment: 25,
    house: 30,
    longDistance: 25,
  },
  costs: DEFAULT_COSTS,
  catalogue: defaultCatalogue(),
  categories: CATEGORIES,
};
export function targetMargin(
  count: number,
  volume: number,
  km: number | null,
  rules = defaultRules,
) {
  const { pricing, margins } = rules;
  const local =
    volume <= pricing.smallMoveM3
      ? count === 1
        ? margins.single
        : margins.small
      : volume <= 8
        ? margins.studio
        : volume <= pricing.bulkThresholdM3
          ? margins.apartment
          : margins.house;
  return (km ?? 0) > pricing.includedReturnKm
    ? Math.max(margins.longDistance, local)
    : local;
}

export function calculateQuote(input: PricingInput, rules = defaultRules) {
  const { pricing } = rules;
  const km =
    input.distanceKm === null ? null : bounded(input.distanceKm, 10000);
  const minutes = bounded(input.driveDurationMin ?? 0, 100000);
  const floors =
    bounded(input.floorsOrigin ?? 0, 20, true) +
    bounded(input.floorsDest ?? 0, 20, true);
  const access =
    floors * pricing.stairsPerFloorEUR +
    (input.longCarry ? pricing.longCarryEUR : 0) +
    (input.parkingIssues ? pricing.parkingRestrictionEUR : 0);
  const items = catalogueItems(rules.catalogue).flatMap((item) => {
    const qty = bounded(input.quantities[item.id] ?? 0, 999, true);
    if (!qty) return [];
    const size = input.sizes?.[item.id];
    const packed = packedItem(
      item,
      input.choices?.[item.id],
      Array.isArray(size) &&
        size.length === 3 &&
        size.every((v) => typeof v === "string")
        ? size
        : undefined,
    );
    return [
      {
        id: item.id,
        qty,
        name: packed.description,
        volumeM3: packed.volumeM3,
        surchargeEUR: item.surchargeEUR ?? 0,
      },
    ];
  });
  const count = items.reduce((sum, i) => sum + i.qty, 0);
  if (!count) throw new Error("Empty inventory");
  const volume = Number(
    items.reduce((sum, i) => sum + i.qty * i.volumeM3, 0).toFixed(9),
  );
  const handling = items.reduce((sum, i) => sum + i.qty * i.surchargeEUR, 0);
  const base = estimate(
    volume,
    handling,
    access,
    km,
    input.date,
    items.map((i) => i.id),
    pricing,
    items.some((i) => rules.catalogue[i.id].twoMovers),
  );
  const cost = operatingCost(
    base,
    volume,
    km ?? 0,
    km === null ? 0 : minutes,
    rules.costs,
  );
  const target = targetMargin(count, volume, km, rules);

  // Margin is a share of net sales, not a markup on operating cost.
  // Round the required net amount upward before applying VAT.
  const floor = Math.ceil((cost.total * 10000) / (100 - target) - 1e-8);
  const net = Math.max(floor, Math.round(base.preMin * 100));
  const tax = (cents: number) =>
    pricing.includeVAT ? Math.round(cents * pricing.vatRate + 1e-7) : 0;
  const grand = (net + tax(net)) / 100;
  const low = Math.max(
    (floor + tax(floor)) / 100,
    base.low,
    Math.round((grand * (1 - pricing.rangeMargin)) / 5) * 5,
  );
  const plan = {
    ...base,
    preMin: net / 100,
    vat: tax(net) / 100,
    grand,
    low,
    high: Math.ceil((grand * (1 + pricing.rangeMargin)) / 5) * 5,
    minimumAdjustment: Number(
      (base.minimumAdjustment + net / 100 - base.preMin).toFixed(2),
    ),
  };
  const margin = 100 * (1 - cost.total / plan.preMin);
  const originalMargin = 100 * (1 - cost.total / base.preMin);
  return {
    plan,
    cost,
    margin,
    originalMargin,
    target,
    items,
    totals: {
      items: count,
      volumeM3: volume,
      handlingSurchargesEUR: handling,
      distanceCostEUR: plan.distanceCost,
      accessCostEUR: access,
      weekendEUR: plan.weekendCost,
      rangeLowEUR: low,
      rangeHighEUR: plan.high,
      subtotalEUR: plan.preMin,
      vatEUR: plan.vat,
      totalEUR: grand,
    },
  };
}
