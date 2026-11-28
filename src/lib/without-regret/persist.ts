import { createServerFn } from "@tanstack/react-start";
import { dropCanned } from "./canned";
import type { OfficeVault } from "./types";

type Stamped = { id: string; updatedAt?: number; createdAt?: number };

// The watch files rounds straight into the vault file on the server. A browser that
// has not reloaded yet must not write over them, so a save merges with what is on
// disk instead of replacing it. Newest copy of each record wins.
function union<T extends Stamped>(disk: T[], page: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of [...disk, ...page]) {
    const prev = map.get(item.id);
    const t = (x: T) => x.updatedAt ?? x.createdAt ?? 0;
    if (!prev || t(item) >= t(prev)) map.set(item.id, item);
  }
  return [...map.values()].sort((a, b) => (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0));
}

export const saveOfficeVault = createServerFn({ method: "POST" })
  .validator((input: OfficeVault) => {
    if (!input || !Array.isArray(input.products)) {
      throw new Error("Vault required.");
    }
    return input;
  })
  .handler(async ({ data }) => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const file = path.join(process.cwd(), "docs/without-regret/lab-vault.json");
    const disk = JSON.parse(await fs.readFile(file, "utf8")) as OfficeVault;
    const merged = dropCanned({
      version: Math.max(disk.version, data.version),
      updatedAt: Math.max(disk.updatedAt, data.updatedAt),
      products: union(disk.products, data.products),
      tests: union(disk.tests, data.tests),
      sessions: union(disk.sessions, data.sessions),
      notebook: union(disk.notebook, data.notebook),
      activeSessionId: data.activeSessionId ?? disk.activeSessionId,
    });
    await fs.writeFile(file, `${JSON.stringify(merged, null, 2)}\n`, "utf8");
    return { ok: true as const, updatedAt: merged.updatedAt };
  });
