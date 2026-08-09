/**
 * Power-budget Closure check — does the design close against its own stated targets?
 * Runs all corners of the numeric ranges. Instant local rules — not empirical measurement.
 */

import { SHEATH_ENGINEERING_LOCK } from "@/lib/sheath/architecture";

export interface PowerClosureCorner {
  scavengeW: number;
  idleW: number;
  packWh: number;
  netChargeW: number;
  holdUpHoursAtIdle: number;
  holdUpFloorPass: boolean;
  holdUpStretchPass: boolean;
  netChargePass: boolean;
  burstReserveWh: number;
  holdUpAfterBurstReserveH: number;
  pass: boolean;
  note: string;
}

export interface PowerClosureResult {
  applicable: boolean;
  cornersTotal: number;
  cornersPass: number;
  summary: string;
  detail: string;
  corners: PowerClosureCorner[];
  /** True if scavenge floor does not exceed idle ceiling with required margin */
  rangeInconsistent: boolean;
}

const N = SHEATH_ENGINEERING_LOCK.powerNumbers;

function corners(): { scavengeW: number; idleW: number; packWh: number }[] {
  const scav = [N.scavengeMinW, N.scavengeMaxW];
  const idle = [N.idleMinW, N.idleMaxW];
  const pack = [N.packMinWh, N.packMaxWh];
  const out: { scavengeW: number; idleW: number; packWh: number }[] = [];
  for (const scavengeW of scav) {
    for (const idleW of idle) {
      for (const packWh of pack) {
        out.push({ scavengeW, idleW, packWh });
      }
    }
  }
  return out;
}

export function evaluatePowerClosure(): PowerClosureResult {
  const rangeInconsistent = N.scavengeMinW < N.idleMaxW * N.scavengeOverIdleFactor;
  const list: PowerClosureCorner[] = [];

  for (const c of corners()) {
    const netChargeW = c.scavengeW - c.idleW;
    const netChargePass = netChargeW > 0;
    const burstReserveWh = c.packWh * N.burstReserveFraction;
    const usableWh = Math.max(0, c.packWh - burstReserveWh);
    const holdUpHoursAtIdle = c.idleW > 0 ? c.packWh / c.idleW : Infinity;
    const holdUpAfterBurstReserveH = c.idleW > 0 ? usableWh / c.idleW : Infinity;
    const holdUpFloorPass = holdUpAfterBurstReserveH >= N.holdUpFloorH;
    const holdUpStretchPass = holdUpAfterBurstReserveH >= N.holdUpStretchH;
    const pass = netChargePass && holdUpFloorPass;
    const note = !netChargePass
      ? "DRAIN/BREAK-EVEN while chassis alive — pack never fills"
      : !holdUpFloorPass
        ? `Hold-up after burst reserve ${holdUpAfterBurstReserveH.toFixed(1)} h < ${N.holdUpFloorH} h floor`
        : holdUpStretchPass
          ? "Charge + 4 h floor + 24 h stretch OK at this corner"
          : "Charge + 4 h floor OK; 24 h stretch fails at this corner";

    list.push({
      scavengeW: c.scavengeW,
      idleW: c.idleW,
      packWh: c.packWh,
      netChargeW,
      holdUpHoursAtIdle,
      holdUpFloorPass,
      holdUpStretchPass,
      netChargePass,
      burstReserveWh,
      holdUpAfterBurstReserveH,
      pass,
      note,
    });
  }

  const cornersPass = list.filter((x) => x.pass).length;
  const cornersTotal = list.length;
  const summary = `Closure: ${cornersPass}/${cornersTotal} corners pass (net charge while alive + ≥${N.holdUpFloorH} h hold-up after ${N.burstReserveFraction * 100}% burst reserve)`;

  const detail = list
    .map(
      (x) =>
        `scav ${x.scavengeW} W · idle ${x.idleW} W · pack ${x.packWh} Wh → net ${x.netChargeW.toFixed(2)} W · hold-up(res) ${x.holdUpAfterBurstReserveH.toFixed(1)} h · ${x.pass ? "PASS" : "FAIL"} — ${x.note}`,
    )
    .join("\n");

  return {
    applicable: true,
    cornersTotal,
    cornersPass,
    summary,
    detail,
    corners: list,
    rangeInconsistent,
  };
}

/** True when intake is a Sheath package that includes power-budget targets */
export function intakeHasPowerBudget(text: string): boolean {
  const t = text.toLowerCase();
  return (
    t.includes("power budget") &&
    (t.includes("scavenge") || t.includes("scavenge rate")) &&
    (t.includes("hold-up") || t.includes("hold up"))
  );
}
