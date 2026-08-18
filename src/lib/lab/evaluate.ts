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

import { EXPERTS, type Expert, type ExpertId } from "@/lib/research/experts";
import { searchKnowledge, type KnowledgeEntry } from "@/lib/research/knowledge";
import type {
  LabEvaluation,
  ProductCategory,
  ProductIntake,
  SpecialistScore,
  TargetSystem,
  Verdict,
} from "./types";
import { VERDICT_THRESHOLDS } from "./types";
import { checkClosure, checkInheritance, type PhaseReport } from "./gates";
import { SHEATH_A1_POWER_GATES, SHEATH_A1_POWER_TARGETS } from "./sheath-power-gates";
import { attachPrescriptions } from "./prescribe";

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

/**
 * True only if phrase appears as a real claim/dependency — not inside
 * "out of scope / do not / avoid" language (which was causing false REJECT).
 */
function claimsPositive(text: string, phrases: string[]): boolean {
  const t = text.toLowerCase();
  for (const phrase of phrases) {
    const p = phrase.toLowerCase();
    let from = 0;
    while (from < t.length) {
      const idx = t.indexOf(p, from);
      if (idx < 0) break;
      const window = t.slice(Math.max(0, idx - 100), Math.min(t.length, idx + p.length + 40));
      // Negation / prohibition windows — "must not hardwire copper" is NOT a claim
      const negated =
        /out of scope|do not|don't|does not|must not|shall not|without\b|avoid|exclude|never use|not evaluate|no\s+central|no\s+copper|no\s+rigid|not hardwire|zero exposed|not a |not the |not continuous|not depend|rejected for|reject\b|not require|do not score|must not hardwire|rather than|instead of/i.test(
          window,
        );
      if (!negated) return true;
      from = idx + p.length;
    }
  }
  return false;
}

function clamp(n: number, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

/** Citation / package completeness — NOT measured coupons */
export function scoreSourcing(intake: ProductIntake): number {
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

/** @deprecated alias — use scoreSourcing */
export function scoreEvidence(intake: ProductIntake): number {
  return scoreSourcing(intake);
}

/**
 * Empirical support 0–100.
 * Design targets / anchors are NOT empirical — stay at 0 until explicit measured language.
 * Mentions of "first-article" as future work or "measured pre/post" as protocol design do not count.
 */
export function scoreEmpirical(_intake: ProductIntake, text: string): number {
  // Explicit measured results only (tight phrases — avoid "first-article" alone, "measured pre-" protocol text)
  const hasMeasuredResults = hasAny(text, [
    "coupon result:",
    "coupon measured",
    "measured shore a",
    "first-article pass:",
    "lab report attached",
    "thermistors logged",
    "ir measured:",
    "hold-up measured:",
    "scavenge measured:",
  ]);

  const admitsUnproven = hasAny(text, [
    "design target",
    "design targets",
    "design anchor",
    "not measured",
    "not claimed as measured",
    "prove on fixture",
    "prove with",
    "prove-out",
    "before first mold",
    "bom tbd",
    "pass floor tbd",
    "arithmetic must close",
  ]);

  if (admitsUnproven && !hasMeasuredResults) return 0;
  if (hasMeasuredResults) return 55;
  return 0;
}

/**
 * Stardust body chassis — not mind house.
 * Wins over Sheath-only when both strings appear (e.g. "interface across Sheath air-gap").
 */
function isStardustOnlyScope(intake: ProductIntake, text: string): boolean {
  if (/^STARDUST[-_]/i.test(intake.partNumber)) return true;
  if (/\bscope:\s*stardust\s+only\b/i.test(text)) return true;
  if (/\bstardust-only\s+test\b/i.test(text)) return true;
  if (
    (intake.targetSystem === "stardust" || intake.targetSystem === "pneumatics") &&
    hasAny(text, ["chassis", "micro-node", "micro-pneumatic", "soft-touch", "body, not mind"])
  ) {
    return true;
  }
  return false;
}

/**
 * Sheath mind-house package only.
 * Do NOT match negated phrases like "no Sheath-only scope" (substring trap).
 */
function isSheathOnlyScope(intake: ProductIntake, text: string): boolean {
  // Body test explicitly wins — even if air-gap / Sheath interface is mentioned
  if (isStardustOnlyScope(intake, text)) return false;

  // Positive scope lock only (avoid "no sheath-only" / "not sheath-only")
  if (/\bscope:\s*sheath\s+only\b/i.test(text)) return true;
  if (/\bsheath-only\s+test\b/i.test(text) && !/\bno\s+sheath-only\b/i.test(text)) return true;
  if (/\bsheath only test\b/i.test(text) && !/\bnot\s+a\s+sheath\b/i.test(text)) return true;

  return (
    intake.targetSystem === "sheath" &&
    (hasAny(text, ["connective sheath", "model a1", "sheath-a1"]) ||
      /^SHEATH-A1/i.test(intake.partNumber))
  );
}

/**
 * Which specialists weigh in.
 * Sheath-only tests stay on mind-house panel — not limb controls / full soft chassis.
 */
function primaryExperts(
  category: ProductCategory,
  target: TargetSystem,
  sheathOnly: boolean,
): ExpertId[] {
  // Sheath product panel: isolation, materials, geometry, power/electronics, procurement
  if (sheathOnly || target === "sheath") {
    const sheathPanel: ExpertId[] = ["mara", "kai", "elena", "felix", "rina"];
    // Sensory highways layer of the Sheath
    if (category === "pvdf-piezo") {
      sheathPanel.push("sophia");
    }
    // Soft-matrix: collar elastomer, coils in flare, or field-interface (P4) claims
    if (
      category === "silicone-elastomer" ||
      category === "litz-coil" ||
      category === "lto-cell" ||
      category === "electronics"
    ) {
      sheathPanel.push("leo");
    }
    return [...new Set(sheathPanel)];
  }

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
  }
  if (target === "sensory") {
    base.add("sophia");
    base.add("felix");
  }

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
  const sheathOnly = isSheathOnlyScope(intake, text);

  if (intake.claims.isolationSafe || hasAny(text, ["air-gap", "air gap", "isolation", "sheath", "decoupl"])) {
    score += 12;
    findings.push(
      sheathOnly
        ? "Sheath isolation / command decoupling is stated — mind house scope respected."
        : "Aligns with command decoupling / isolation doctrine.",
    );
  } else if (intake.targetSystem === "sheath") {
    score -= 15;
    risks.push("Sheath-target part with no isolation claim — mind must not hardwire into body.");
    requiredNext.push(
      "Write a one-page isolation diagram: optical / acoustic / magnetic only — no copper mind bus.",
    );
  }

  if (intake.claims.offlineEdgeOk || hasAny(text, ["ollama", "edge", "offline", "local", "isaac"])) {
    score += 8;
    findings.push("Supports offline / edge command path.");
  }

  // Do not score full-body decentralization on a Sheath-only test
  if (!sheathOnly) {
    if (
      intake.claims.decentralizedFriendly ||
      hasAny(text, ["decentral", "distributed", "no single", "mesh", "stardust"])
    ) {
      score += 8;
      findings.push("Compatible with no-single-point-of-failure posture.");
    } else if (hasAny(text, ["central compressor", "single master", "centralized server only"])) {
      score -= 18;
      risks.push("Centralized architecture fights Stardust / proximity principle.");
      requiredNext.push("Replace central trunk with joint-local actuation or justify exception.");
    }
  } else {
    findings.push("Scope lock: body decentralization out of scope — scoring Sheath system architecture only.");
    if (!hasAny(text, ["sovereign", "lto", "independent power", "21-year", "2000"])) {
      requiredNext.push(
        "State sovereign-core power budget (LTO-class cycles / hold-up) for body-loss survival claim.",
      );
    }
  }

  if (hasAny(text, ["cloud only", "requires cloud", "saas only"])) {
    score -= 12;
    risks.push("Cloud-only dependency conflicts with offline edge law.");
    requiredNext.push("Define offline command path that does not require cloud round-trip.");
  }

  if (evidence < 40) {
    score -= 10;
    requiredNext.push("Add interface diagram + failure modes before greenlight.");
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
  const pneumo = isPneumaticsFocus(intake, text);

  if (
    hasAny(text, ["bar", "psi", "kpa", "nl/min", "l/min", "flow", "pressure", "stroke", "nm", "torque", "force"])
  ) {
    score += 12;
    findings.push("Actuation / pressure / force numbers present.");
  } else if (
    intake.category === "micro-compressor" ||
    intake.category === "proportional-valve" ||
    intake.category === "actuator-other" ||
    pneumo
  ) {
    score -= 14;
    // Numbers stay TBD — specialist demands a topology choice + what will be measured later
    requiredNext.push(
      pneumo
        ? "Lock a topology fork (per-joint vs zone compressors + isolation valves), then list the pressure/flow/force/duty envelope as design targets — not invented as measured."
        : "List pressure, flow, force/torque, duty cycle, and envelope as design targets.",
    );
  }

  if (hasAny(text, ["joint-local", "joint local", "miniature", "compact", "proximity", "at joint"])) {
    score += 10;
    findings.push("Geometry supports proximity execution (power at the joint).");
  }

  if (pneumo && hasAny(text, ["vascular", "crush an arm", "isolation valve", "zone"])) {
    score += 6;
    findings.push("Vascular / zone isolation language present for crush resilience.");
  } else if (pneumo) {
    requiredNext.push(
      "Specify how crush on one arm isolates: check-valves / zone shutoff (research: vascular isolate) so the matrix does not dump globally.",
    );
  }

  // Only if they *claim* to depend on shop air — not if they reject / out-of-scope it
  if (
    claimsPositive(text, [
      "central compressor",
      "shop air only",
      "plant air",
      "shop-air",
      "shared single industrial air trunk",
      "depends on shop air",
    ])
  ) {
    score -= 20;
    risks.push("Central shop-air dependency breaks decentralized micro-pneumatics.");
    requiredNext.push("Remove shop-air / central compressor dependency or redesign for joint-local air.");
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
  const pneumo = isPneumaticsFocus(intake, text);

  if (hasAny(text, ["bandwidth", "hz", "response time", "ms", "control", "pwm", "proportional", "closed-loop"])) {
    score += 12;
    findings.push("Control-relevant dynamics mentioned.");
  } else if (
    intake.category === "proportional-valve" ||
    intake.category === "actuator-other" ||
    intake.category === "micro-compressor" ||
    pneumo
  ) {
    score -= 10;
    requiredNext.push(
      pneumo
        ? "Choose a control architecture from research: open-loop timed FM pulses vs local pressure loop vs impedance-style force/position — and state fail-closed valve default."
        : "State response time, control interface, and closed-loop sensors.",
    );
  }

  // Full control package: interface + bandwidth target + closed-loop sensors + fail latency
  if (
    hasAny(text, ["control interface"]) &&
    hasAny(text, ["bandwidth design target", "hz class", "≤ 50 hz", "1–10 hz", "1-10 hz"]) &&
    hasAny(text, ["closed-loop sensors", "closed-loop"])
  ) {
    score += 10;
    findings.push("Control interface, bandwidth, and closed-loop sensors are package-locked as design targets.");
  }

  if (hasAny(text, ["response time design target", "fail-closed", "fail-soft", "safety gate"])) {
    score += 6;
    findings.push("Fail-off / safety response path stated.");
  }

  if (hasAny(text, ["impedance", "compliance control", "force control", "soft contact"])) {
    score += 8;
    findings.push("Interaction control friendly.");
  }

  if (hasAny(text, ["rigid servo only", "position only", "no feedback"])) {
    score -= 12;
    risks.push("Rigid position-only path is risky near humans without force sensing.");
  }

  if (pneumo && !hasAny(text, ["fail-closed", "fail closed", "default valve", "bleed"])) {
    requiredNext.push(
      "Document fail-closed behavior when FM carrier / command is lost (hold vs bleed) — required for limb safety near humans.",
    );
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
    if (
      hasAny(text, [
        "camera",
        "mic",
        "microphone",
        "imu",
        "force",
        "tactile",
        "voc",
        "smell",
        "cochlea",
        "pvdf",
        "mq-135",
        "mq135",
        "ppg",
        "optical hr",
        "gnss",
        "gps",
        "accelerometer",
      ])
    ) {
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

  if (hasAny(text, ["opensmell", "mq-135", "mq135", "voc detector", "olfaction"])) {
    score += 8;
    findings.push("OpenSmell / VOC chemistry path at sensory edge.");
  }

  // Explicit modality + sample rate + edge DSP table earns the perception package bar
  if (
    hasAny(text, ["modality =", "perception / edge dsp"]) &&
    hasAny(text, ["sample rate", "hz class", "1–10 hz", "1-10 hz", "~25 hz", "~50 hz"]) &&
    hasAny(text, ["edge dsp"])
  ) {
    score += 8;
    findings.push("Modality, sample-rate targets, and edge DSP path are package-locked.");
  }

  if (hasAny(text, ["pulse tether", "tcs", "tens", "transcutaneous", "stimulation driver"])) {
    score += 6;
    findings.push("Pulse Tether / TCS wearable sensing+actuation stack recognized.");
    if (!hasAny(text, ["safety gate", "hard current", "scheduled", "circuit breaker", "not overridable"])) {
      requiredNext.push(
        "Document MCU safety gate, hard current caps, and scheduled-session-only stimulation law.",
      );
    } else {
      findings.push("Stimulation safety architecture language present.");
    }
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

  // Positive claim of rigid industrial character only — "no rigid industrial arm" is NOT a ding
  if (
    claimsPositive(text, [
      "rigid metal only",
      "industrial arm only",
      "no compliance",
      "rigid industrial arm",
      "rigid servo only",
    ])
  ) {
    score -= 16;
    risks.push("Rigid industrial character conflicts with trauma-aware chassis goals.");
  }

  if (intake.category === "micro-compressor" || intake.category === "proportional-valve") {
    if (hasAny(text, ["noise", "db", "quiet", "vibration"])) {
      score += 6;
      findings.push("Acoustic / vibration notes help soft system integration.");
    } else {
      requiredNext.push("Measure joint noise and vibration at duty cycle.");
    }
  }

  // Sheath / elastomer matrix — trauma yield, not limb joint noise
  if (intake.category === "silicone-elastomer" || intake.targetSystem === "sheath") {
    if (!hasAny(text, ["shore", "durometer", "tensile", "tear", "elongation"])) {
      requiredNext.push(
        "Define Shore hardness + tensile/tear targets and a collar crush/flex trauma yield test.",
      );
    } else {
      score += 8;
      findings.push("Elastomer mechanical targets present for soft matrix.");
    }
    if (hasAny(text, ["trauma yield", "quasi-static crush", "cyclic flex"])) {
      score += 6;
      findings.push("Trauma yield protocol defined for collar (Sheath matrix only).");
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

  // Full electrical package for wearables / edge modules
  if (
    hasAny(text, ["electrical / emi", "emi keep-out", "emi:"]) &&
    hasAny(text, ["volt", "v ", "mah", "5 v", "3.3 v", "4.2 v"])
  ) {
    score += 8;
    findings.push("Voltage/current/bus and EMI keep-out are package-locked as design targets.");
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

function isSafetyBlocker(b: string): boolean {
  return /hardwire|isolation law|untested electrical isolation|fm command auth open|external-coil|parser not hardened|overclaim: absolute data malware/i.test(
    b,
  );
}

/** Pneumatics / muscle-focused package (not soft-touch gloves, not micro-node wake alone). */
function isPneumaticsFocus(intake: ProductIntake, text: string): boolean {
  return (
    intake.category === "micro-compressor" ||
    intake.category === "proportional-valve" ||
    intake.targetSystem === "pneumatics" ||
    /STARDUST-PNEUMATICS/i.test(intake.partNumber) ||
    /\bdistributed micro-pneumatics\b|\bmicro-pneumatic\b|\bjoint-local\b.*compressor/i.test(
      text,
    )
  );
}

/**
 * Pull research-library options for this specialist.
 * These are curated knowledge forks — not live NVIDIA, not invented MPNs/measurements.
 * Prefer same-domain entries so Controls does not dump Mechanics topology.
 */
function researchOptionsForExpert(
  expert: Expert,
  intake: ProductIntake,
  text: string,
): string[] {
  const query = [
    intake.name,
    intake.category,
    intake.targetSystem,
    intake.useCase.slice(0, 280),
    intake.specs.slice(0, 400),
    expert.domain,
    ...expert.keywords.slice(0, 6),
  ].join(" ");

  const hits = searchKnowledge(query, 12);
  const primaryDomain: Record<string, string[]> = {
    "ai-systems": ["ai-systems", "integration", "isolation"],
    plastics: ["plastics", "soft-robotics"],
    mechanics: ["mechanics"],
    controls: ["controls"],
    perception: ["perception"],
    "soft-robotics": ["soft-robotics"],
    manufacturing: ["manufacturing"],
    electronics: ["electronics", "isolation"],
  };
  const secondaryDomain: Record<string, string[]> = {
    "ai-systems": ["mechanics", "controls"],
    plastics: ["manufacturing", "mechanics"],
    mechanics: ["soft-robotics", "manufacturing", "controls"],
    controls: ["mechanics", "soft-robotics", "ai-systems"],
    perception: ["ai-systems"],
    "soft-robotics": ["plastics", "mechanics"],
    manufacturing: ["plastics", "mechanics", "soft-robotics"],
    electronics: ["mechanics"],
  };
  const primary = primaryDomain[expert.domain] ?? [expert.domain];
  const secondary = secondaryDomain[expert.domain] ?? [];

  const primaryHits = hits.filter((e) => primary.includes(e.domain));
  const secondaryHits = hits.filter(
    (e) => secondary.includes(e.domain) && !primary.includes(e.domain),
  );
  // Prefer primary domain; only fill with secondary if primary is thin
  const pool = [
    ...primaryHits,
    ...(primaryHits.length < 2 ? secondaryHits : []),
  ].slice(0, 3);

  // Last resort: keyword tag match on full hit list
  const fallback =
    pool.length > 0
      ? pool
      : hits
          .filter((e) =>
            e.tags.some((t) =>
              expert.keywords.some((k) => t.includes(k) || k.includes(t)),
            ),
          )
          .slice(0, 2);

  const options: string[] = [];
  for (const entry of fallback) {
    const forks = extractResearchForks(entry);
    for (const fork of forks) {
      options.push(`[${entry.title}] ${fork}`);
      if (options.length >= 4) break;
    }
    if (options.length >= 4) break;
  }
  return options;
}

/** Pull numbered / option-style lines from knowledge detail. */
function extractResearchForks(entry: KnowledgeEntry): string[] {
  const lines = entry.detail.split("\n").map((l) => l.trim()).filter(Boolean);
  const forks: string[] = [];
  for (const line of lines) {
    // "1. Option..." or "- Option..." under options sections
    if (/^\d+\.\s+/.test(line)) {
      forks.push(line.replace(/^\d+\.\s+/, "").trim());
    } else if (
      /^[-*]\s+/.test(line) &&
      /option|vs |prefer|survey|class|morpholog|topology|loop|valve|compressor|shore|mckibben|pneunet|bellow/i.test(
        line,
      )
    ) {
      forks.push(line.replace(/^[-*]\s+/, "").trim());
    }
  }
  // Fallback: first sentence of summary as a research stance
  if (forks.length === 0 && entry.summary) {
    forks.push(entry.summary);
  }
  return forks.slice(0, 4);
}

/**
 * Attach research offerings on each specialist — keep them ONLY in researchOptions.
 * Do not dump into findings or required-next (those stay score / gaps).
 */
function attachResearchOptions(
  scores: SpecialistScore[],
  intake: ProductIntake,
  text: string,
): SpecialistScore[] {
  return scores.map((s) => {
    const expert = EXPERTS.find((e) => e.id === s.expertId);
    if (!expert) return s;
    const researchOptions = researchOptionsForExpert(expert, intake, text);
    return { ...s, researchOptions };
  });
}

function buildOfferings(scores: SpecialistScore[]): {
  expertId: ExpertId;
  role: string;
  items: string[];
}[] {
  return scores
    .filter((s) => (s.researchOptions?.length ?? 0) > 0)
    .map((s) => ({
      expertId: s.expertId,
      role: s.shortTitle,
      items: s.researchOptions ?? [],
    }));
}

/**
 * Foreman law (Everett): under mustPrescribeBelow (95), specialists MUST return
 * a WORKING PATH + ALTERNATE that will work — never "doesn't work" alone.
 * Not invented measurements — architecture / COTS class forks from the library.
 */
function attachPrescriptions(
  scores: SpecialistScore[],
  intake: ProductIntake,
  text: string,
  stardustOnly: boolean,
  sheathOnly: boolean,
): SpecialistScore[] {
  const pneumo = stardustOnly && isPneumaticsFocus(intake, text);
  const bar = VERDICT_THRESHOLDS.mustPrescribeBelow;

  const working: Partial<Record<ExpertId, { path: string; alt: string }>> = pneumo
    ? {
        mara: {
          path: "WORKING PATH: Sheath FM wake → local valve sequence only; fail-closed HOLD on carrier drop — no chassis brain.",
          alt: "ALTERNATE: zone isolation valves default bleed-to-safe + local pressure latch if HOLD risks trapped force near care contact.",
        },
        kai: {
          path: "WORKING PATH: platinum-cure silicone bladder Shore A20–A30 under braided McKibben for trauma-aware muscle.",
          alt: "ALTERNATE: Shore A40 band + bellows/rolling diaphragm on coarse DOF if McKibben fatigue is the risk.",
        },
        elena: {
          path: "WORKING PATH: zone micro-compressor (arm/torso/hand) + isolation valves — crush-arm vascular isolate.",
          alt: "ALTERNATE: per-joint micro-compressor only on critical care DOF if zone mass is the blocker.",
        },
        amir: {
          path: "WORKING PATH: local pressure loop + PWM/proportional valve; open-loop FM only for coarse bootstrap.",
          alt: "ALTERNATE: bang-bang + local pressure deadband if proportional valve COTS lead time blocks first article.",
        },
        leo: {
          path: "WORKING PATH: McKibben force path + physical air-yield near dementia/care contact — not software-only limits.",
          alt: "ALTERNATE: Pneunet chambers on fingers/fine DOF with McKibben on arm if soft contact is the priority.",
        },
        rina: {
          path: "WORKING PATH: COTS survey class — mini diaphragm compressors + SMC/Festo/Clippard-class valves + medical silicone; datasheets before BOM.",
          alt: "ALTERNATE: Parker/Nitto compressor class + Clippard only if Festo lead times slip — keep dual shortlist.",
        },
        felix: {
          path: "WORKING PATH: body-side compressor budget; EMI keep-out sense vs PWM; muscle not on Sheath LTO.",
          alt: "ALTERNATE: capacitive apportionment buffer at zone if compressor inrush trips edge rails.",
        },
        sophia: {
          path: "WORKING PATH: fire-for-mm-only duty so Sheath mics stay viable — silence as later measured target.",
          alt: "ALTERNATE: schedule compressor bursts off-cycle from acoustic listening windows if noise is the risk.",
        },
      }
    : sheathOnly
      ? {
          mara: {
            path: "WORKING PATH: material air-gap isolation I/O map — optical/acoustic/magnetic only; no copper mind bus.",
            alt: "ALTERNATE: dual-path optical + magnetic with fail-closed if one modality is jammed — still no copper.",
          },
          kai: {
            path: "WORKING PATH: Smooth-On / Wacker platinum-cure Shore lock as design target + tensile/tear from datasheet band.",
            alt: "ALTERNATE: second grade shortlist (Dow/Momentive class) if primary Shore band fails coupon — still dielectric matrix.",
          },
          elena: {
            path: "WORKING PATH: freeze A1 envelope 13–15 in · 0.65 in · 4.5 in flare · bare shoulders — mold from locked dims.",
            alt: "ALTERNATE: redline only with Everett sign-off; do not open shoulder coverage to chase fit.",
          },
          felix: {
            path: "WORKING PATH: close power-budget arithmetic + Litz planar wind + LTO-class core in flare; FM auth design write-up.",
            alt: "ALTERNATE: raise scavenge design target or cut core continuous W before inventing fake Wh — keep survival math honest.",
          },
          rina: {
            path: "WORKING PATH: COTS trio — silicone + TE/Kureha PVDF + New England Wire Litz class; RFQ mold tool.",
            alt: "ALTERNATE: Elektrisola-class Litz / Arkema Piezotech PVDF if primary lead times slip.",
          },
          leo: {
            path: "WORKING PATH: trauma yield protocol on elastomer collar (crush/flex) — Sheath matrix only.",
            alt: "ALTERNATE: quasi-static crush + cyclic flex coupons before claiming shatter-proof language.",
          },
          sophia: {
            path: "WORKING PATH: hardened optical/acoustic frame parsers fail-closed — no absolute malware claim until hardened.",
            alt: "ALTERNATE: electrical non-path only as earned claim while parsers are still design stage.",
          },
          amir: {
            path: "WORKING PATH: FM command auth handshake + fail-closed on unauthenticated carrier before greenlight isolation as proven.",
            alt: "ALTERNATE: rate-limit + signed frame design if full rolling-code stack is not first-article ready.",
          },
        }
      : {
          mara: {
            path: "WORKING PATH: interface diagram + one high-leverage experiment protocol in the package before scope expands.",
            alt: "ALTERNATE: cut scope to one critical interface and re-test rather than leave the package open.",
          },
          kai: {
            path: "WORKING PATH: lock material grade (Shore/temp) from datasheet candidates — two alternates shortlisted.",
            alt: "ALTERNATE: pick the tougher grade first if care-contact abrasion is the risk.",
          },
          elena: {
            path: "WORKING PATH: freeze envelope + duty as design targets on the critical load path.",
            alt: "ALTERNATE: derate duty class one step and re-score rather than invent measured loads.",
          },
          amir: {
            path: "WORKING PATH: control bus + bandwidth + closed-loop sensors + fail-off latency as design targets.",
            alt: "ALTERNATE: open-loop with hard current/time caps if sensors are not first-article ready.",
          },
          sophia: {
            path: "WORKING PATH: modality + sample-rate table + edge DSP; screening-support only when clinical.",
            alt: "ALTERNATE: coarser sample rate + host refine if edge MCU budget is the risk.",
          },
          leo: {
            path: "WORKING PATH: physical compliance / yield path under unexpected contact — not software-only.",
            alt: "ALTERNATE: softer material band + mechanical fuse if rigid path is the risk.",
          },
          rina: {
            path: "WORKING PATH: distributor path or COTS alternate class; datasheet before BOM lock.",
            alt: "ALTERNATE: dual-source the long-pole part before freezing BOM.",
          },
          felix: {
            path: "WORKING PATH: voltage/current/bus/EMI design targets including quiet sense paths.",
            alt: "ALTERNATE: isolate noisy rails / lower PWM edge rate if EMI is the ding.",
          },
        };

  return scores.map((s) => {
    if (s.score >= bar) {
      return {
        ...s,
        recommendations:
          s.researchOptions?.length
            ? [
                `HOLD COURSE ≥${bar}% — optional refine: ${s.researchOptions[0]}`,
                s.researchOptions[1]
                  ? `OPTIONAL ALT: ${s.researchOptions[1]}`
                  : "OPTIONAL ALT: keep dual COTS shortlist even when above bar.",
              ]
            : [
                `HOLD COURSE ≥${bar}% — role bar met on package language; coupons later for validated.`,
                "OPTIONAL ALT: attach one measured coupon protocol when hardware is real.",
              ],
      };
    }

    // Under 80: MUST prescribe working path + alternate. Never score-and-shrug.
    const pack = working[s.expertId];
    const lib0 = s.researchOptions?.[0];
    const lib1 = s.researchOptions?.[1];
    const recs = [
      pack?.path ??
        `WORKING PATH: ${s.shortTitle} locks one concrete design fork into the package now (score ${s.score}% < ${bar}%).`,
      pack?.alt ??
        `ALTERNATE: second COTS/class fork from research library so the product still ships if primary stalls.`,
      ...(lib0 ? [`LIBRARY FORK: ${lib0}`] : []),
      ...(lib1 ? [`LIBRARY ALT: ${lib1}`] : []),
    ].slice(0, 4);

    return { ...s, recommendations: recs };
  });
}

function buildPanelPrescription(scores: SpecialistScore[]): string[] {
  const bar = VERDICT_THRESHOLDS.mustPrescribeBelow;
  const lines: string[] = [];
  for (const s of scores) {
    const recs = s.recommendations ?? [];
    if (s.score < bar) {
      // Under 80: surface path + alt (not a single shrug line)
      for (const r of recs.slice(0, 2)) {
        lines.push(`**${s.shortTitle}** (${s.score}%): ${r}`);
      }
    } else if (recs[0]) {
      lines.push(`**${s.shortTitle}** (${s.score}%): ${recs[0]}`);
    }
  }
  return lines.slice(0, 16);
}

function verdictFrom(
  overall: number,
  sourcing: number,
  empirical: number,
  blockers: string[],
): { verdict: Verdict; rule: string } {
  const T = VERDICT_THRESHOLDS;
  const rule = [
    `PROCEED-VALIDATED if overall≥${T.proceedMinOverall} AND sourcing≥${T.proceedMinSourcing} AND empirical≥${T.proceedMinEmpirical} AND no safety blockers.`,
    `PROCEED-PAPER if overall≥${T.proceedMinOverall} AND sourcing≥${T.proceedMinSourcing} AND no safety blockers (empirical may be 0).`,
    `Safety blockers force HOLD (not one-step demotion).`,
    `CAUTION if overall≥${T.cautionMinOverall} and no safety blockers.`,
    `HOLD if overall≥${T.holdMinOverall} or safety open; else REJECT.`,
    `Safety includes: hardwire, untested electrical isolation, open FM auth, absolute data-malware overclaim.`,
  ].join(" ");

  if (blockers.some((b) => /hardwire|isolation law/i.test(b))) {
    return { verdict: "reject", rule };
  }
  if (blockers.some((b) => /shop-air|central compressor/i.test(b)) && overall < 65) {
    return { verdict: "reject", rule };
  }

  const safetyOpen = blockers.some(isSafetyBlocker);
  // Safety-critical open items: HOLD regardless of high fit (not mere CAUTION)
  if (safetyOpen && T.safetyForcesHold) {
    return { verdict: "hold", rule };
  }

  if (sourcing < 30) return { verdict: "hold", rule };

  if (overall >= T.proceedMinOverall && sourcing >= T.proceedMinSourcing) {
    if (empirical >= T.proceedMinEmpirical) {
      return { verdict: "proceed-validated", rule };
    }
    return { verdict: "proceed-paper", rule };
  }

  if (overall >= T.cautionMinOverall) return { verdict: "caution", rule };
  if (overall >= T.holdMinOverall) return { verdict: "hold", rule };
  return { verdict: "reject", rule };
}

/** Confidence is a function of score + sourcing — not a flat multi-expert vote */
function confidenceFrom(score: number, sourcing: number, expertId: ExpertId): number {
  const roleBias: Partial<Record<ExpertId, number>> = {
    mara: 2,
    kai: 0,
    elena: 1,
    felix: -1,
    rina: 0,
    leo: -2,
    sophia: 1,
    amir: -1,
  };
  return clamp(sourcing * 0.45 + score * 0.4 + (roleBias[expertId] ?? 0) + 8);
}

/** Outward-facing role label — not a named human expert */
function roleLabel(expertId: ExpertId, shortTitle: string): string {
  return `${shortTitle} rubric`;
}

/** True when engineering lock already answered the design-anchor gaps. */
function hasEngineeringLock(text: string): boolean {
  return (
    hasAny(text, ["engineering lock", "design anchor"]) &&
    hasAny(text, ["shore a", "shore a 40"]) &&
    hasAny(text, ["isolation i/o", "malware non-path"]) &&
    hasAny(text, ["smooth-on", "toshiba"]) &&
    hasAny(text, ["trauma yield"])
  );
}

/** True when the left-arm first article already locked the pneumatics forks. */
function hasFirstArticleLock(text: string): boolean {
  return (
    hasAny(text, ["first article", "stardust-fa-arm-l"]) &&
    hasAny(text, ["zone micro-compressor", "isolation valves"]) &&
    hasAny(text, ["mckibben"]) &&
    hasAny(text, ["local pressure loop"])
  );
}

/** Drop required-next lines that re-ask for locks already in the package. */
function isAlreadyLocked(item: string, text: string): boolean {
  const i = item.toLowerCase();
  if (/isolation i\/o|malware non-path|optical \/ acoustic/i.test(i) && hasAny(text, ["isolation i/o", "pmma micro-fiber"]))
    return true;
  if (/shore|tensile|continuous-temp|durometer/i.test(i) && hasAny(text, ["shore a 40", "shore a 60", "≥ 3 mpa", "3 mpa", "shore a soft-contact", "shore a20", "shore a 20"]))
    return true;
  if (/freeze a1|envelope drawing|13–15|13-15/i.test(i) && hasAny(text, ["locked for a1 mold", "frozen a1"]))
    return true;
  if (/litz coil turns|lto hold-up|sovereign core/i.test(i) && hasAny(text, ["toshiba scib", "2000 recharge", "planar multi-turn"]))
    return true;
  if (/cots silicone|supplier trio|lead time/i.test(i) && hasAny(text, ["smooth-on", "te connectivity", "new england wire"]))
    return true;
  if (/trauma yield|drop \/ crush|elastomer collar/i.test(i) && hasAny(text, ["trauma yield protocol", "quasi-static crush"]))
    return true;

  /* ── Sensory / equipment packages (Pulse Tether, OpenSmell, edge) ── */
  if (
    /system interface diagram|high-leverage experiment/i.test(i) &&
    hasAny(text, ["system interface diagram", "high-leverage experiment"])
  )
    return true;
  if (
    /control interface|bandwidth|closed-loop/i.test(i) &&
    hasAny(text, ["control interface", "closed-loop sensors", "bandwidth design target"])
  )
    return true;
  if (
    /modality|sample rate|edge dsp/i.test(i) &&
    hasAny(text, ["edge dsp", "sample rate", "modality ="])
  )
    return true;
  if (
    /voltage, current, bus|emi constraints/i.test(i) &&
    hasAny(text, ["electrical / emi", "emi keep-out", "emi:"])
  )
    return true;
  if (
    /compliance \(shore|contact safety|unexpected resistance/i.test(i) &&
    hasAny(text, [
      "shore a soft-contact",
      "yield under unexpected",
      "non-contact chemistry",
      "contact safety",
    ])
  )
    return true;
  if (
    /distributor|moq|lead time|cots alternate/i.test(i) &&
    hasAny(text, ["digi-key", "mouser", "moq", "distributor stock"])
  )
    return true;
  if (
    /datasheet grade|shore\/modulus|shortlist 2 alternates/i.test(i) &&
    hasAny(text, ["datasheet", "design target", "tear-down plate", "wiring plate"])
  )
    return true;
  if (
    /envelope, loads, and duty cycle/i.test(i) &&
    hasAny(text, ["duty cycle", "dimensions:", "envelope / duty"])
  )
    return true;
  /* Sensory-lane prove-out defaults — locked once package has design targets */
  if (
    /fail-closed session|safety gate under forced/i.test(i) &&
    hasAny(text, ["high-leverage experiment", "safety gate", "fail-closed"])
  )
    return true;
  if (
    /lock control interface numbers|fail-off latency/i.test(i) &&
    hasAny(text, ["control interface", "bandwidth design target", "response time design target"])
  )
    return true;
  if (
    /sample-rate table|edge dsp block/i.test(i) &&
    hasAny(text, ["edge dsp", "sample rate", "modality ="])
  )
    return true;
  if (
    /voltage\/current\/bus\/emi budget|stim or heater rails/i.test(i) &&
    hasAny(text, ["electrical / emi", "emi keep-out", "emi:"])
  )
    return true;
  if (
    /module envelope \+ duty|session minutes/i.test(i) &&
    hasAny(text, ["duty cycle", "envelope / duty", "dimensions:"])
  )
    return true;
  if (
    /contact safety \(electrode|non-contact air path\)/i.test(i) &&
    hasAny(text, ["hard current", "non-contact chemistry", "circuit breaker"])
  )
    return true;
  if (
    /distributor shortlist|vendor datasheet before bom/i.test(i) &&
    hasAny(text, ["digi-key", "mouser", "datasheet", "tear-down plate"])
  )
    return true;
  if (
    /strap shore band|biocompatible material/i.test(i) &&
    hasAny(text, ["shore a soft-contact", "medical-grade silicone", "non-contact chemistry"])
  )
    return true;

  /* ── Stardust micro-pneumatics design locks (specialist panel) ── */
  if (
    /command path|fail-closed when carrier|fm wake → local valve/i.test(i) &&
    hasAny(text, ["sheath fm wake", "fail-closed", "local valve sequence", "design locks"])
  )
    return true;
  if (
    /topology fork|per-joint vs zone|zone compressor/i.test(i) &&
    hasAny(text, ["zone compressor + isolation", "locked design fork", "isolation valves"])
  )
    return true;
  if (
    /bladder\/sleeve|shore a10|mckibben|material band/i.test(i) &&
    hasAny(text, ["mckibben braided", "shore a20", "shore a20–a30", "platinum-cure silicone bladder"])
  )
    return true;
  if (
    /control fork|open-loop timed|local pressure loop|fail-closed valve default/i.test(i) &&
    hasAny(text, ["local pressure loop", "pwm / proportional", "fail-closed"])
  )
    return true;
  if (
    /cots survey|mini diaphragm|datasheet links/i.test(i) &&
    hasAny(text, ["cots survey class", "smc / festo / clippard", "survey class"])
  )
    return true;
  if (
    /joint compressor electrical|emi against passive/i.test(i) &&
    hasAny(text, ["electrical / acoustic", "emi keep-out", "body-side only"])
  )
    return true;
  if (
    /actuator morphology|mckibben vs bellows|air-yield path/i.test(i) &&
    hasAny(text, ["mckibben braided", "trauma-aware contact", "not software-only yield"])
  )
    return true;
  if (/evaluate research option/i.test(i) && hasAny(text, ["design locks · micro-pneumatics", "locked design fork"]))
    return true;

  return false;
}

/** Always leave Everett with concrete moves — no empty "required next". */
function ensureSolutions(
  intake: ProductIntake,
  text: string,
  scores: SpecialistScore[],
  sheathOnly: boolean,
  stardustOnly: boolean,
): { scores: SpecialistScore[]; nextActions: string[] } {
  const locked = hasEngineeringLock(text);

  // When design anchors are already in the package, next steps = prove-out only
  const defaultsByExpert: Partial<Record<ExpertId, string>> = sheathOnly
    ? locked
      ? {
          mara: "First-article electrical isolation fault-injection (no copper path chassis→core under stress).",
          kai: "Pull datasheet PDF for chosen Smooth-On / Wacker grade; confirm Shore/tensile vs lock; do not quote silicone max as assembly temp.",
          elena: "Release frozen A1 CAD for mold tool; redline only with Everett sign-off.",
          felix:
            "Close power-budget arithmetic (scavenge W · pack Wh · core W · hold-up h) and FM auth; first-article Litz turns + LTO hold-up + thermistors in flare.",
          rina: "RFQ mold tool + custom planar Litz wind; track longest-pole lead time.",
          leo: "Flare coil-in-elastomer flex fatigue + trauma yield IR protocol; check delamination at Litz/silicone interface.",
          sophia: "Hardened optical frame parser design + coupon PMMA bend / PVDF SNR at 0.65 in.",
          amir: "Document FM carrier band, auth handshake, and fail-closed on unauthenticated induction.",
        }
      : {
          mara: "Publish electrical isolation I/O map; separate electrical vs data guarantees; no absolute photon malware claim.",
          kai: "Lock Shore hardness, tensile, and split elastomer vs LTO continuous-temp envelopes.",
          elena: "Freeze A1 envelope drawing: 13–15 in · 0.65 in · 4.5 in flare · +3 in front drop · bare shoulders.",
          felix: "Specify Litz turns, LTO cell temp envelope, FM auth — not just “sealed coils.”",
          rina: "Name COTS silicone + PVDF + Litz supplier trio and lead times for first mold tool.",
          leo: "Define trauma yield test for the elastomer collar (drop / crush) — Sheath matrix only.",
          sophia: "Set optical protocol + fail-closed photoreceiver/parser requirements.",
          amir: "Authenticate FM command carrier before claiming sovereign isolation.",
        }
    : stardustOnly && isPneumaticsFocus(intake, text)
      ? hasFirstArticleLock(text)
        ? {
            mara: "Document the left-arm fail-closed valve sequence when Sheath carrier drops. No chassis brain.",
            kai: "Pull platinum-cure datasheet for Shore A20–A30 bladder; coupon tear/fatigue — do not invent tensile.",
            elena: "Envelope the zone compressor + isolation pair for left-arm mount. Still no shared trunk.",
            felix: "Budget this zone compressor draw and EMI vs the body rail. Still not Sheath LTO.",
            rina: "3-column datasheet shortlist for compressor / valve / fittings. No MPN until PDFs are on the desk.",
            leo: "McKibben air-yield coupon on unexpected resistance for this arm zone.",
            sophia: "Write the mic-safe fire-for-mm measurement plan. No silence claim without it.",
            amir: "Name the local pressure sensor + PWM path for this zone. Fail-closed default stays.",
          }
        : {
          // Muscle package only — options come from research knowledge; fallbacks stay in-lane
          mara: "Decide command path: Sheath FM wake → local valve sequence only (no chassis brain). Document fail-closed when carrier drops.",
          kai: "Pick a bladder/sleeve material band from soft-pneumatic research (e.g. Shore A10–30 silicone vs braided McKibben) as a design target — not a measured claim.",
          elena: "Choose topology fork: per-joint micro-compressor vs zone compressor + isolation valves; reject shared single trunk unless multi-redundant.",
          felix: "Budget joint compressor electrical draw and EMI against passive-node wake — still body-side, not Sheath LTO.",
          rina: "Run COTS survey class (mini diaphragm compressors + valves + fittings) into a 3-column shortlist with datasheet links — no invented MPNs.",
          leo: "Pick actuator morphology from research: McKibben vs bellows vs Pneunet; design physical air-yield path for trauma contact.",
          sophia: "If acoustic preservation is claimed: define mic-safe measurement plan at the joint (later empirical) — no silence claim without a protocol.",
          amir: "Choose control fork: open-loop timed pulses vs local pressure loop vs local force/position impedance — state fail-closed valve default.",
        }
      : stardustOnly
      ? {
          mara: "Map chassis I/O across material gap only (acoustic / optical / magnetic) — no copper return into AI core.",
          kai: "Name soft-touch elastomer Shore A grade + PVDF glove film COTS for first limb coupon.",
          elena: "Freeze joint-local micro-compressor envelope (size, flow, duty) per articulation zone — no central air trunk.",
          felix: "Budget micro-node wake + local compressor draw; document capacitive apportionment discharge path.",
          rina: "Name COTS mini-compressor + proportional valve + silicone bladder suppliers and lead times.",
          leo: "Soft-touch yield protocol under unexpected resistance / crush — air compliance, not software limit only.",
          sophia: "Specify tactile acoustic-return SNR and encoding so glove pressure never needs copper into Sheath.",
          amir: "Define FM wake band for passive micro-nodes: fail-closed when carrier absent; no autonomous chassis brain.",
        }
      : intake.targetSystem === "sensory" ||
          intake.category === "sensor" ||
          intake.category === "electronics"
        ? {
            // Sensory / wearable / edge electronics — not Sheath mold or limb pneumatics
            mara: "Prove fail-closed session / Safety Gate under forced over-limit cloud command (protocol → then coupon).",
            kai: "If skin/soft contact: lock strap Shore band + biocompatible material note; else N/A for air-path sensors.",
            elena: "Freeze module envelope + duty (session minutes vs continuous baseline) on the critical wear path.",
            amir: "Lock control interface numbers: bus, bandwidth Hz, closed-loop abort sensors, fail-off latency.",
            sophia: "Lock modality + sample-rate table + edge DSP block; keep classifier claims screening-only.",
            leo: "Document contact safety (electrode current caps / non-contact air path) under unexpected use.",
            rina: "Name distributor shortlist or explicit custom stack; attach vendor datasheet before BOM lock.",
            felix: "Close voltage/current/bus/EMI budget including stim or heater rails vs quiet sense paths.",
          }
        : {
            mara: "Add system interface diagram and one high-leverage experiment before expanding scope.",
            kai: "Attach datasheet grade + Shore/modulus/temp; shortlist 2 alternates.",
            elena: "List envelope, loads, and duty cycle numbers on the critical load path.",
            amir: "State control interface, bandwidth, and sensors for closed-loop use.",
            sophia: "Name modality, sample rate, and edge DSP path.",
            leo: "Specify compliance (Shore / yield) and contact safety under unexpected resistance.",
            rina: "Confirm distributor, MOQ, and lead time or name COTS alternate.",
            felix: "Specify voltage, current, bus, and EMI constraints.",
          };

  const next: string[] = [];
  const patched = scores.map((s) => {
    let required = s.requiredNext.filter((r) => !isAlreadyLocked(r, text));
    // Drop Sheath A1 / mind-house actions that leaked into a body test
    if (stardustOnly) {
      required = required.filter(
        (r) =>
          !/a1 envelope|freeze a1|litz turns|lto cell|sovereign-core|sheath envelope|fm command authentication|hardened core-side parser|elastomer collar|model a1/i.test(
            r,
          ),
      );
    }
    // Pneumatics-only: drop soft-touch gloves / micro-node FM defaults that are other pillars
    if (stardustOnly && isPneumaticsFocus(intake, text)) {
      required = required.filter(
        (r) =>
          !/soft-touch elastomer|pvdf glove|tactile acoustic-return|fm wake band for passive micro-nodes|alphawolf/i.test(
            r,
          ),
      );
    }
    // Gaps only — offerings live in researchOptions / evaluation.offerings
    required = required.filter((r) => !/research option/i.test(r));
    if (required.length === 0 && s.score < 90) {
      const fallback = defaultsByExpert[s.expertId];
      if (fallback && !isAlreadyLocked(fallback, text)) required = [fallback];
    }
    if (s.score < 75 && required.length === 0) {
      required = locked
        ? [`${s.shortTitle}: prove design anchor on coupon / first article (spec already locked).`]
        : [`Raise ${s.shortTitle} evidence: add measurable numbers for this domain.`];
    }
    for (const r of required) next.push(r);
    return { ...s, requiredNext: required };
  });

  if (sheathOnly) {
    if (locked) {
      next.push(
        "Design anchors locked — remaining work is coupon / first-article prove-out, not re-specifying Shore or COTS.",
      );
      next.push(
        "Keep follow-on work inside Sheath envelope — limb micro-pneumatics are a separate Stardust/chassis test.",
      );
    } else {
      next.push(
        "Keep follow-on work inside Sheath envelope — limb micro-pneumatics are a separate Stardust/chassis test.",
      );
    }
  } else if (stardustOnly) {
    next.push(
      "Keep follow-on work inside Stardust body scope — Sheath isolation / A1 mold / FM auth is a separate mind-house test.",
    );
  }

  const nextActions = [...new Set(next)].slice(0, 10);
  return { scores: patched, nextActions };
}

/**
 * Safety blockers are scope-aware.
 * Sheath isolation / FM auth only apply to mind-house packages — not because body text mentions the air-gap interface.
 */
function safetyBlockers(text: string, sheathOnly: boolean, stardustOnly: boolean): string[] {
  const b: string[] = [];

  // Universal: positive hardwire claim into the core (not "must not hardwire…")
  if (
    claimsPositive(text, [
      "hardwire copper into",
      "copper mind bus",
      "wired into the ai core",
      "uses copper into the core",
      "hardwired into the core",
    ])
  ) {
    b.push(
      "Hardwire / copper path into AI core claimed — isolation law violation (reject-level for mind↔body).",
    );
  }

  if (stardustOnly) {
    // Body architecture safety: central industrial air trunk undercuts vascular resilience
    if (
      claimsPositive(text, [
        "central industrial air trunk",
        "single central compressor",
        "shop air only",
        "central compressor trunk",
      ])
    ) {
      b.push(
        "Central air trunk / shop-air dependency fights Stardust vascular resilience (joint-local micro-compressors required).",
      );
    }
    return b;
  }

  if (sheathOnly) {
    // Electrical isolation untested on hardware
    if (
      !hasAny(text, [
        "fault injection pass",
        "first-article isolation pass",
        "copper path verified open",
        "isolation test passed",
      ])
    ) {
      b.push(
        "Untested electrical isolation assumption — no first-article fault-injection proof that chassis→core copper path is absent under stress",
      );
    }
    // FM auth open
    if (
      hasAny(text, ["fm command", "fm carrier", "command carrier"]) &&
      (hasAny(text, ["fm command auth (open", "status: open", "not claimed secure"]) ||
        !hasAny(text, ["authenticated command", "signed frame", "rolling code verified"]))
    ) {
      b.push(
        "FM command auth OPEN — induction/command path into sovereign plane not authenticated; external coil near flare is in-path",
      );
    }
    // Absolute malware claim still present as a positive claim (not "do not claim …")
    if (
      claimsPositive(text, [
        "malware cannot traverse a photon",
        "physically impossible for chassis-level malware",
        "it is physically impossible for chassis-level malware",
      ])
    ) {
      b.push(
        "Overclaim: absolute data malware non-path on optical/acoustic — only electrical non-path is earned until core parsers are hardened",
      );
    }
  }
  return b;
}

export function evaluateProduct(intake: ProductIntake): LabEvaluation {
  const text = blob(intake);
  const sourcing = scoreSourcing(intake);
  const empirical = scoreEmpirical(intake, text);
  const stardustOnly = isStardustOnlyScope(intake, text);
  const sheathOnly = isSheathOnlyScope(intake, text);
  const panel = primaryExperts(intake.category, intake.targetSystem, sheathOnly);

  let specialistScores: SpecialistScore[] = panel.map((id) => {
    const expert = EXPERTS.find((e) => e.id === id)!;
    const raw = EVALUATORS[id](intake, text, sourcing);
    // Cap score by sourcing completeness — not by fake empirical 100
    const capped = clamp(raw.score * (0.55 + (sourcing / 100) * 0.45));
    return {
      expertId: id,
      expertName: roleLabel(id, expert.shortTitle),
      shortTitle: expert.shortTitle,
      score: capped,
      confidence: confidenceFrom(capped, sourcing, id),
      pass: capped >= 60 && sourcing >= 35,
      findings: raw.findings,
      risks: raw.risks,
      requiredNext: raw.requiredNext,
    };
  });

  // Specialists offer research-library options (curated knowledge), not empty checklists only
  specialistScores = attachResearchOptions(specialistScores, intake, text);

  const ensured = ensureSolutions(intake, text, specialistScores, sheathOnly, stardustOnly);
  specialistScores = ensured.scores;

  const prescribed = attachPrescriptions(
    specialistScores,
    intake,
    text,
    stardustOnly,
    sheathOnly,
  );
  specialistScores = prescribed.scores;

  // Foreman law: under 95% = three options (never "doesn't work" alone)
  specialistScores = attachPrescriptions(
    specialistScores,
    intake,
    text,
    stardustOnly,
    sheathOnly,
  );
  const panelPrescription = buildPanelPrescription(specialistScores);

  // FM auth + hardened parsers as required next when sheath mind-house only
  const nextActions = [...ensured.nextActions];
  if (sheathOnly && !stardustOnly) {
    if (!hasAny(text, ["authenticated command", "signed frame", "rolling code"])) {
      nextActions.unshift(
        "Specify FM command authentication, rate limits, and fail-closed behavior for unauthenticated carriers (including external coil at flare).",
      );
    }
    if (!hasAny(text, ["hardened parser", "optical protocol audited", "dsp fail-closed"])) {
      nextActions.unshift(
        "Hardened core-side parsers for optical + acoustic frames before any absolute data-malware claim.",
      );
    }
  }

  let weightSum = 0;
  let scoreSum = 0;
  for (const s of specialistScores) {
    const w = WEIGHTS[s.expertId] ?? 1;
    weightSum += w;
    scoreSum += s.score * w;
  }
  let overall = weightSum ? scoreSum / weightSum : 0;

  if (sourcing < 45) overall = Math.min(overall, 55 + sourcing * 0.2);
  if (sourcing < 30) overall = Math.min(overall, 42);
  // Empirical 0 cannot secretly boost fit
  if (empirical < 10) {
    /* fit stays architecture-only — no penalty spam, just honest axes */
  }
  overall = clamp(overall);

  // Design-target Closure (multi-gate corner/grid sweep) — not empirical, not sourcing
  let closureNote: string | undefined;
  let closurePass: boolean | undefined;
  let closureCornersPass: number | undefined;
  let closureCornersTotal: number | undefined;
  if (sheathOnly && hasAny(text, ["power budget", "scavenge rate", "numeric ranges (closure"])) {
    const cl = checkClosure(SHEATH_A1_POWER_TARGETS, SHEATH_A1_POWER_GATES);
    const closedGates = cl.gates.filter((g) => g.closed).length;
    closureCornersPass = closedGates;
    closureCornersTotal = cl.gates.length;
    closurePass = cl.safetyOpen.length === 0; // safety gates must all close; design stretch may remain open
    const failLines = cl.gates
      .filter((g) => !g.closed)
      .flatMap((g) =>
        g.failingCorners.slice(0, 2).map((f) => {
          const pairs = Object.entries(f)
            .map(([k, v]) => `${k}=${Number(v.toFixed(3))}`)
            .join(", ");
          return `${g.gateId} FAILS at ${pairs} (${g.sweepMode})`;
        }),
      );
    closureNote = [
      cl.summary,
      ...cl.gates.map(
        (g) =>
          `${g.closed ? "CLOSED" : "OPEN"} ${g.label} · ${g.passed}/${g.evaluated} · ${g.severity} · ${g.requirement}`,
      ),
      ...failLines,
    ].join("\n");
    if (cl.safetyOpen.length) {
      nextActions.unshift(
        `Power Closure SAFETY open: ${cl.safetyOpen.join(", ")} — fix ranges until every safety gate passes all corners/grid points.`,
      );
    }
    if (cl.designOpen.length) {
      nextActions.push(
        `Power Closure design open: ${cl.designOpen.join(", ")} — optional for PROCEED-PAPER; required for full Closure % on stretch goals.`,
      );
    }
  }

  // Inheritance: foreign phase labels in phase-specific titles (e.g. "P3" under P4 test)
  const phaseMatch = intake.partNumber.match(/P(\d+)/i) || intake.name.match(/\bP(\d+)\b/i);
  const phase = phaseMatch ? `P${phaseMatch[1]}` : "P?";
  const phaseReport: PhaseReport = {
    phase,
    mpn: intake.partNumber,
    category: intake.category,
    blocks: [
      {
        key: "powerBudget",
        title: text.includes("power budget (a1")
          ? "Power budget (A1 design targets)"
          : text.match(/power budget \([^)]*p\d/i)?.[0] ?? "Power budget",
        body: text.slice(0, 2000),
        phaseSpecific: false, // A1 shared lock — not phase-authored body
      },
      {
        key: "phaseClaim",
        title: "Phase claim",
        body: intake.useCase.slice(0, 800),
        phaseSpecific: true,
      },
    ],
    panel: Object.fromEntries(
      specialistScores.map((s) => [s.shortTitle, s.score]),
    ),
  };
  const inh = checkInheritance(phaseReport, []);
  // Only foreign-phase-label in titles of power budget (shared lock titled P3 under P4)
  for (const f of inh.findings) {
    if (f.code === "foreign-phase-label") {
      nextActions.unshift(f.detail);
    }
  }

  const blockers = [
    ...safetyBlockers(text, sheathOnly, stardustOnly),
    ...specialistScores.flatMap((s) => s.risks).filter(Boolean),
  ];
  // Safety closure failures are safety blockers (design stretch open is not)
  if (closurePass === false && closureNote?.includes("SAFETY OPEN")) {
    blockers.unshift(
      `Power budget Closure SAFETY failed — design does not close against survival gates at all corners (${closureCornersPass}/${closureCornersTotal} gates closed)`,
    );
  }
  for (const f of inh.blockers) {
    if (f.code === "foreign-phase-label") {
      blockers.push(`Inheritance: ${f.detail}`);
    }
  }
  const uniqueBlockers = [...new Set(blockers)].slice(0, 12);
  // Gaps only — never mix specialist offerings into required-next
  const uniqueNext = [...new Set(nextActions)]
    .filter((a) => !/research option|evaluate research/i.test(a))
    .slice(0, 12);

  const offerings = buildOfferings(specialistScores);

  const { verdict, rule } = verdictFrom(overall, sourcing, empirical, uniqueBlockers);

  const scopeNote = sheathOnly
    ? " [Sheath-only scope]"
    : stardustOnly
      ? " [Stardust-only scope]"
      : "";
  const holdWhy = sheathOnly
    ? "Safety blockers open and/or package incomplete — do not treat isolation as proven."
    : stardustOnly
      ? "Chassis package incomplete and/or fit under proceed line — body not first-article proven; Sheath isolation is a separate test."
      : "Safety blockers open and/or package incomplete.";
  const prescribeNote =
    overall < VERDICT_THRESHOLDS.mustPrescribeBelow
      ? " Panel must leave three options (under 95% law) — not a dead end."
      : "";
  const summary =
    verdict === "proceed-validated"
      ? `${intake.name || "Part"} PROCEED-VALIDATED at ${overall}% fit (sourcing ${sourcing}% · empirical ${empirical}%)${scopeNote}. Package + measured support clear the gate.`
      : verdict === "proceed-paper"
        ? `${intake.name || "Part"} PROCEED-PAPER at ${overall}% fit (sourcing ${sourcing}% · empirical ${empirical}%)${scopeNote}. Architecture package complete; coupons/first-article still open.`
        : verdict === "caution"
          ? `${intake.name || "Part"} is ${overall}% fit (sourcing ${sourcing}% · empirical ${empirical}%)${scopeNote}. Below bar — use panel WORKING PATH + ALTERNATE.${prescribeNote}`
          : verdict === "hold"
            ? `${intake.name || "Part"} HOLD at ${overall}% (sourcing ${sourcing}% · empirical ${empirical}%)${scopeNote}. ${holdWhy}${prescribeNote}`
            : `${intake.name || "Part"} rejected at ${overall}%. Do not BOM primary as written — panel ALTERNATE paths are required.${prescribeNote}`;

  return {
    id: uid(),
    createdAt: Date.now(),
    intake: { ...intake, claims: { ...intake.claims } },
    specialistScores,
    offerings,
    panelPrescription,
    overallPercent: overall,
    evidencePercent: sourcing,
    sourcingPercent: sourcing,
    empiricalPercent: empirical,
    verdict,
    verdictRule: rule,
    summary,
    blockers: uniqueBlockers,
    nextActions: uniqueNext,
    engineNote:
      "Product Lab gate: scores your package (fit / sourcing / empirical / closure). Separate section — Specialist offerings — lists design forks from the lab research library. Instant and local (no live model call). Live multi-agent prose stays on Intelligence → Research + Conductor.",
    panelNote:
      "Foreman law: under 95% a role MUST return three options that can still ship. Never score-and-shrug. Not a human sign-off.",
    closureNote,
    closurePass,
    closureCornersPass,
    closureCornersTotal,
  };
}
