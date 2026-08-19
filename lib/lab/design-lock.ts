/** Frozen article. Probe retests this. It does not rewrite it. */

import { QEJC_SKU } from "./qejc";
import { K_ACCEPTANCE, K_METRIC } from "./first-article";
import { QEJC_PROTOCOL } from "./repeat";

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `WR-${(h >>> 0).toString(16).padStart(8, "0")}`;
}

const FROZEN = {
  sku: QEJC_SKU,
  topology: "one rectangular cut · one valve · two seats",
  limp: "one side only → HOLD both",
  kName: K_METRIC.symbol,
  kValue: K_METRIC.value,
  clicks: K_ACCEPTANCE.clicksPerCoupon,
  discard: K_ACCEPTANCE.discardFirst,
  coupons: K_ACCEPTANCE.couponsToWriteK,
  cases: QEJC_PROTOCOL.map((c) => `${c.id}:${c.expect}`).join(","),
} as const;

export const DESIGN_LOCK = {
  id: hash(JSON.stringify(FROZEN)),
  sku: QEJC_SKU,
  frozen: FROZEN,
  law: "Same product. Same math. Probe does not change the article. K stays empty until two coupons overlap.",
} as const;
