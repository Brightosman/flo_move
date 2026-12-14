import type { Rules } from "./rules";

type Field = [label: string, min?: number, max?: number, scale?: number];
export const rateFields: Partial<Record<keyof Rules["pricing"], Field>> = {
  baseFeeEUR: ["Base fee (€)"],
  minChargeEUR: ["Small job minimum (€)", 0.01],
  standardMinimumEUR: ["Standard minimum (€)", 0.01],
  ratePerM3EUR: ["Volume (€ per m³)"],
  bulkRateEUR: ["Volume above bulk threshold (€ per m³)"],
  ratePerKmEUR: ["Travel (€ per km)"],
  includedReturnKm: [
    "Return allowance & long-distance threshold (km)",
    0,
    10000,
  ],
  stairsPerFloorEUR: ["Stairs (€ per floor)"],
  longCarryEUR: ["Long carry (€)"],
  parkingRestrictionEUR: ["Parking restrictions (€)"],
  weekendRate: ["Weekend premium (%)", 0, 100, 100],
  rangeMargin: ["Estimate range either side (%)", 0, 50, 100],
  vatRate: ["VAT (%)", 0, 100, 100],
  vanCapacityM3: ["Usable van capacity (m³)", 1, 200],
  smallMoveM3: ["Small move limit (m³)", 0.01, 7.99],
  bulkThresholdM3: ["Bulk threshold (m³)", 8.01, 500],
};
export const costFields: Record<keyof Rules["costs"], Field> = {
  hourlyPerMover: ["Labour (€ per mover per hour)", 0.01],
  dieselPerLitre: ["Diesel (€ per litre)"],
  litresPer100Km: ["Fuel consumption (litres per 100 km)"],
  maintenancePerKm: ["Vehicle maintenance (€ per km)"],
  fixedOverheadPerJob: ["Fixed overhead (€ per move)"],
  handlingPersonHoursPerM3: ["Handling (person-hours per m³)", 0.01],
  averageKmPerHour: ["Assumed speed without map time (km/h)", 1, 150],
  weekendLabourPercent: ["Weekend labour uplift (%)", 0, 200],
};
export function marginFields({
  smallMoveM3,
  bulkThresholdM3,
  includedReturnKm,
}: Rules["pricing"]): Record<keyof Rules["margins"], Field> {
  return {
    single: [`One item up to ${smallMoveM3} m³`, 0, 95],
    small: [`Multiple items up to ${smallMoveM3} m³`, 0, 95],
    studio: [`Above ${smallMoveM3} through 8 m³`, 0, 95],
    apartment: [`Above 8 through ${bulkThresholdM3} m³`, 0, 95],
    house: [`Above ${bulkThresholdM3} m³`, 0, 95],
    longDistance: [`Minimum above ${includedReturnKm} km`, 0, 95],
  };
}
export function fieldsFor(tab: string, rules: Rules) {
  const fields: {
    name: string;
    label: string;
    value: number;
    min: number;
    max: number;
    scale: number;
  }[] = [];
  function group(
    prefix: string,
    values: object,
    labels: Record<string, Field>,
  ) {
    for (const [
      key,
      [label, min = 0, max = 100000, scale = 1],
    ] of Object.entries(labels)) {
      const value = (values as Record<string, number>)[key];
      fields.push({
        name: prefix + "." + key,
        label,
        value: Number((value * scale).toFixed(4)),
        min,
        max,
        scale,
      });
    }
  }
  if (tab === "pricing") group("pricing", rules.pricing, rateFields);
  if (tab === "margins")
    group("margins", rules.margins, marginFields(rules.pricing));
  if (tab === "costs") group("costs", rules.costs, costFields);
  return fields;
}
