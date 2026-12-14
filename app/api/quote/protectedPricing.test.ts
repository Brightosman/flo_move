import { test } from "node:test";
import { strict as assert } from "node:assert";
import { calculateQuote, targetMargin } from "./protectedPricing";

test("local margin bands and long distance minimum", () => {
  assert.equal(targetMargin(1, 3, 50), 10);
  assert.equal(targetMargin(2, 3, 10), 15);
  assert.equal(targetMargin(2, 3.01, 10), 20);
  assert.equal(targetMargin(2, 8, 10), 20);
  assert.equal(targetMargin(2, 8.01, 10), 25);
  assert.equal(targetMargin(2, 15, 10), 25);
  assert.equal(targetMargin(2, 15.01, 10), 30);
  assert.equal(targetMargin(1, 1, 50.1), 25);
  assert.equal(targetMargin(20, 22, 250), 30);
});

test("washing machine on a 20 minute route covers both movers and return", () => {
  const q = calculateQuote({
    quantities: { washing_machine: 1 },
    distanceKm: 10,
    driveDurationMin: 20,
  });
  assert(q.originalMargin < 0);
  assert.equal(q.plan.movers, 2);
  assert.equal(q.plan.preMin, 116.67);
  assert.equal(q.plan.grand, 143.5);
  assert.equal(q.plan.low, 143.5);
  assert.equal(q.plan.minimumAdjustment, 22.17);
  assert(q.margin >= 10);
});

test("existing profitable prices are retained", () => {
  const q = calculateQuote({
    quantities: { box_large: 100 },
    distanceKm: 10,
    driveDurationMin: 20,
  });
  assert.equal(q.plan.preMin, 322);
  assert.equal(q.plan.minimumAdjustment, 0);
});

test("the entire range covers the pre-VAT target including weekend and repeat trips", () => {
  for (const qty of [1, 2, 30, 31, 80, 81, 150, 151, 270, 271]) {
    for (const distanceKm of [null, 0, 10, 50, 51, 250]) {
      for (const date of ["2026-12-12", "2026-12-14"]) {
        const q = calculateQuote({
          quantities: { box_large: qty },
          distanceKm,
          date,
        });
        const p = q.plan;
        assert(p.low <= p.grand && p.grand <= p.high);
        assert(q.margin + 1e-8 >= q.target);
        assert(
          Math.round((p.low * 100) / 1.23) / 100 + 1e-8 >=
            q.cost.total / (1 - q.target / 100),
        );
      }
    }
  }
});

test("reject invalid inputs", () => {
  for (const qty of [-1, 0, 0.2, 1000])
    assert.throws(() =>
      calculateQuote({ quantities: { box_large: qty }, distanceKm: 10 }),
    );
  assert.throws(() =>
    calculateQuote({ quantities: { box_large: 1 }, distanceKm: -1 }),
  );
});
