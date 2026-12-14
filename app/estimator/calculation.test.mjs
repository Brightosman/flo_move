import test from "node:test";
import assert from "node:assert/strict";
import { estimate, measuredVolume } from "./calculation.ts";

test("empty inventory has no minimum charge", () => {
  assert.equal(estimate(0, 0, 0, 20).grand, 0);
});

test("centimetres convert to cubic metres before multiplying quantities", () => {
  const box = measuredVolume(["60", "40", "40"]);
  assert.equal(box, 0.096);
  assert.equal(estimate(box * 50, 0, 0, 0).volumeCost, 120);
});

test("incomplete or invalid dimensions fall back to catalogue sizes", () => {
  for (const width of ["", "-1", "0", "abc", "2001"]) {
    assert.equal(measuredVolume(["60", width, "40"]), null);
  }
});

test("minimum applies once before VAT", () => {
  const small = estimate(0.5, 0, 0, 5);
  assert.equal(small.minimumAdjustment, 11.5);
  assert.equal(small.grand, 110.7);
});

test("handling and access are charged once, travel is one-way", () => {
  const move = estimate(10, 20, 35, 25);
  assert.equal(move.preMin, 395);
  assert.equal(move.vat, 90.85);
  assert.equal(move.grand, 485.85);
});

test("rounds travel and tax at cent precision", () => {
  const move = estimate(5, 0, 0, 12.345);
  assert.equal(move.distanceCost, 14.81);
  assert.equal(move.grand, 245.77);
});

test("pending distance excludes travel from provisional price", () => {
  assert.equal(estimate(5, 0, 0, null).grand, 227.55);
});

test("standard sizes, packed dimensions and assembly use the correct precedence", async () => {
  const { packedItem } = await import("./calculation.ts");
  const sofa = { id: "sofa_corner", name: "Corner sofa", volumeM3: 2.5 };
  assert.equal(packedItem(sofa).option, "Medium");
  assert.equal(packedItem(sofa, "Large").volumeM3, 3.5);
  assert.equal(packedItem(sofa, "Small", ["200", "100", ""]).volumeM3, 1.8);
  assert.equal(packedItem(sofa, "Large", ["200", "100", "110"]).volumeM3, 2.2);
  assert.equal(packedItem(sofa, "unknown").volumeM3, 2.5);
  const wardrobe = { id: "wardrobe_2dr", name: "Wardrobe", volumeM3: 1.5 };
  assert.equal(packedItem(wardrobe).option, "Assembled");
  assert.equal(packedItem(wardrobe, "Dismantled").volumeM3, 0.45);
});

test("categories, volume discounts and capacity change at the intended boundaries", () => {
  const local = (v) => estimate(v, 0, 0, 10);
  assert.equal(local(3).category, "Small delivery");
  assert.equal(local(3.01).category, "Apartment move");
  assert.equal(local(15).volumeCost, 375);
  assert.equal(local(16).volumeCost, 397);
  assert.equal(local(16).category, "House removal");
  assert.equal(local(27).loads, 1);
  assert.equal(local(27.01).loads, 2);
  assert.equal(local(27.01).billableKm, 30);
  assert.equal(local(54.1).billableKm, 50);
});

test("crew reflects heavy items and volume", () => {
  assert.equal(estimate(1, 0, 0, 0).movers, 1);
  assert.equal(estimate(1, 0, 0, 0, "", ["sofa_3"]).movers, 2);
  assert.equal(estimate(1, 80, 0, 0, "", ["piano_upright"]).movers, 3);
  assert.equal(estimate(16, 0, 0, 0).movers, 3);
});

test("return allowance applies once and weekend premium excludes travel", () => {
  assert.equal(estimate(5, 0, 0, 50).billableKm, 50);
  assert.equal(estimate(5, 0, 0, 250).billableKm, 450);
  assert.equal(estimate(28, 0, 0, 250).billableKm, 950);
  for (const date of ["2026-12-12", "2026-12-13"]) {
    assert.equal(estimate(5, 0, 0, 250, date).weekendCost, 18.5);
  }
  assert.equal(estimate(5, 0, 0, 250, "2026-12-14").weekendCost, 0);
});

test("customer range brackets the estimate while respecting minimums", () => {
  for (const v of [0.01, 1, 3, 3.01, 12.55, 15, 19.7, 36]) {
    const plan = estimate(v, 0, 0, 0);
    assert(plan.low <= plan.grand && plan.grand <= plan.high);
    assert(plan.low >= plan.minimum * 1.23);
  }
});
