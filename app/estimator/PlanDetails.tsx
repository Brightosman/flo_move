import { DEFAULT_PRICING, movePlan, type estimate } from "./calculation";

export default function PlanDetails({
  plan,
  pricing,
  date,
}: {
  pricing: typeof DEFAULT_PRICING;
  plan: ReturnType<typeof estimate>;
  date: string;
}) {
  return (
    <div className="mt-3 space-y-2 text-sm leading-5">
      <p className="font-bold">{movePlan(plan)}</p>
      {plan.loads > 1 && (
        <p>
          Allowing for {plan.loads} loads at {pricing.vanCapacityM3} m³ per van
          load. We’ll confirm vehicle availability and capacity.
        </p>
      )}
      {(plan.shuttleKm > 0 || plan.returnKm > 0) && (
        <p>
          {plan.billableKm} km billed in total.
          {plan.shuttleKm > 0 &&
            " Extra loads add " +
              Number(plan.shuttleKm.toFixed(3)) +
              " km of round trips."}
          {plan.returnKm > 0 &&
            " The final return adds " +
              Number(plan.returnKm.toFixed(3)) +
              " km after the first " +
              pricing.includedReturnKm +
              " km."}
        </p>
      )}
      {plan.weekendCost > 0 && (
        <p>
          Includes a {pricing.weekendRate * 100}% weekend premium on service
          charges, excluding travel.
        </p>
      )}
      {!date && pricing.weekendRate > 0 && (
        <p>
          Weekday estimate. Weekend service charges are{" "}
          {pricing.weekendRate * 100}% higher.
        </p>
      )}
      <p>
        Capacity assumes {pricing.vanCapacityM3} m³ per load. We’ll confirm
        weight, access, crew and final price.
      </p>
    </div>
  );
}
