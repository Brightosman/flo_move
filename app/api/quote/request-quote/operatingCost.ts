// Internal planning assumptions only. Replace with payroll and fleet records.
// Fuel benchmark: AA Ireland November 2026 diesel pump price, rounded.
export const DEFAULT_COSTS = {
  hourlyPerMover: 22,
  dieselPerLitre: 2.13,
  litresPer100Km: 18,
  maintenancePerKm: 0.2,
  fixedOverheadPerJob: 20,
  handlingPersonHoursPerM3: 0.55,
  averageKmPerHour: 55,
  weekendLabourPercent: 10,
};

export function operatingCost(
  plan: { movers: number; loads: number; weekendCost: number },
  volume: number,
  km: number,
  minutes: number,
  costs = DEFAULT_COSTS,
) {
  const legs = plan.loads * 2;
  const drivingHours =
    legs * (minutes > 0 ? minutes / 60 : km / costs.averageKmPerHour);
  const handlingHours = Math.max(
    1,
    (volume * costs.handlingPersonHoursPerM3) / Math.max(1, plan.movers),
  );
  const hours = drivingHours + handlingHours;
  const labour =
    hours *
    plan.movers *
    costs.hourlyPerMover *
    (plan.weekendCost > 0 ? 1 + costs.weekendLabourPercent / 100 : 1);
  const vehicle =
    costs.fixedOverheadPerJob +
    legs *
      km *
      ((costs.dieselPerLitre * costs.litresPer100Km) / 100 +
        costs.maintenancePerKm);
  return { hours, labour, vehicle, total: labour + vehicle };
}
