/**
 * Duty is on the moment the desk mounts.
 * Every cycle: test the product, then all five go out together.
 * Live notes clock them. Dark files once. Tests do not clock.
 */

import { useEffect, useState } from "react";
import { runOfficeRegimentWave } from "./office-research.server";
import { runOfficeProductTest } from "./office-test";
import { saveOfficeVault } from "./persist.server";
import {
  CREW_BAR,
  countUnderBar,
  fitOf,
  nextUnderBarProduct,
  type RegimentTick,
} from "./regiment";
import { useOfficeVault } from "./vault";

const NEXT_PRODUCT_MS = 20_000;
const IDLE_MS = 45_000;

function flushVault() {
  const snap = useOfficeVault.getState().snapshot();
  void saveOfficeVault({ data: snap }).catch(() => {
    /* locker write is best-effort; zustand already kept it */
  });
}

export function useOfficeRegiment() {
  const DUTY_PAUSED = true; // tab freeze. Vault stays. Turn back on when Everett says.
  if (DUTY_PAUSED) {
    return { last: null, error: null, open: countUnderBar(), onDuty: false as const };
  }

  const [last, setLast] = useState<RegimentTick | null>(null);
  const [error, setError] = useState<string | null>(null);
  const open = countUnderBar();

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    let busy = false;
    let timer: number | undefined;
    const tried = new Set<string>();
    const darkFiled = new Set<string>();

    const schedule = (ms: number) => {
      if (cancelled) return;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void job();
      }, ms);
    };

    const job = async () => {
      if (busy || cancelled) return;
      busy = true;
      try {
        let product = nextUnderBarProduct(tried);
        if (!product) {
          tried.clear();
          product = nextUnderBarProduct(tried);
        }
        if (!product) {
          if (!cancelled) {
            setLast((prev) =>
              prev
                ? { ...prev, note: "Nothing under 95. Still on duty." }
                : prev,
            );
          }
          schedule(IDLE_MS);
          return;
        }

        const rec = runOfficeProductTest(product);
        useOfficeVault.getState().fileProductTest(rec);
        const fit = fitOf(rec) ?? 0;
        const underBar = fit < CREW_BAR;

        if (!underBar) {
          tried.add(product.id);
          flushVault();
          if (!cancelled) {
            setLast({
              at: Date.now(),
              productId: product.id,
              sku: product.sku,
              name: product.name,
              fit,
              underBar: false,
              options: rec.recommendations?.length ?? 0,
              live: false,
              dark: false,
              liveCount: 0,
              names: "Vesper, Canon, Quill, Forge, Warden",
              note: `${product.sku} at the bar. All five still on duty.`,
            });
            setError(null);
          }
          schedule(NEXT_PRODUCT_MS);
          return;
        }

        const wave = await runOfficeRegimentWave({
          data: {
            sku: product.sku,
            name: product.name,
            description: product.description,
            fit,
            openIssues: rec.openIssues ?? [],
          },
        });
        if (cancelled) return;

        const liveTurns = wave.turns.filter((t) => t.live);
        const firstDark = wave.turns.filter((t) => !t.live && !darkFiled.has(t.memberId));
        for (const t of wave.turns) {
          if (t.live) darkFiled.delete(t.memberId);
          else darkFiled.add(t.memberId);
        }
        if (liveTurns.length) {
          useOfficeVault.getState().fileOfficeTurns(
            `${product.sku} · ${product.name} · Fit ${fit}% · regiment`,
            liveTurns.map((t) => ({
              memberId: t.memberId,
              memberName: t.memberName,
              content: t.content,
            })),
          );
        }
        for (const t of firstDark) {
          useOfficeVault.getState().fileOfficeTurn(
            `${product.sku} · ${product.name} · Fit ${fit}% · line dark`,
            {
              memberId: t.memberId,
              memberName: t.memberName,
              content: t.content,
              live: false,
            },
          );
        }
        flushVault();
        tried.add(product.id);

        const liveN = wave.turns.filter((t) => t.live).length;
        const darkN = wave.turns.length - liveN;
        const options = wave.turns.reduce((n, t) => n + (t.options?.length ?? 0), 0);

        if (!cancelled) {
          setLast({
            at: Date.now(),
            productId: product.id,
            sku: product.sku,
            name: product.name,
            fit,
            underBar: true,
            options,
            live: liveN > 0,
            dark: darkN > 0,
            liveCount: liveN,
            names: "Vesper, Canon, Quill, Forge, Warden",
            note:
              liveN > 0
                ? `Vesper, Canon, Quill, Forge, Warden. 5 filed. ${liveN} live.`
                : "Vesper, Canon, Quill, Forge, Warden. Line dark. Not faking the clock.",
          });
          setError(null);
        }
        schedule(NEXT_PRODUCT_MS);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Regiment missed.");
        }
        schedule(NEXT_PRODUCT_MS);
      } finally {
        busy = false;
      }
    };

    void job();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return { last, error, open, onDuty: true as const };
}
