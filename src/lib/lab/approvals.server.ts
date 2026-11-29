/**
 * Everett's approvals, on the record. Only a person approves a design; the lab's
 * evaluator clears on paper and the floor files work, and neither is written here.
 * Every entry says what was approved, who approved it, when, and where it came from.
 * Withdrawing keeps the entry and stamps it, so the record never loses what was said.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export type Approval = {
  id: string;
  product: string;
  what: string;
  by: string;
  at: number;
  source: string;
  withdrawnAt?: number;
  /** "design": Everett approves the design as it stands. "improvement": he approves a
   *  filed improvement into the product's design record, and the lab re-scores it. */
  kind?: "design" | "improvement";
  /** For an improvement: the filed note it came from, and its full text as approved. */
  noteId?: string;
  text?: string;
};

const FILE = join(process.cwd(), "docs/lab/approvals.json");

export async function readApprovals(): Promise<Approval[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Approval[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

async function save(list: Approval[]) {
  await mkdir(dirname(FILE), { recursive: true });
  await writeFile(FILE, `${JSON.stringify(list, null, 2)}\n`, "utf8");
}

export async function approve(
  product: string,
  what: string,
  improvement?: { noteId: string; text: string },
): Promise<Approval> {
  if (!product.trim() || !what.trim()) throw new Error("An approval needs the product and what is approved.");
  const list = await readApprovals();
  if (improvement && list.some((x) => x.noteId === improvement.noteId && !x.withdrawnAt)) {
    throw new Error("That improvement is already approved.");
  }
  const a: Approval = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    product: product.trim(),
    what: what.trim().slice(0, 300),
    by: "Everett",
    at: Date.now(),
    source: "Everett, Test results page",
    kind: improvement ? "improvement" : "design",
    ...(improvement ? { noteId: improvement.noteId, text: improvement.text } : {}),
  };
  await save([...list, a]);
  return a;
}

export async function withdraw(id: string): Promise<Approval> {
  const list = await readApprovals();
  const a = list.find((x) => x.id === id);
  if (!a) throw new Error(`No approval ${id} on the record.`);
  a.withdrawnAt = Date.now();
  await save(list);
  return a;
}
