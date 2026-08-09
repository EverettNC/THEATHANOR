/**
 * Product Lab evaluator — real gate, not research theater.
 *
 * Each specialist scores the intake against Robotics Division canon
 * (Sheath, Stardust, micro-pneumatics, kinetic scavenge, sensory edge).
 * Output is a percent + verdict + per-specialist findings.
 *
 * Honest limits: this is engineering fitness against architecture +
 * evidence quality. It is not a bench test or Isaac sim run.
 * Low evidence → lower confidence and harsher overall.
 */

import { EXPERTS, type ExpertId } from "@/lib/research/experts";
import type {
  LabEvaluation,
  ProductCategory,
  ProductIntake,
  SpecialistScore,
  TargetSystem,
  Verdict,
} from "./types";

function uid() {
  return `lab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function blob(intake: ProductIntake): string {
  return [
    intake.name,
    intake.vendor,
    intake.partNumber,
    intake.category,
    intake.targetSystem,
    intake.useCase,
    intake.specs,
    intake.datasheetNote,
  ]
    .join(" ")
    .toLowerCase();
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w.toLowerCase()));
}

function clamp(n: number, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

/** Evidence quality from how complete the submission is */
export function scoreEvidence(intake: ProductIntake): number {
  let s = 0;
  if (intake.name.trim().length >= 2) s += 12;
  if (intake.vendor.trim().length >= 2) s += 10;
  if (intake.partNumber.trim().length >= 1) s += 10;
  if (intake.useCase.trim().length >= 20) s += 18;
  else if (intake.useCase.trim().length >= 5) s += 8;
  if (intake.specs.trim().length >= 40) s += 22;
  else if (intake.specs.trim().length >= 10) s += 10;
  if (intake.datasheetNote.trim().length >= 3 || intake.claims.datasheetInHand) s += 15;
  if (intake.category !== "other") s += 8;
  if (intake.targetSystem !== "general") s += 5;
  return clamp(s);
}

/** Which specialists must always weigh in for a category */
function primaryExperts(category: ProductCategory, target: TargetSystem): ExpertId[] {
  const map: Record<ProductCategory, ExpertId[]> = {
    "micro-compressor": ["elena", "leo", "amir", "rina", "kai"],
    "proportional-valve": ["elena", "amir", "leo", "felix", "rina"],
    "silicone-elastomer": ["kai", "leo", "elena", "rina"],
    "pvdf-piezo": ["felix", "kai", "leo", "sophia", "mara"],
    "litz-coil": ["felix", "mara", "elena"],
    "lto-cell": ["felix", "mara", "rina"],
    sensor: ["sophia", "felix", "mara", "amir"],
    "actuator-other": ["elena", "amir", "leo", "felix"],
    electronics: ["felix", "mara", "amir"],
    "structure-plastic": ["kai", "elena", "rina"],
    "software-framework": ["mara", "amir", "sophia"],
    other: ["mara", "kai", "elena", "amir", "sophia", "leo", "rina", "felix"],
  };

  const base = new Set(map[category]);
  if (target === "sheath") {
    base.add("mara");
    base.add("kai");
    base.add("felix");
  }
  if (target === "stardust") {
    base.add("felix");
    base.add("mara");
    base.add("elena");
  }
  if (target === "pneumatics") {
    base.add("leo");
    base.add("elena");
    base.add("amir");
  }
  if (target === "scavenge") {
    base.add("kai");
    base.add("felix");
    base.add("leo");
  }
  if (target === "sensory") {
    base.add("sophia");
    base.add("felix");
  }

  // Full panel always for "other"; otherwise primaries + Mara as systems lead
  base.add("mara");
  return EXPERTS.map((e) => e.id).filter((id) => base.has(id));
}

interface DomainEval {
  score: number;
  findings: string[];
  risks: string[];
  requiredNext: string[];
}

function evalMara(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 55;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (intake.claims.isolationSafe || hasAny(text, ["air-gap", "air gap", "isolation", "sheath", "decoupl"])) {
    score += 12;
    findings.push("Aligns with command decoupling / isolation doctrine.");
  } else if (intake.targetSystem === "sheath") {
    score -= 15;
    risks.push("Sheath-target part with no isolation claim — mind must not hardwire into body.");
    requiredNext.push("Document how this preserves sovereign core isolation.");
  }

  if (intake.claims.offlineEdgeOk || hasAny(text, ["ollama", "edge", "offline", "local", "isaac"])) {
    score += 8;
    findings.push("Supports offline / edge command path.");
  }

  if (intake.claims.decentralizedFriendly || hasAny(text, ["decentral", "distributed", "no single", "mesh", "stardust"])) {
    score += 8;
    findings.push("Compatible with no-single-point-of-failure posture.");
  } else if (hasAny(text, ["central compressor", "single master", "centralized server only"])) {
    score -= 18;
    risks.push("Centralized architecture fights Stardust / proximity principle.");
  }

  if (hasAny(text, ["cloud only", "requires cloud", "saas only"])) {
    score -= 12;
    risks.push("Cloud-only dependency conflicts with offline edge law.");
  }

  if (evidence < 40) {
    score -= 10;
    requiredNext.push("Systems need fuller use-case and interface diagram before greenlight.");
  }

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalKai(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 50;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  const materialHits = hasAny(text, [
    "silicone",
    "platinum",
    "ecoflex",
    "dragon skin",
    "elastomer",
    "pvdf",
    "pom",
    "acetal",
    "nylon",
    "pa66",
    "tpu",
    "peek",
    "pei",
    "abs",
    "pc-abs",
    "shore",
  ]);

  if (materialHits) {
    score += 15;
    findings.push("Recognized polymer / elastomer family named in submission.");
  }

  if (hasAny(text, ["platinum-cure", "platinum cure", "smooth-on", "wacker", "elastosil"])) {
    score += 12;
    findings.push("Matches Sheath-class platinum-cure silicone COTS lane.");
  }

  if (hasAny(text, ["pvc", "latex only", "unknown plastic", "mystery polymer"])) {
    score -= 15;
    risks.push("Material family poorly specified or unsuitable default.");
  }

  if (
    intake.category === "silicone-elastomer" ||
    intake.category === "structure-plastic" ||
    intake.category === "pvdf-piezo"
  ) {
    if (!hasAny(text, ["shore", "modulus", "hdt", "temp", "°c", "celsius", "durometer"])) {
      score -= 12;
      requiredNext.push("Provide Shore/modulus/temp limits from datasheet.");
    } else {
      score += 8;
      findings.push("Mechanical property numbers present for materials gate.");
    }
  }

  if (!intake.claims.datasheetInHand && !intake.datasheetNote.trim()) {
    score -= 10;
    risks.push("No datasheet path — materials cannot lock grade.");
  }

  if (evidence < 35) score -= 8;

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalElena(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 52;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (
    hasAny(text, ["bar", "psi", "kpa", "nl/min", "l/min", "flow", "pressure", "stroke", "nm", "torque", "force"])
  ) {
    score += 12;
    findings.push("Actuation / pressure / force numbers present.");
  } else if (
    intake.category === "micro-compressor" ||
    intake.category === "proportional-valve" ||
    intake.category === "actuator-other"
  ) {
    score -= 14;
    requiredNext.push("List pressure, flow, force/torque, duty cycle, and envelope.");
  }

  if (hasAny(text, ["joint-local", "joint local", "miniature", "compact", "proximity", "at joint"])) {
    score += 10;
    findings.push("Geometry supports proximity execution (power at the joint).");
  }

  if (hasAny(text, ["central compressor", "shop air only", "plant air"])) {
    score -= 20;
    risks.push("Central shop-air dependency breaks decentralized micro-pneumatics.");
  }

  if (intake.claims.traumaAwareCompliance || hasAny(text, ["compliant", "yield", "soft", "elastic", "pneumatic"])) {
    score += 8;
    findings.push("Compliance / yield language supports trauma-aware contact.");
  }

  if (evidence < 40) score -= 8;

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalAmir(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 52;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (hasAny(text, ["bandwidth", "hz", "response time", "ms", "control", "pwm", "proportional", "closed-loop"])) {
    score += 12;
    findings.push("Control-relevant dynamics mentioned.");
  } else if (intake.category === "proportional-valve" || intake.category === "actuator-other") {
    score -= 10;
    requiredNext.push("State response time, control interface, and closed-loop sensors.");
  }

  if (hasAny(text, ["impedance", "compliance control", "force control", "soft contact"])) {
    score += 8;
    findings.push("Interaction control friendly.");
  }

  if (hasAny(text, ["rigid servo only", "position only", "no feedback"])) {
    score -= 12;
    risks.push("Rigid position-only path is risky near humans without force sensing.");
  }

  if (evidence < 40) score -= 6;

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalSophia(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 50;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (intake.targetSystem === "sensory" || intake.category === "sensor") {
    if (hasAny(text, ["camera", "mic", "microphone", "imu", "force", "tactile", "voc", "smell", "cochlea", "pvdf"])) {
      score += 14;
      findings.push("Sensing modality identified.");
    } else {
      score -= 12;
      requiredNext.push("Name modality, sample rate, and edge DSP path.");
    }
  } else {
    score = 62; // not primary — mild pass unless red flag
    findings.push("Perception is secondary for this category; no vision blockers flagged.");
  }

  if (hasAny(text, ["gloss", "transparent", "translucent"]) && hasAny(text, ["vision", "camera"])) {
    score -= 8;
    risks.push("Optical properties may break vision — plan lighting/markings.");
  }

  if (evidence < 35 && (intake.category === "sensor" || intake.targetSystem === "sensory")) score -= 8;

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalLeo(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 52;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (intake.claims.traumaAwareCompliance || hasAny(text, ["soft", "compliant", "pneumatic", "elastomer", "yield", "shore a"])) {
    score += 14;
    findings.push("Soft / trauma-aware path supported.");
  }

  if (hasAny(text, ["rigid metal only", "industrial arm", "no compliance"])) {
    score -= 16;
    risks.push("Rigid industrial character conflicts with trauma-aware chassis goals.");
  }

  if (
    intake.category === "micro-compressor" ||
    intake.category === "proportional-valve" ||
    intake.category === "silicone-elastomer"
  ) {
    if (hasAny(text, ["noise", "db", "quiet", "vibration"])) {
      score += 6;
      findings.push("Acoustic / vibration notes help soft system integration.");
    } else {
      requiredNext.push("Measure joint noise and vibration at duty cycle.");
    }
  }

  if (evidence < 40) score -= 6;

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalRina(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 50;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (intake.claims.cotsAvailable || hasAny(text, ["parker", "festo", "clippard", "nitto", "smc", "thomas", "digikey", "mouser", "mcmaster"])) {
    score += 14;
    findings.push("COTS / known distribution path indicated.");
  } else {
    score -= 8;
    risks.push("Custom-only parts raise scale and lead-time risk.");
    requiredNext.push("Name distributor and lead time, or alternate COTS.");
  }

  if (intake.claims.datasheetInHand || intake.datasheetNote.trim()) {
    score += 10;
    findings.push("Procurement can start from a documented part.");
  } else {
    score -= 10;
    requiredNext.push("Attach or link datasheet before BOM lock.");
  }

  if (hasAny(text, ["moq", "lead time", "weeks", "stock", "price", "$"])) {
    score += 6;
    findings.push("Commercial terms partially present.");
  }

  if (evidence < 40) score -= 8;

  return { score: clamp(score), findings, risks, requiredNext };
}

function evalFelix(intake: ProductIntake, text: string, evidence: number): DomainEval {
  let score = 52;
  const findings: string[] = [];
  const risks: string[] = [];
  const requiredNext: string[] = [];

  if (hasAny(text, ["v", "volt", "mah", "wh", "i2c", "spi", "can", "uart", "pwm", "ma", "watt", "emi"])) {
    score += 12;
    findings.push("Electrical interface or power numbers present.");
  } else if (
    intake.category === "electronics" ||
    intake.category === "lto-cell" ||
    intake.category === "litz-coil" ||
    intake.category === "pvdf-piezo"
  ) {
    score -= 14;
    requiredNext.push("Specify voltage, current, bus, and EMI constraints.");
  }

  if (hasAny(text, ["litz", "induction", "isolation", "galvanic", "air-gap", "contactless"])) {
    score += 10;
    findings.push("Supports contactless / isolation-friendly power or data.");
  }

  if (hasAny(text, ["lto", "scib", "toshiba", "2000 cycle", "long life"])) {
    score += 10;
    findings.push("LTO-class / long-life energy language matches Sheath core anchor.");
  }

  if (hasAny(text, ["hardwire mind", "direct gpio to brain", "no isolation"])) {
    score -= 25;
    risks.push("Hardwired mind path violates Sheath isolation law.");
  }

  if (evidence < 40) score -= 6;

  return { score: clamp(score), findings, risks, requiredNext };
}

const EVALUATORS: Record<ExpertId, (i: ProductIntake, t: string, e: number) => DomainEval> = {
  mara: evalMara,
  kai: evalKai,
  elena: evalElena,
  amir: evalAmir,
  sophia: evalSophia,
  leo: evalLeo,
  rina: evalRina,
  felix: evalFelix,
};

/** Weights by role when computing overall % */
const WEIGHTS: Record<ExpertId, number> = {
  mara: 1.15,
  kai: 1.05,
  elena: 1.1,
  amir: 1.0,
  sophia: 0.9,
  leo: 1.1,
  rina: 1.05,
  felix: 1.1,
};

function verdictFrom(overall: number, evidence: number, blockers: string[]): Verdict {
  if (blockers.some((b) => /hardwire|isolation law|shop-air|central compressor/i.test(b))) {
    return "reject";
  }
  if (evidence < 30) return "hold";
  if (overall >= 75 && evidence >= 50) return "proceed";
  if (overall >= 55) return "caution";
  if (overall >= 40) return "hold";
  return "reject";
}

function confidenceFrom(score: number, evidence: number): number {
  // Confidence tracks evidence more than raw score
  return clamp(evidence * 0.7 + (score > 60 ? 15 : 5));
}

export function evaluateProduct(intake: ProductIntake): LabEvaluation {
  const text = blob(intake);
  const evidence = scoreEvidence(intake);
  const panel = primaryExperts(intake.category, intake.targetSystem);

  const specialistScores: SpecialistScore[] = panel.map((id) => {
    const expert = EXPERTS.find((e) => e.id === id)!;
    const raw = EVALUATORS[id](intake, text, evidence);
    // Cap score by evidence: you can't get 95% with empty specs
    const capped = clamp(raw.score * (0.55 + (evidence / 100) * 0.45));
    return {
      expertId: id,
      expertName: expert.name,
      shortTitle: expert.shortTitle,
      score: capped,
      confidence: confidenceFrom(capped, evidence),
      pass: capped >= 60 && evidence >= 35,
      findings: raw.findings,
      risks: raw.risks,
      requiredNext: raw.requiredNext,
    };
  });

  let weightSum = 0;
  let scoreSum = 0;
  for (const s of specialistScores) {
    const w = WEIGHTS[s.expertId] ?? 1;
    weightSum += w;
    scoreSum += s.score * w;
  }
  let overall = weightSum ? scoreSum / weightSum : 0;

  // Evidence floor: weak submissions cannot claim high overall
  if (evidence < 45) overall = Math.min(overall, 55 + evidence * 0.2);
  if (evidence < 30) overall = Math.min(overall, 42);
  overall = clamp(overall);

  const blockers = specialistScores.flatMap((s) => s.risks).filter(Boolean);
  const nextActions = [
    ...new Set(specialistScores.flatMap((s) => s.requiredNext).filter(Boolean)),
  ].slice(0, 8);

  const verdict = verdictFrom(overall, evidence, blockers);

  const failed = specialistScores.filter((s) => !s.pass).map((s) => s.shortTitle);
  const summary =
    verdict === "proceed"
      ? `${intake.name || "Part"} clears the lab at ${overall}% overall (${evidence}% evidence). Proceed with listed conditions.`
      : verdict === "caution"
        ? `${intake.name || "Part"} is ${overall}% fit with ${evidence}% evidence. Usable only with fixes — watch: ${failed.slice(0, 3).join(", ") || "gaps"}.`
        : verdict === "hold"
          ? `${intake.name || "Part"} held at ${overall}%. Not enough evidence or too many domain gaps to greenlight.`
          : `${intake.name || "Part"} rejected at ${overall}%. Architecture or isolation conflicts — do not BOM.`;

  return {
    id: uid(),
    createdAt: Date.now(),
    intake: { ...intake, claims: { ...intake.claims } },
    specialistScores,
    overallPercent: overall,
    evidencePercent: evidence,
    verdict,
    summary,
    blockers: [...new Set(blockers)].slice(0, 10),
    nextActions,
  };
}
