import { evaluateProduct } from "@/lib/lab/evaluate";
import type { ProductCategory, ProductIntake, TargetSystem } from "@/lib/lab/types";
import { QEJC_SKU } from "./qejc";
import type { OfficeProduct, OfficeTest } from "./types";

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function categoryOf(p: OfficeProduct): ProductCategory {
  if (/QEJC|compressor/i.test(`${p.sku} ${p.category} ${p.name}`)) return "micro-compressor";
  if (/gripper|soft/i.test(`${p.category} ${p.name}`)) return "silicone-elastomer";
  if (/gear/i.test(`${p.category} ${p.name}`)) return "structure-plastic";
  if (/sheath|loom|cable/i.test(`${p.category} ${p.name}`)) return "other";
  return "other";
}

function targetOf(p: OfficeProduct): TargetSystem {
  if (/sheath/i.test(p.wing)) return "sheath";
  if (/QEJC|compressor|gripper|gear/i.test(`${p.sku} ${p.category}`)) return "pneumatics";
  return "general";
}

export function intakeFromOfficeProduct(p: OfficeProduct): ProductIntake {
  const scratch = p.sku === QEJC_SKU || /QEJC|from scratch|we make/i.test(`${p.name} ${p.description}`);
  return {
    name: p.name,
    vendor: scratch ? "none — we make the pair" : (p.manufacturerNotes ? "class only" : "unknown"),
    partNumber: p.sku,
    category: categoryOf(p),
    targetSystem: targetOf(p),
    useCase: [p.description, p.targetUse].filter(Boolean).join(" "),
    specs: [
      ...(p.materials ?? []),
      p.manufacturerNotes,
      scratch ? "Brand new duty. No vendor. Empirical 0." : "",
    ]
      .filter(Boolean)
      .join("\n"),
    datasheetNote: scratch
      ? "No vendor datasheet. Internal locker only."
      : p.manufacturerNotes || "No datasheet on this desk.",
    claims: {
      cotsAvailable: !scratch,
      datasheetInHand: false,
      traumaAwareCompliance: true,
      decentralizedFriendly: true,
      offlineEdgeOk: true,
      isolationSafe: true,
    },
  };
}

export function runOfficeProductTest(p: OfficeProduct): OfficeTest {
  const ev = evaluateProduct(intakeFromOfficeProduct(p));
  const options = ev.specialistScores.flatMap((s) =>
    [s.workingPath, s.alternate, s.third].filter(Boolean),
  );
  return {
    id: uid(),
    productId: p.id,
    kind: "office-gate",
    title: `${p.sku} · ${p.name} · ${ev.overallPercent}%`,
    status: ev.verdict,
    leadExpertId: ev.specialistScores[0]?.expertId ?? "office",
    leadExpertName: "Without Regret desk",
    summary: `${p.name} scored ${ev.overallPercent}% on this desk. Empirical ${ev.evidencePercent}%. ${
      ev.overallPercent < 95
        ? "Under 95% — three options filed per role."
        : "Cleared 95%."
    } This is a paper gate on this lab. Not metal. Not ready to ship unless empirical is real.`,
    method:
      "Independent Without Regret gate. Same honesty law. Brand-new duty uses from-scratch options. No vendor pull.",
    findings: ev.specialistScores.map((s) => `${s.shortTitle}: ${s.score}%`),
    metrics: [
      { label: "Fit", value: `${ev.overallPercent}%`, ok: ev.overallPercent >= 95 },
      { label: "Empirical", value: `${ev.evidencePercent}%`, ok: ev.evidencePercent > 0 },
      { label: "Sourcing", value: `${ev.sourcingPercent}%`, ok: ev.sourcingPercent >= 50 },
    ],
    recommendations: options.slice(0, 24) as string[],
    openIssues: ev.blockers.length ? ev.blockers : ev.nextActions.slice(0, 6),
    mfgReady: false,
    createdAt: Date.now(),
  };
}
