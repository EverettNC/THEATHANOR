/**
 * The lab scores a product's written design record. A crew member's improvement sits in
 * the notebook as a proposal and changes nothing until Everett approves it into the
 * design. Once approved, its text joins the product's record, marked as his approval,
 * and the product is scored again by the same evaluator. Withdrawn approvals drop out.
 */

import type { CatalogEntry } from "./product-catalog";
import { evaluateProduct } from "./evaluate";
import type { LabEvaluation } from "./types";
import type { Approval } from "./approvals.server";

export function approvedImprovements(productId: string, approvals: Approval[]): Approval[] {
  return approvals.filter((a) => a.kind === "improvement" && a.product === productId && !a.withdrawnAt && a.text);
}

export function scoreWithApproved(entry: CatalogEntry, approvals: Approval[]): LabEvaluation {
  const ev = entry.run();
  const add = approvedImprovements(entry.id, approvals);
  if (!add.length) return ev;
  const specs = [
    ev.intake.specs,
    ...add.map((a) => `Approved into the design by ${a.by}, ${new Date(a.at).toISOString().slice(0, 10)}:\n${a.text}`),
  ].join("\n");
  return evaluateProduct({ ...ev.intake, specs });
}
