/**
 * Product Lab test trail — ordered audit of architecture-gate runs.
 * Not research theater: each run is a timestamped score against a subject lane.
 */

import type { LabEvaluation, Verdict } from "./types";

export type TrailFamily = "stardust" | "sheath" | "integration" | "lab";

export interface TrailSubjectInfo {
  key: string;
  label: string;
  family: TrailFamily;
}

/** Classify a run into a stable trail subject lane. */
export function subjectFromEvaluation(ev: LabEvaluation): TrailSubjectInfo {
  if (ev.trailSubject && ev.trailSubjectLabel && ev.trailFamily) {
    return {
      key: ev.trailSubject,
      label: ev.trailSubjectLabel,
      family: ev.trailFamily,
    };
  }
  return subjectFromIntake(ev.intake.partNumber, ev.intake.name, ev.intake.targetSystem);
}

export function subjectFromIntake(
  partNumber: string,
  name: string,
  targetSystem: string,
): TrailSubjectInfo {
  const mpn = (partNumber || "").trim().toUpperCase();
  const nm = (name || "").toLowerCase();

  // Stardust pillars / full matrix
  if (mpn.startsWith("SYS-")) {
    const slug = mpn.replace(/^SYS-/, "").toLowerCase();
    return {
      key: `lab/sys-${slug}`,
      label: name.trim() || `Solution · ${slug}`,
      family: "lab",
    };
  }

  if (mpn.startsWith("STARDUST-") || /\bstardust\b/i.test(name) || targetSystem === "stardust" || targetSystem === "pneumatics") {
    if (mpn.startsWith("STARDUST-FA-") || /\bfirst article\b/i.test(name)) {
      return {
        key: "stardust/fa-arm-l",
        label: "First article · Left-arm zone",
        family: "stardust",
      };
    }
    const focus = mpn.startsWith("STARDUST-")
      ? mpn.replace(/^STARDUST-/, "").toLowerCase()
      : nm.includes("micro-node")
        ? "micro-nodes"
        : nm.includes("pneumatic")
          ? "pneumatics"
          : nm.includes("soft-touch") || nm.includes("soft touch")
            ? "soft-touch"
            : nm.includes("tactile")
              ? "tactile"
              : "full";
    const labels: Record<string, string> = {
      full: "Stardust · Full matrix",
      "micro-nodes": "Stardust · Micro-nodes",
      pneumatics: "Stardust · Micro-pneumatics",
      "soft-touch": "Stardust · Soft-touch",
      tactile: "Stardust · Tactile return",
    };
    return {
      key: `stardust/${focus}`,
      label: labels[focus] ?? `Stardust · ${focus}`,
      family: "stardust",
    };
  }

  // Sheath A1 phases
  if (
    mpn.startsWith("SHEATH") ||
    /\bconnective sheath\b/i.test(name) ||
    targetSystem === "sheath"
  ) {
    const phase =
      mpn.match(/P([1-4])/i)?.[1] ??
      name.match(/\bP([1-4])\b/i)?.[1] ??
      "a1";
    return {
      key: `sheath/p${phase}`.replace("/pa1", "/a1"),
      label: phase === "a1" ? "Sheath · Model A1" : `Sheath · P${phase}`,
      family: "sheath",
    };
  }

  // Sensory equipment — keep separate trail lanes so tests don't pile under one bucket
  if (/pulse tether|aw-pulse-tether/i.test(name) || mpn.includes("AW-PULSE")) {
    return {
      key: "lab/alphawolf-pulse-tether",
      label: "Lab · AlphaWolf Pulse Tether",
      family: "lab",
    };
  }
  if (/opensmell|mq-135|mq135|os-voc/i.test(name) || mpn.includes("OS-VOC")) {
    return {
      key: "lab/opensmell-voc",
      label: "Lab · OpenSmell VOC",
      family: "lab",
    };
  }
  if (mpn.startsWith("INT-")) {
    const tid = mpn.replace(/^INT-/, "").toLowerCase();
    return {
      key: `integration/${tid}`,
      label: name.trim() || `Integration ${tid.toUpperCase()}`,
      family: "integration",
    };
  }

  if (mpn.startsWith("COTS-")) {
    const slug = mpn.replace(/^COTS-/, "").toLowerCase();
    return { key: `lab/cots-${slug}`, label: name.trim() || `COTS · ${slug}`, family: "lab" };
  }

  if (mpn.startsWith("EDGE-") || targetSystem === "sensory" || /alphawolf|cochlea|opensmell/i.test(name)) {
    const slug = mpn.replace(/^EDGE-/, "").toLowerCase() || "sensory";
    return { key: `lab/edge-${slug}`, label: name.trim() || "Lab · Sensory edge", family: "lab" };
  }

  if (mpn.startsWith("SW-")) {
    const slug = mpn.replace(/^SW-/, "").toLowerCase();
    return { key: `lab/sw-${slug}`, label: name.trim() || `Software · ${slug}`, family: "lab" };
  }

  if (targetSystem === "scavenge") {
    return { key: "lab/scavenge", label: name.trim() || "Lab · Kinetic scavenge", family: "lab" };
  }
  if (targetSystem === "chassis" || /integration|marriage/i.test(name)) {
    return { key: "integration/general", label: "Integration", family: "integration" };
  }

  const slug =
    mpn.replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() ||
    name
      .slice(0, 40)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") ||
    "unnamed";
  return { key: `lab/${slug}`, label: name.trim() || "Lab · freeform", family: "lab" };
}

/** Stamp trail lineage onto a fresh evaluation before persist. */
export function stampTrail(
  ev: LabEvaluation,
  history: LabEvaluation[],
  nextRunNumber: number,
): LabEvaluation {
  const subject = subjectFromEvaluation(ev);
  // history is newest-first; find most recent prior on same subject
  const prior = history.find((h) => subjectFromEvaluation(h).key === subject.key);
  const fitDelta =
    prior != null ? ev.overallPercent - prior.overallPercent : undefined;

  return {
    ...ev,
    trailRunNumber: nextRunNumber,
    trailSubject: subject.key,
    trailSubjectLabel: subject.label,
    trailFamily: subject.family,
    trailPriorId: prior?.id,
    trailPriorFit: prior?.overallPercent,
    trailPriorVerdict: prior?.verdict,
    trailFitDelta: fitDelta,
  };
}

export function trailChronological(history: LabEvaluation[]): LabEvaluation[] {
  return [...history].sort((a, b) => {
    const na = a.trailRunNumber ?? a.createdAt;
    const nb = b.trailRunNumber ?? b.createdAt;
    if (na !== nb) return na - nb;
    return a.createdAt - b.createdAt;
  });
}

export function trailBySubject(history: LabEvaluation[]): Map<string, LabEvaluation[]> {
  const map = new Map<string, LabEvaluation[]>();
  for (const ev of trailChronological(history)) {
    const { key } = subjectFromEvaluation(ev);
    const list = map.get(key) ?? [];
    list.push(ev);
    map.set(key, list);
  }
  return map;
}

export function formatFitDelta(delta: number | undefined): string {
  if (delta == null || Number.isNaN(delta)) return "—";
  if (delta === 0) return "0";
  return delta > 0 ? `+${delta}` : `${delta}`;
}

export function verdictShort(v: Verdict): string {
  return v.toUpperCase();
}

/** Full markdown export of the trail — Everett's offline audit copy. */
export function exportTrailMarkdown(history: LabEvaluation[]): string {
  const chrono = trailChronological(history);
  const bySubject = trailBySubject(history);
  const lines: string[] = [
    `# THE ATHANOR · Product Lab Test Trail`,
    ``,
    `Exported: ${new Date().toISOString()}`,
    `Runs: ${chrono.length}`,
    ``,
    `Product Lab architecture gate (local, instant). Role options from research library. Sourcing ≠ empirical. Live prose = Research + Conductor.`,
    ``,
    `## Chronological log`,
    ``,
  ];

  for (const ev of chrono) {
    const sub = subjectFromEvaluation(ev);
    const n = ev.trailRunNumber ?? "—";
    const sourcing = ev.sourcingPercent ?? ev.evidencePercent;
    const empirical = ev.empiricalPercent ?? 0;
    const delta = formatFitDelta(ev.trailFitDelta);
    lines.push(
      `### Run #${n} · ${sub.label}`,
      ``,
      `- **When:** ${new Date(ev.createdAt).toISOString()}`,
      `- **Id:** \`${ev.id}\``,
      `- **MPN:** ${ev.intake.partNumber || "—"}`,
      `- **Fit:** ${ev.overallPercent}% · **Sourcing:** ${sourcing}% · **Empirical:** ${empirical}%`,
      `- **Verdict:** ${verdictShort(ev.verdict)}`,
      `- **vs prior same subject:** ${delta}${
        ev.trailPriorVerdict ? ` (was ${verdictShort(ev.trailPriorVerdict)} @ ${ev.trailPriorFit}%)` : " (first in lane)"
      }`,
      `- **Blockers:** ${ev.blockers.length ? ev.blockers.join("; ") : "none"}`,
      `- **Summary:** ${ev.summary}`,
      ``,
      `Required next:`,
      ...(ev.nextActions.length
        ? ev.nextActions.map((a) => `  - ${a}`)
        : ["  - (none)"]),
      ``,
    );
  }

  lines.push(`## Subject lanes (progression)`, ``);
  for (const [key, runs] of bySubject) {
    const label = subjectFromEvaluation(runs[0]!).label;
    lines.push(`### ${label} (\`${key}\`)`, ``);
    for (const ev of runs) {
      const n = ev.trailRunNumber ?? "—";
      const delta = formatFitDelta(ev.trailFitDelta);
      lines.push(
        `- #${n} · ${new Date(ev.createdAt).toISOString().slice(0, 16)} · **${ev.overallPercent}%** ${verdictShort(ev.verdict)} · Δ ${delta}`,
      );
    }
    lines.push(``);
  }

  return lines.join("\n");
}
