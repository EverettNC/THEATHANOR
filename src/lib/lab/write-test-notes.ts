/**
 * When specialists finish a Product Lab run, their notes land in the Notebook.
 *
 * Structure (clear for Everett):
 *  1) Run summary — score + trail
 *  2) Specialist offerings — SEPARATE note: what they propose (research library)
 *  3) Per-role score notes — findings / risks / gaps only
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

/** One summary + offerings note + one note per specialist score. */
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

  const offerings =
    ev.offerings ??
    ev.specialistScores
      .filter((s) => (s.researchOptions?.length ?? 0) > 0)
      .map((s) => ({
        expertId: s.expertId,
        role: s.shortTitle,
        items: s.researchOptions ?? [],
      }));

  const engineLine = `**Engine:** ${
    ev.engineNote ??
    "Product Lab gate — scores the package; offerings from research library are separate."
  }`;

  const panelLine = `**Panel:** ${
    ev.panelNote ??
    "Score layer + offerings layer. Offerings are upgrades to consider."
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
    `## Blockers`,
    ev.blockers.length ? ev.blockers.map((b) => `- ${b}`).join("\n") : "- none",
    ``,
    `## Gaps to close (required next)`,
    `Package holes the gate still needs filled — not the same as offerings.`,
    ev.nextActions.length ? ev.nextActions.map((a) => `- ${a}`).join("\n") : "- none",
    ``,
    `## Panel USE THIS`,
    ev.panelPrescription?.length
      ? ev.panelPrescription.map((p) => `- ${p}`).join("\n")
      : "- none — every role cleared 95%",
    ``,
    `## Panel USE THIS (foreman board)`,
    `When fit is under paper, every role must prescribe — education, not a shrug.`,
    (ev.panelPrescription?.length
      ? ev.panelPrescription.map((p) => `- ${p}`).join("\n")
      : ev.specialistScores
          .filter((s) => (s.recommendations?.length ?? 0) > 0)
          .map((s) => `- **${s.shortTitle}** (${s.score}%): ${s.recommendations![0]}`)
          .join("\n")) || "- (none — all roles at paper line or prescriptions missing)",
    ``,
    `## Panel scores`,
    ...ev.specialistScores.map(
      (s) =>
        `- **${s.shortTitle}**: ${s.score}% · conf ${s.confidence}% · ${s.pass ? "pass" : "fail"}`,
    ),
    ``,
    `> Specialist **offerings** (what they propose you update) are in the separate notebook note: **Offerings · ${runN}**.`,
  ].join("\n");

  const trailTag = sub.key.replace(/[^a-z0-9/-]+/gi, "-");
  const firstArticle = ev.intake.partNumber.toUpperCase().startsWith("STARDUST-FA-");
  const entries: NotebookWrite[] = [
    {
      title: firstArticle
        ? `First article ${runN} · ${part} · ${ev.overallPercent}% · ${ev.verdict}`
        : `Run ${runN} · ${part} · ${ev.overallPercent}% · ${ev.verdict}`,
      body: summaryBody,
      tags: [
        "product-lab",
        "test-run",
        "trail",
        ev.verdict,
        "panel-summary",
        sub.family,
        trailTag,
        ...(firstArticle ? ["first-article"] : []),
      ],
    },
  ];

  // ── SEPARATE area: specialist offerings ─────────────────────────────
  const offeringsBody = [
    `# Specialist offerings — ${part}`,
    ``,
    `**Trail run:** ${runN} · ${sub.label}`,
    `**Run id:** \`${ev.id}\``,
    ``,
    `This note is **only** what the role panel is offering you as design forks / upgrades from the lab research library.`,
    `It is **not** the score. It is **not** fake measured data. Pick forks → update the package → re-test the trail.`,
    ``,
    ev.panelPrescription?.length
      ? [
          `## Panel USE THIS`,
          ...ev.panelPrescription.map((p) => `- ${p}`),
          ``,
        ].join("\n")
      : "",
    ``,
    offerings.length === 0
      ? `_No library offerings matched this package. Expand knowledge or run Intelligence Research for live prose._`
      : offerings
          .map((o) =>
            [
              `## ${o.role}`,
              ...o.items.map((item) => `- ${item}`),
              ``,
            ].join("\n"),
          )
          .join("\n"),
  ].join("\n");

  entries.push({
    title: `Offerings · ${runN} · ${sub.label}`,
    body: offeringsBody,
    tags: [
      "product-lab",
      "offerings",
      "trail",
      "research-library",
      sub.family,
      trailTag,
    ],
  });

  // ── Per-role score notes (no offerings mixed in) ────────────────────
  for (const s of ev.specialistScores) {
    const body = [
      `# ${s.shortTitle} — score notes`,
      ``,
      `**Part:** ${part}`,
      `**Trail run:** ${runN} · ${sub.label}`,
      `**Score:** ${s.score}% · **Confidence:** ${s.confidence}% · **Gate:** ${s.pass ? "PASS" : "FAIL"}`,
      `**Run id:** ${ev.id}`,
      ``,
      `Score layer only. Offerings for this role are in **Offerings · ${runN}**.`,
      ``,
      s.workingPath ? `## OPTION 1\n${s.workingPath}\n` : "",
      s.alternate ? `## OPTION 2\n${s.alternate}\n` : "",
      s.third ? `## OPTION 3\n${s.third}\n` : "",
      `## Findings`,
      s.findings.length
        ? s.findings
            .filter((f) => !/^Research option:/i.test(f))
            .map((f) => `- ${f}`)
            .join("\n") || "- (none logged)"
        : "- (none logged)",
      ``,
      `## Risks`,
      s.risks.length ? s.risks.map((r) => `- ${r}`).join("\n") : "- (none)",
      ``,
      `## Gaps to close`,
      s.requiredNext.length
        ? s.requiredNext
            .filter((n) => !/research option/i.test(n))
            .map((n) => `- ${n}`)
            .join("\n") || "- (none)"
        : "- (none)",
      ``,
      `## USE THIS (prescription)`,
      s.recommendations?.length
        ? s.recommendations.map((r) => `- ${r}`).join("\n")
        : "- (role did not leave a prescription — incomplete education)",
    ].join("\n");

    entries.push({
      title: `${s.shortTitle} · score · ${runN} · ${part} · ${s.score}%`,
      body,
      tags: [
        "product-lab",
        "specialist-note",
        "score",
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
