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

export async function approve(product: string, what: string): Promise<Approval> {
  if (!product.trim() || !what.trim()) throw new Error("An approval needs the product and what is approved.");
  const list = await readApprovals();
  const a: Approval = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    product: product.trim(),
    what: what.trim().slice(0, 300),
    by: "Everett",
    at: Date.now(),
    source: "Everett, Test results page",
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
