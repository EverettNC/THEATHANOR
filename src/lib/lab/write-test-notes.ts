/**
 * When specialists finish a Product Lab run, their notes land in the Notebook.
 * That is the notebook’s job — their log of the test, not Everett’s freeform diary
 * (he can still add manual notes).
 *
 * Prefer calling this AFTER store.addEvaluation so trail run # / Δ are stamped.
 */

import type { LabEvaluation } from "./types";
import type { ExpertId } from "@/lib/research/experts";
import { CATEGORY_LABELS, TARGET_LABELS, VERDICT_THRESHOLDS } from "./types";
import { formatFitDelta, subjectFromEvaluation } from "./trail";

export interface NotebookWrite {
  title: string;
  body: string;
  tags: string[];
  expertId?: ExpertId;
}

/** One summary note + one note per specialist who scored. */
export function buildTestNotebookEntries(ev: LabEvaluation): NotebookWrite[] {
  const part = ev.intake.name.trim() || "Unnamed part";
  const when = new Date(ev.createdAt).toISOString();
  const cat = CATEGORY_LABELS[ev.intake.category] ?? ev.intake.category;
  const target = TARGET_LABELS[ev.intake.targetSystem] ?? ev.intake.targetSystem;
  const sourcing = ev.sourcingPercent ?? ev.evidencePercent;
  const empirical = ev.empiricalPercent ?? 0;
  const sub = subjectFromEvaluation(ev);
  const runN = ev.trailRunNumber != null ? `#${ev.trailRunNumber}` : "—";
  const delta = formatFitDelta(ev.trailFitDelta);
  const priorLine =
    ev.trailPriorFit != null
      ? `${ev.trailPriorFit}% ${ev.trailPriorVerdict ?? "?"} → ${ev.overallPercent}% ${ev.verdict} (Δ ${delta} pp)`
      : `first run in lane · ${ev.overallPercent}% ${ev.verdict}`;

  const engineLine = `**Engine:** ${
    ev.engineNote ??
    "Product Lab architecture gate — instant, local. Scores the package; research options from lab knowledge library. Live prose = Research + Conductor."
  }`;

  const panelLine = `**Panel:** ${
    ev.panelNote ??
    "Role panel scores each domain and offers research-library options — not human sign-off, not a live model consult."
  }`;

  const summaryBody = [
    `# Product Lab test — ${part}`,
    ``,
    engineLine,
    panelLine,
    ``,
    `## Trail`,
    `**Run:** ${runN} · **Id:** \`${ev.id}\``,
    `**Subject:** ${sub.label} (\`${sub.key}\`) · family ${sub.family}`,
    `**Progression:** ${priorLine}`,
    ``,
    `**When:** ${when}`,
    `**Vendor:** ${ev.intake.vendor || "—"} · **MPN:** ${ev.intake.partNumber || "—"}`,
    `**Category:** ${cat}`,
    `**Target system:** ${target}`,
    `**Fit:** ${ev.overallPercent}% · **Sourcing:** ${sourcing}% · **Empirical:** ${empirical}% · **Verdict:** ${ev.verdict.toUpperCase()}`,
    `**Verdict rule:** ${ev.verdictRule ?? `PROCEED if fit≥${VERDICT_THRESHOLDS.proceedMinOverall} and sourcing≥${VERDICT_THRESHOLDS.proceedMinSourcing} and no safety blockers.`}`,
    ev.closureNote
      ? `**Closure:** ${ev.closurePass ? "PASS" : "FAIL"} — ${ev.closureNote.split("\n")[0]}`
      : "",
    ``,
    `## Summary`,
    ev.summary,
    ``,
    ...(ev.closureNote
      ? [`## Design-target Closure`, ev.closureNote, ``]
      : []),
    ``,
    `## Use case`,
    ev.intake.useCase || "—",
    ``,
    `## Specs`,
    ev.intake.specs || "—",
    ``,
    `## Blockers`,
    ev.blockers.length ? ev.blockers.map((b) => `- ${b}`).join("\n") : "- none",
    ``,
    `## Required next`,
    ev.nextActions.length ? ev.nextActions.map((a) => `- ${a}`).join("\n") : "- none",
    ``,
    `## Panel scores (synthetic role rubrics)`,
    ...ev.specialistScores.map(
      (s) =>
        `- **${s.expertName}** (${s.shortTitle}): ${s.score}% fit · conf ${s.confidence}% · ${s.pass ? "pass" : "fail"}`,
    ),
    ``,
    `## Research options offered (from lab knowledge library)`,
    `Not invented measurements. Design forks grounded in curated research entries.`,
    ...ev.specialistScores.flatMap((s) => {
      const opts = s.researchOptions ?? [];
      if (!opts.length) return [] as string[];
      return [
        ``,
        `### ${s.shortTitle}`,
        ...opts.map((o) => `- ${o}`),
      ];
    }),
    ev.specialistScores.every((s) => !(s.researchOptions && s.researchOptions.length))
      ? `- (no library hits for this package — expand knowledge or run Intelligence Research)`
      : "",
  ].join("\n");

  const trailTag = sub.key.replace(/[^a-z0-9/-]+/gi, "-");
  const entries: NotebookWrite[] = [
    {
      title: `Run ${runN} · ${part} · ${ev.overallPercent}% · ${ev.verdict}`,
      body: summaryBody,
      tags: [
        "product-lab",
        "test-run",
        "trail",
        ev.verdict,
        "panel-summary",
        "synthetic-rubric",
        sub.family,
        trailTag,
      ],
    },
  ];

  for (const s of ev.specialistScores) {
    const body = [
      `# ${s.expertName} — synthetic rubric notes`,
      ``,
      `**Not a human expert sign-off.** Local architecture gate only.`,
      ``,
      `**Part:** ${part}`,
      `**Trail run:** ${runN} · ${sub.label}`,
      `**Domain:** ${s.shortTitle}`,
      `**Score:** ${s.score}% · **Confidence:** ${s.confidence}% · **Gate:** ${s.pass ? "PASS" : "FAIL"}`,
      `**Run id:** ${ev.id}`,
      ``,
      `## Findings`,
      s.findings.length ? s.findings.map((f) => `- ${f}`).join("\n") : "- (none logged)",
      ``,
      `## Risks`,
      s.risks.length ? s.risks.map((r) => `- ${r}`).join("\n") : "- (none)",
      ``,
      `## Required next`,
      s.requiredNext.length ? s.requiredNext.map((n) => `- ${n}`).join("\n") : "- (none)",
      ``,
      `## Research options (lab knowledge)`,
      s.researchOptions?.length
        ? s.researchOptions.map((o) => `- ${o}`).join("\n")
        : "- (none matched for this domain)",
    ].join("\n");

    entries.push({
      title: `${s.shortTitle} · ${part} · ${s.score}%`,
      body,
      tags: [
        "product-lab",
        "specialist-note",
        "synthetic-rubric",
        "trail",
        s.expertId,
        ev.verdict,
        sub.family,
      ],
      expertId: s.expertId,
    });
  }

  return entries;
}
