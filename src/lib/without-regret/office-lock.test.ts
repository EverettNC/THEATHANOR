import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inventedQuantities } from "./office-lock.ts";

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
