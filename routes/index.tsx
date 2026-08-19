import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/layout/shell";
import { ResultsBoard } from "@/components/results-board";
import { BUILD_ONE_LINE, BUY_LIST, MAKE_LIST } from "@/lib/lab/first-article";
import { QEJC_COUNSEL, QEJC_ONE_BREATH } from "@/lib/lab/blueprint";
import { QEJC_SKU } from "@/lib/lab/qejc";
import { useProductLab } from "@/lib/lab/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const purgeDemoTrash = useProductLab((s) => s.purgeDemoTrash);
  const purgeProbeNoise = useProductLab((s) => s.purgeProbeNoise);
  const ensureQejc = useProductLab((s) => s.ensureQejc);

  useEffect(() => {
    purgeDemoTrash();
    purgeProbeNoise();
    ensureQejc();
  }, [purgeDemoTrash, purgeProbeNoise, ensureQejc]);

  return (
    <AppShell>
      <div className="fade-rise space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">{QEJC_SKU}</Badge>
            <Badge variant="warn">INTERNAL · K empty</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-4xl">
            Quantum Entangled Joint Compressors
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg md:text-base">
            {QEJC_ONE_BREATH}
          </p>
          <p className="max-w-2xl text-sm text-fg-muted">{BUILD_ONE_LINE}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="min-h-11">
              <Link to="/build">Build</Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/brief">Brief</Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/tests">Results</Link>
            </Button>
          </div>
        </header>

        <section className="grid gap-3 md:grid-cols-2">
          {QEJC_COUNSEL.map((c) => (
            <article
              key={c.id}
              className="rounded-[var(--radius-md)] border border-accent/30 bg-accent-dim/20 p-4"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                {c.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed">{c.line}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-subtle">
              We make
            </p>
            <ul className="mt-3 divide-y divide-border rounded-[var(--radius-md)] border border-border bg-bg-elevated">
              {MAKE_LIST.map((p) => (
                <li key={p.id} className="px-4 py-3">
                  <p className="text-sm font-medium">{p.item}</p>
                  <p className="text-xs text-fg-muted">{p.note}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-subtle">
              We buy
            </p>
            <ul className="mt-3 divide-y divide-border rounded-[var(--radius-md)] border border-border bg-bg-elevated">
              {BUY_LIST.map((p) => (
                <li key={p.id} className="px-4 py-3">
                  <p className="text-sm font-medium">{p.item}</p>
                  <p className="text-xs text-fg-muted">{p.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <ResultsBoard />
      </div>
    </AppShell>
  );
}
