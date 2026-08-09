/**
 * When specialists finish a Product Lab run, their notes land in the Notebook.
 * That is the notebook’s job — their log of the test, not Everett’s freeform diary
 * (he can still add manual notes).
 */

import type { LabEvaluation } from "./types";
import type { ExpertId } from "@/lib/research/experts";
import { CATEGORY_LABELS, TARGET_LABELS, VERDICT_THRESHOLDS } from "./types";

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

  const engineLine = `**Engine:** ${
    ev.engineNote ??
    "Architecture gate (local rules) · not a live NVIDIA/xAI call · instant by design."
  }`;

  const panelLine = `**Panel:** ${
    ev.panelNote ??
    "SYNTHETIC — role rubrics only, not named human experts."
  }`;

  const summaryBody = [
    `# Product Lab test — ${part}`,
    ``,
    engineLine,
    panelLine,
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
  ].join("\n");

  const entries: NotebookWrite[] = [
    {
      title: `Test · ${part} · ${ev.overallPercent}% · ${ev.verdict}`,
      body: summaryBody,
      tags: ["product-lab", "test-run", ev.verdict, "panel-summary", "synthetic-rubric"],
    },
  ];

  for (const s of ev.specialistScores) {
    const body = [
      `# ${s.expertName} — synthetic rubric notes`,
      ``,
      `**Not a human expert sign-off.** Local architecture gate only.`,
      ``,
      `**Part:** ${part}`,
      `**Domain:** ${s.shortTitle}`,
      `**Score:** ${s.score}% · **Confidence:** ${s.confidence}% · **Gate:** ${s.pass ? "PASS" : "FAIL"}`,
      `**Run:** ${ev.id}`,
      ``,
      `## Findings`,
      s.findings.length ? s.findings.map((f) => `- ${f}`).join("\n") : "- (none logged)",
      ``,
      `## Risks`,
      s.risks.length ? s.risks.map((r) => `- ${r}`).join("\n") : "- (none)",
      ``,
      `## Required next`,
      s.requiredNext.length ? s.requiredNext.map((n) => `- ${n}`).join("\n") : "- (none)",
    ].join("\n");

    entries.push({
      title: `${s.shortTitle} · ${part} · ${s.score}%`,
      body,
      tags: ["product-lab", "specialist-note", "synthetic-rubric", s.expertId, ev.verdict],
      expertId: s.expertId,
    });
  }

  return entries;
}
