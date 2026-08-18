/**
 * The one article the lab builds: left-arm zone pneumatics.
 * Locks USE THIS forks. Does not invent MPNs or coupon numbers.
 */

import { STARDUST_FIRST_ARTICLE, STARDUST_META } from "@/lib/stardust/architecture";
import { evaluateProduct } from "./evaluate";
import { recordLabRun } from "./record-lab-run";
import { useProductLabStore } from "./store";
import type { LabEvaluation, ProductIntake, Verdict } from "./types";

export const FIRST_ARTICLE_PART = STARDUST_FIRST_ARTICLE.partNumber;

export type FirstArticleRecord = {
  id: string;
  label: string;
  partNumber: string;
  builtAt: number;
  trailRunId: string;
  trailRunNumber?: number;
  fit: number;
  verdict: Verdict;
};

export function isFirstArticle(ev: Pick<LabEvaluation, "intake">): boolean {
  return ev.intake.partNumber.toUpperCase() === FIRST_ARTICLE_PART;
}

export function intakeFromFirstArticle(): ProductIntake {
  const fa = STARDUST_FIRST_ARTICLE;
  const specs = [
    "## SCOPE LOCK",
    "STARDUST-ONLY FIRST ARTICLE. One left-arm zone. Not Sheath. Not the full chassis.",
    `${STARDUST_META.name} · ${fa.zoneLabel}.`,
    fa.honesty,
    "",
    "## Locked forks (architecture / class — not measured)",
    ...fa.locked.map((row) => `- ${row.slot}: ${row.use} (alt: ${row.alt})`),
    "",
    "## COTS survey (no MPN)",
    ...fa.survey.map((line) => `- ${line}`),
    "",
    "## Still open",
    ...fa.stillOpen.map((line) => `- ${line}`),
    "",
    "## Must not",
    "- Central industrial air trunk",
    "- Muscle on Sheath LTO",
    "- Copper return into the mind house",
    "- Invented bar / L/min / force to raise the score",
  ].join("\n");

  return {
    name: fa.name,
    vendor: "Christman · THE ATHANOR · COTS class survey",
    partNumber: fa.partNumber,
    category: "micro-compressor",
    targetSystem: "pneumatics",
    useCase: [
      "SCOPE: STARDUST ONLY. Build one left-arm zone first article.",
      fa.role,
      "Zone compressor + isolation valves + McKibben Shore A20–A30 + local pressure loop.",
      "Fail-closed on carrier drop. Body-side rail. Fire-for-mm duty.",
      "Do not score Sheath isolation as the product under test.",
    ].join(" "),
    specs,
    datasheetNote:
      "First-article class survey. Datasheets required before BOM. No locked MPN. Empirical 0.",
    claims: {
      cotsAvailable: true,
      datasheetInHand: false,
      traumaAwareCompliance: true,
      decentralizedFriendly: true,
      offlineEdgeOk: true,
      isolationSafe: true,
    },
  };
}

export function evaluateFirstArticle(): LabEvaluation {
  return evaluateProduct(intakeFromFirstArticle());
}

/** User-click only. Stamps trail, notebook, and the first-article lock. */
export function stampFirstArticle(): LabEvaluation {
  const stamped = recordLabRun(evaluateFirstArticle());
  useProductLabStore.getState().lockFirstArticle(stamped);
  return stamped;
}
