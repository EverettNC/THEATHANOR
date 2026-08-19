import { createServerFn } from "@tanstack/react-start";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Lab vault — durable project storage on the app server filesystem.
 * Survives preview restarts and is part of the workspace (not browser-only).
 */
const VAULT_PATH = join(process.cwd(), "data", "lab-vault.json");

/** JSON-serializable vault payload */
export type LabVault = {
  version: 1;
  updatedAt: number;
  productsJson: string;
  testsJson: string;
  sessionsJson: string;
  notebookJson: string;
  grokTeamJson: string;
  activeSessionId: string | null;
};

const emptyVault = (): LabVault => ({
  version: 1,
  updatedAt: Date.now(),
  productsJson: "[]",
  testsJson: "[]",
  sessionsJson: "[]",
  notebookJson: "[]",
  grokTeamJson: "{}",
  activeSessionId: null,
});

function fromDisk(parsed: Record<string, unknown>): LabVault {
  if (Array.isArray(parsed.products)) {
    return {
      version: 1,
      updatedAt: Number(parsed.updatedAt) || Date.now(),
      productsJson: JSON.stringify(parsed.products),
      testsJson: JSON.stringify(parsed.tests ?? []),
      sessionsJson: JSON.stringify(parsed.sessions ?? []),
      notebookJson: JSON.stringify(parsed.notebook ?? []),
      grokTeamJson: JSON.stringify(parsed.grokTeam ?? {}),
      activeSessionId: (parsed.activeSessionId as string | null) ?? null,
    };
  }
  return {
    version: 1,
    updatedAt: Number(parsed.updatedAt) || Date.now(),
    productsJson: String(parsed.productsJson ?? "[]"),
    testsJson: String(parsed.testsJson ?? "[]"),
    sessionsJson: String(parsed.sessionsJson ?? "[]"),
    notebookJson: String(parsed.notebookJson ?? "[]"),
    grokTeamJson: String(parsed.grokTeamJson ?? JSON.stringify(parsed.grokTeam ?? {})),
    activeSessionId: (parsed.activeSessionId as string | null) ?? null,
  };
}

export const loadLabVault = createServerFn({ method: "GET" }).handler(
  async (): Promise<LabVault> => {
    try {
      const raw = await readFile(VAULT_PATH, "utf8");
      return fromDisk(JSON.parse(raw) as Record<string, unknown>);
    } catch {
      return emptyVault();
    }
  },
);

export const saveLabVault = createServerFn({ method: "POST" })
  .validator(
    (input: {
      productsJson?: string;
      testsJson?: string;
      sessionsJson?: string;
      notebookJson?: string;
      grokTeamJson?: string;
      activeSessionId?: string | null;
    }) => ({
      productsJson: typeof input?.productsJson === "string" ? input.productsJson : undefined,
      testsJson: typeof input?.testsJson === "string" ? input.testsJson : undefined,
      sessionsJson: typeof input?.sessionsJson === "string" ? input.sessionsJson : undefined,
      notebookJson: typeof input?.notebookJson === "string" ? input.notebookJson : undefined,
      grokTeamJson: typeof input?.grokTeamJson === "string" ? input.grokTeamJson : undefined,
      activeSessionId:
        input?.activeSessionId === null || typeof input?.activeSessionId === "string"
          ? input.activeSessionId
          : undefined,
    }),
  )
  .handler(async ({ data }): Promise<{ ok: true; updatedAt: number }> => {
    let current = emptyVault();
    try {
      const raw = await readFile(VAULT_PATH, "utf8");
      current = fromDisk(JSON.parse(raw) as Record<string, unknown>);
    } catch {
      /* new */
    }

    const next: LabVault = {
      version: 1,
      updatedAt: Date.now(),
      productsJson: data.productsJson ?? current.productsJson,
      testsJson: data.testsJson ?? current.testsJson,
      sessionsJson: data.sessionsJson ?? current.sessionsJson,
      notebookJson: data.notebookJson ?? current.notebookJson,
      grokTeamJson: data.grokTeamJson ?? current.grokTeamJson,
      activeSessionId:
        data.activeSessionId !== undefined ? data.activeSessionId : current.activeSessionId,
    };

    let grokTeam: unknown = {};
    try {
      grokTeam = JSON.parse(next.grokTeamJson || "{}");
    } catch {
      grokTeam = {};
    }

    const disk = {
      version: 1 as const,
      updatedAt: next.updatedAt,
      products: JSON.parse(next.productsJson || "[]"),
      tests: JSON.parse(next.testsJson || "[]"),
      sessions: JSON.parse(next.sessionsJson || "[]"),
      notebook: JSON.parse(next.notebookJson || "[]"),
      grokTeam,
      activeSessionId: next.activeSessionId,
    };

    await mkdir(dirname(VAULT_PATH), { recursive: true });
    await writeFile(VAULT_PATH, JSON.stringify(disk, null, 2), "utf8");
    return { ok: true, updatedAt: next.updatedAt };
  });
