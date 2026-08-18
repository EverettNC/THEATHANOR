import { STARDUST_FIRST_ARTICLE } from "@/lib/stardust/architecture";
import type { FirstArticleRecord } from "./first-article";
import type { LabEvaluation } from "./types";

export function firstArticleSpeechText(): string {
  const fa = STARDUST_FIRST_ARTICLE;
  return [
    `${fa.name}. ${fa.role} ${fa.honesty}`,
    ...fa.locked.map((row) => `${row.slot}. ${row.use}. Alternate. ${row.alt}`),
    `Survey. ${fa.survey.join(". ")}`,
    `Still open. ${fa.stillOpen.join(". ")}`,
  ].join(" ");
}

export function evaluationToSpeechText(ev: LabEvaluation): string {
  const sourcing = ev.sourcingPercent ?? ev.evidencePercent;
  return [
    `${ev.intake.name}.`,
    ev.trailRunNumber != null ? `Trail run ${ev.trailRunNumber}.` : "",
    `Verdict ${ev.verdict}. Fit ${ev.overallPercent} percent. Sourcing ${sourcing} percent. Empirical ${ev.empiricalPercent ?? 0} percent.`,
    ev.summary,
    ev.panelPrescription?.length ? `Use this. ${ev.panelPrescription.join(". ")}` : "",
    ev.nextActions.length ? `Gaps to close. ${ev.nextActions.join(". ")}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function centralLabSpeechText(lock: FirstArticleRecord | null): string {
  return [
    "You are in the central lab. This is the Product Lab desk. Robotics first.",
    lock
      ? `First article is locked. ${lock.label}. Trail ${lock.trailRunNumber ?? "unnumbered"}. ${lock.fit} percent ${lock.verdict}.`
      : "No first article locked yet. Build one is the left-arm zone.",
    firstArticleSpeechText(),
  ].join(" ");
}
