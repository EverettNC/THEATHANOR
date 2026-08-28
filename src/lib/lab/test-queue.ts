import {
  FAMILY_LABEL,
  PRODUCT_CATALOG,
  getCatalogEntry,
  type CatalogFamily,
} from "./product-catalog";
import { recordLabRun } from "./record-lab-run";
import type { LabEvaluation } from "./types";

export type DeskJobId = string;

export type DeskJob = {
  id: DeskJobId;
  label: string;
  family: CatalogFamily;
};

export const TEST_QUEUE: DeskJob[] = PRODUCT_CATALOG.map((e) => ({
  id: e.id,
  label: e.label,
  family: e.family,
}));

export { FAMILY_LABEL };

export function runDeskJob(
  id: DeskJobId,
  notes: "full" | "compact" | "none" = "full",
): LabEvaluation {
  const entry = getCatalogEntry(id);
  if (!entry) throw new Error(`Unknown desk job: ${id}`);
  return recordLabRun(entry.run(), notes);
}

export function catalogIdFromPartNumber(partNumber: string): DeskJobId | null {
  const raw = (partNumber || "").trim();
  if (!raw) return null;
  const mpn = raw.toUpperCase();
  const sheath = mpn.match(/^SHEATH-A1-P([1-4])$/);
  if (sheath) return `sheath-p${sheath[1]}`;
  if (mpn.startsWith("STARDUST-FA-")) return "stardust-fa-arm-l";
  if (mpn === "QEJC-01" || mpn.startsWith("QEJC")) return "qejc-01";
  if (mpn.startsWith("SYS-")) {
    const id = `sys-${mpn.replace(/^SYS-/, "").toLowerCase().replace(/_/g, "-")}`;
    return PRODUCT_CATALOG.some((e) => e.id === id) ? id : id;
  }
  const star = mpn.match(/^STARDUST-(.+)$/);
  if (star) return `stardust-${star[1].toLowerCase()}`;
  const id = raw.toLowerCase();
  return PRODUCT_CATALOG.some((e) => e.id === id) ? id : null;
}

/** Unique catalog products already on the trail. Repeats do not count twice. */
export function stampedCatalogIds(history: LabEvaluation[]): Set<DeskJobId> {
  const seen = new Set<DeskJobId>();
  for (const ev of history) {
    const id = catalogIdFromPartNumber(ev.intake.partNumber);
    if (id) seen.add(id);
  }
  return seen;
}

export function nextQueuedJob(done: Iterable<DeskJobId>): DeskJob | null {
  const seen = new Set(done);
  return TEST_QUEUE.find((j) => !seen.has(j.id)) ?? null;
}

export function nextSolutionJob(done: Iterable<DeskJobId>): DeskJob | null {
  const seen = new Set(done);
  return TEST_QUEUE.find((j) => j.family === "solution" && !seen.has(j.id)) ?? null;
}
