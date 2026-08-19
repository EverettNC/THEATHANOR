import { useEffect, useRef } from "react";
import { loadLabVault, saveLabVault } from "@/lib/lab/vault-server";
import { useProductLab } from "@/lib/lab/store";
import { useLabStore } from "@/lib/research/store";
import type { GrokBot } from "@/lib/grok-team/bots";
import { useGrokTeam, type GrokThread } from "@/lib/grok-team/store";

function parseArr<T>(json: string): T[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

function parseObj(json: string): Record<string, unknown> {
  try {
    const v = JSON.parse(json);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * Hydrate product + research + private Grok team from the server vault, then push back.
 */
export function LabVaultSync() {
  const hydrated = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const products = useProductLab((s) => s.products);
  const tests = useProductLab((s) => s.tests);
  const hydrateProducts = useProductLab((s) => s.hydrateFromVault);

  const sessions = useLabStore((s) => s.sessions);
  const notebook = useLabStore((s) => s.notebook);
  const activeSessionId = useLabStore((s) => s.activeSessionId);
  const hydrateResearch = useLabStore((s) => s.hydrateFromVault);

  const bots = useGrokTeam((s) => s.bots);
  const threads = useGrokTeam((s) => s.threads);
  const activeThreadId = useGrokTeam((s) => s.activeThreadId);
  const hydrateTeam = useGrokTeam((s) => s.hydrateFromVault);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vault = await loadLabVault();
        if (cancelled) return;
        hydrateProducts({
          products: parseArr(vault.productsJson),
          tests: parseArr(vault.testsJson),
        });
        hydrateResearch({
          sessions: parseArr(vault.sessionsJson),
          notebook: parseArr(vault.notebookJson),
          activeSessionId: vault.activeSessionId,
        });
        const team = parseObj(vault.grokTeamJson);
        hydrateTeam({
          bots: Array.isArray(team.bots) ? (team.bots as GrokBot[]) : undefined,
          threads: Array.isArray(team.threads) ? (team.threads as GrokThread[]) : undefined,
          activeThreadId:
            typeof team.activeThreadId === "string" || team.activeThreadId === null
              ? (team.activeThreadId as string | null)
              : undefined,
        });
      } catch (err) {
        console.error("[vault] load failed", err);
      } finally {
        if (!cancelled) {
          setTimeout(() => {
            hydrated.current = true;
          }, 80);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateProducts, hydrateResearch, hydrateTeam]);

  useEffect(() => {
    if (!hydrated.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void saveLabVault({
        data: {
          productsJson: JSON.stringify(products),
          testsJson: JSON.stringify(tests),
          sessionsJson: JSON.stringify(sessions),
          notebookJson: JSON.stringify(notebook),
          grokTeamJson: JSON.stringify({ bots, threads, activeThreadId }),
          activeSessionId,
        },
      }).catch((err) => console.error("[vault] save failed", err));
    }, 400);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [products, tests, sessions, notebook, activeSessionId, bots, threads, activeThreadId]);

  return null;
}
