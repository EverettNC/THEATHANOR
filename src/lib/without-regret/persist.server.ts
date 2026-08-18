import { createServerFn } from "@tanstack/react-start";
import type { OfficeVault } from "./types";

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
    await fs.writeFile(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    return { ok: true as const, updatedAt: data.updatedAt };
  });
