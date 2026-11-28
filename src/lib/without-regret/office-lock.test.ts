import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inventedQuantities, physicalClaims } from "./office-lock.ts";

// Lines quoted from the QEJC-01 canon rewrite (Everett, 2026-11-28).
const CANON = [
  "30 clicks per coupon; discard the first 3.",
  "Coupon result = median of the remaining 27 clicks.",
  "braided platinum-cure silicone (Shore A20–A30) McKibben muscle bundles",
  "Big Boy B, ~400 lb solid assistive chassis",
].join("\n");

describe("Without Regret lock law on the desk", () => {
  it("passes a brief whose only quantities are already in the canon", () => {
    const brief = "Run 30 clicks per coupon, keep the remaining 27 clicks. Chassis is 400 lb.";
    assert.deepEqual(inventedQuantities(brief, CANON), []);
  });

  it("holds every invented quantity from the run Forge filed on 2026-11-28", () => {
    const brief =
      "6061-T651 plate, 25.4 mm thick. M4 × 20 mm SHCS, torque 2.5 N·m. LiNbO3 wafer 10 × 10 × 0.5 mm. Parylene 15 µm.";
    assert.deepEqual(inventedQuantities(brief, CANON), [
      "25.4 mm",
      "20 mm",
      "2.5 N·m",
      "10 × 10 × 0.5 mm",
      "15 µm",
    ]);
  });

  it("holds invented test-method numbers from Vesper and Warden", () => {
    const brief = "Apply 500 VDC; leakage < 1 µA. Soak 72 hours at 35°C. Hold for 30 minutes, 10,000 cycles.";
    assert.deepEqual(inventedQuantities(brief, CANON), [
      "500 VDC",
      "1 µA",
      "72 hours",
      "35°C",
      "30 minutes",
      "10,000 cycles",
    ]);
  });

  it("does not treat counts, steps or clock times without a unit as quantities", () => {
    const brief = "Spine step F. Gate 6. Clock: 2026-11-28 08:55 ET. Two coupons.";
    assert.deepEqual(inventedQuantities(brief, CANON), []);
  });
});

it("a talk-only brief that claims a coupon was made is held", () => {
  const brief = "Step C filed. Forge owns the cut. Coupons made: 0 → 1 (this step). K still empty.";
  assert.deepEqual(physicalClaims(brief), ["Coupons made: 0 → 1"]);
});

it("a plan written as a plan is not held", () => {
  const brief = "Forge will cut the pocket when Drawing 001 is read. Coupons made: 0. Canon will witness the first click.";
  assert.deepEqual(physicalClaims(brief), []);
});

it("a claim inside a condition is not held", () => {
  const brief = "K stays empty until the first coupon is cut. Forge holds the stock before first metal cut.";
  assert.deepEqual(physicalClaims(brief), []);
});

it("a status label is not a claim", () => {
  const brief = "- **First coupon cut:** Not started. Empirical coupons = 0.\n**First metal cut:** Not started.";
  assert.deepEqual(physicalClaims(brief), []);
});

it("saying the first coupon was cut is held", () => {
  assert.deepEqual(physicalClaims("The first coupon was cut this morning."), ["first coupon was cut"]);
});
