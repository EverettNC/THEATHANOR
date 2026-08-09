/**
 * Product Lab gate extensions — Closure + Inheritance.
 *
 * Mechanical, local, instant. No model call.
 *
 * CLOSURE: do declared design targets satisfy declared gates at every
 * corner (or grid) of their ranges?
 *
 * INHERITANCE: is this phase report evaluating THIS phase, or carrying
 * a prior phase's blocks/scores forward?
 *
 * Corner sweeps are exact for monotone gate expressions. For non-monotone
 * gates set gridSteps > 2. sweepMode is always recorded.
 */

export interface TargetRange {
  id: string;
  label: string;
  min: number;
  max: number;
  unit: string;
  basis?: "datasheet" | "design-target" | "measured";
}

export type Corner = Record<string, number>;

export interface ClosureGate {
  id: string;
  label: string;
  severity: "safety" | "design";
  test: (c: Corner) => boolean;
  requirement: string;
  gridSteps?: number;
}

export interface GateResult {
  gateId: string;
  label: string;
  severity: "safety" | "design";
  requirement: string;
  sweepMode: "corners" | `grid-${number}`;
  evaluated: number;
  passed: number;
  failingCorners: Corner[];
  closed: boolean;
}

export interface ClosureResult {
  gates: GateResult[];
  closurePct: number;
  safetyOpen: string[];
  designOpen: string[];
  summary: string;
}

function axisValues(r: TargetRange, steps: number): number[] {
  if (r.min === r.max) return [r.min];
  if (steps <= 2) return [r.min, r.max];
  const out: number[] = [];
  for (let i = 0; i < steps; i++) {
    out.push(r.min + ((r.max - r.min) * i) / (steps - 1));
  }
  return out;
}

function cartesian(ranges: TargetRange[], steps: number): Corner[] {
  let acc: Corner[] = [{}];
  for (const r of ranges) {
    const next: Corner[] = [];
    for (const partial of acc) {
      for (const v of axisValues(r, steps)) {
        next.push({ ...partial, [r.id]: v });
      }
    }
    acc = next;
  }
  return acc;
}

export function checkClosure(ranges: TargetRange[], gates: ClosureGate[]): ClosureResult {
  const results: GateResult[] = gates.map((g) => {
    const steps = g.gridSteps && g.gridSteps > 2 ? g.gridSteps : 2;
    const pts = cartesian(ranges, steps);
    const failing: Corner[] = [];
    let passed = 0;

    for (const c of pts) {
      let ok: boolean;
      try {
        ok = g.test(c);
      } catch {
        ok = false;
      }
      if (ok) passed++;
      else if (failing.length < 12) failing.push(c);
    }

    return {
      gateId: g.id,
      label: g.label,
      severity: g.severity,
      requirement: g.requirement,
      sweepMode: steps <= 2 ? "corners" : (`grid-${steps}` as const),
      evaluated: pts.length,
      passed,
      failingCorners: failing,
      closed: passed === pts.length,
    };
  });

  const safetyOpen = results
    .filter((r) => !r.closed && r.severity === "safety")
    .map((r) => r.gateId);
  const designOpen = results
    .filter((r) => !r.closed && r.severity === "design")
    .map((r) => r.gateId);
  const closed = results.filter((r) => r.closed).length;
  const closurePct =
    results.length === 0 ? 0 : Math.round((100 * closed) / results.length);

  return {
    gates: results,
    closurePct,
    safetyOpen,
    designOpen,
    summary:
      results.length === 0
        ? "Closure: no gates declared — targets unverifiable, treat as 0%."
        : `Closure: ${closed}/${results.length} gates closed (${closurePct}%)` +
          (safetyOpen.length ? ` · SAFETY OPEN: ${safetyOpen.join(", ")}` : "") +
          (designOpen.length ? ` · design open: ${designOpen.join(", ")}` : ""),
  };
}

// ---- Inheritance ----

export interface PhaseBlock {
  key: string;
  title: string;
  body: string;
  phaseSpecific: boolean;
}

export interface PhaseReport {
  phase: string;
  mpn: string;
  category: string;
  blocks: PhaseBlock[];
  panel: Record<string, number>;
}

export interface InheritanceFinding {
  code:
    | "foreign-phase-label"
    | "verbatim-phase-specific-block"
    | "identical-panel-vector"
    | "dropped-rubric"
    | "category-rubric-mismatch";
  severity: "blocker" | "warning";
  detail: string;
}

export interface InheritanceResult {
  findings: InheritanceFinding[];
  blockers: InheritanceFinding[];
  evaluatedAgainst: string[];
  summary: string;
}

const PHASE_TOKEN = /\bP(\d+)\b/g;

function normalize(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export const REQUIRED_RUBRICS: Array<{ match: RegExp; rubric: string; why: string }> = [
  {
    match: /soft[- ]touch|actuat|gesture|compliant|micro[- ]?movement|litz|flare.*coil|coil.*elastomer/i,
    rubric: "Soft Robotics",
    why: "phase claims compliant motion or coils in flexing elastomer",
  },
  {
    match: /elastomer|silicone|mold|shore/i,
    rubric: "Plastics",
    why: "phase depends on elastomer properties",
  },
  {
    match: /litz|induction|coil|scaveng|battery|lto|power/i,
    rubric: "Electronics",
    why: "phase depends on power electronics",
  },
  {
    match: /trauma|crush|impact|flex|kinetic/i,
    rubric: "Mechanics",
    why: "phase depends on mechanical yield",
  },
];

export function checkInheritance(
  current: PhaseReport,
  priors: PhaseReport[],
): InheritanceResult {
  const findings: InheritanceFinding[] = [];

  for (const b of current.blocks) {
    const hay = `${b.title} ${b.body}`;
    const tokens = new Set<string>();
    for (const m of hay.matchAll(PHASE_TOKEN)) tokens.add(`P${m[1]}`);
    tokens.delete(current.phase);
    // Shared A1 lock may mention other phases only if not foreign-labeling the block title
    if (tokens.size > 0 && /\bP\d+\b/.test(b.title) && !b.title.includes(current.phase)) {
      findings.push({
        code: "foreign-phase-label",
        severity: "blocker",
        detail: `block "${b.title}" (key=${b.key}) references ${[...tokens].join(", ")} while under test as ${current.phase}`,
      });
    }
  }

  for (const prior of priors) {
    const priorByKey = new Map(prior.blocks.map((b) => [b.key, b]));
    for (const b of current.blocks) {
      if (!b.phaseSpecific) continue;
      const p = priorByKey.get(b.key);
      if (!p) continue;
      if (hash(normalize(b.body)) === hash(normalize(p.body))) {
        findings.push({
          code: "verbatim-phase-specific-block",
          severity: "blocker",
          detail: `phase-specific block "${b.title}" (key=${b.key}) is byte-identical to ${prior.phase} — inherited, not authored for ${current.phase}`,
        });
      }
    }
  }

  for (const prior of priors) {
    const shared = Object.keys(current.panel).filter((k) => k in prior.panel);
    if (shared.length === 0) continue;
    const identical = shared.every((k) => current.panel[k] === prior.panel[k]);
    if (identical && shared.length >= 3) {
      findings.push({
        code: "identical-panel-vector",
        severity: "blocker",
        detail: `panel scores identical to ${prior.phase} across all ${shared.length} shared rubrics (${shared.join(", ")}) — rubric did not re-evaluate this phase`,
      });
    }
  }

  const priorRubrics = new Set<string>();
  for (const p of priors) for (const k of Object.keys(p.panel)) priorRubrics.add(k);
  for (const r of priorRubrics) {
    if (!(r in current.panel)) {
      findings.push({
        code: "dropped-rubric",
        severity: "warning",
        detail: `rubric "${r}" scored in a prior phase is absent here — state the exclusion or restore it`,
      });
    }
  }

  const subject = [
    current.category,
    ...current.blocks.map((b) => `${b.title} ${b.body}`),
  ].join(" ");
  for (const req of REQUIRED_RUBRICS) {
    if (req.match.test(subject) && !(req.rubric in current.panel)) {
      findings.push({
        code: "category-rubric-mismatch",
        severity: "blocker",
        detail: `"${req.rubric}" rubric is required (${req.why}) but is not in the panel`,
      });
    }
  }

  const blockers = findings.filter((f) => f.severity === "blocker");
  return {
    findings,
    blockers,
    evaluatedAgainst: priors.map((p) => p.phase),
    summary:
      findings.length === 0
        ? `Inheritance: clean against ${priors.map((p) => p.phase).join(", ") || "no priors"}`
        : `Inheritance: ${blockers.length} blocker(s), ${findings.length - blockers.length} warning(s)`,
  };
}
