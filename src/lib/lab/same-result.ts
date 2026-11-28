/**
 * The Central Lab crew re-scores products on a timer. A re-score of the same inputs
 * returns the same evaluation; filing it again adds no evidence and, with history capped
 * at 200, pushes real runs off the trail. A run is filed only when it differs from the
 * last one on file for that product. Pure: no store, no browser.
 */

type Comparable = {
  overallPercent: number;
  verdict: string;
  empiricalPercent?: number;
  evidencePercent?: number;
};

export function sameResult(prev: Comparable | null | undefined, next: Comparable): boolean {
  if (!prev) return false;
  return (
    prev.overallPercent === next.overallPercent &&
    prev.verdict === next.verdict &&
    (prev.empiricalPercent ?? prev.evidencePercent ?? 0) ===
      (next.empiricalPercent ?? next.evidencePercent ?? 0)
  );
}
