import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/shell";
import { QejcCouponRig } from "@/components/qejc-coupon-rig";
import {
  BUILD_ONE_LINE,
  BUILD_TITLE,
  BUY_LIST,
  K_METRIC,
  MAKE_LIST,
  STATIONS,
  type StationId,
} from "@/lib/lab/first-article";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/build")({ component: BuildPage });

const KEY = "wr-qejc-build-v1";

function loadDone(): StationId[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StationId[];
  } catch {
    return [];
  }
}

function saveDone(ids: StationId[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}

function BuildPage() {
  const [done, setDone] = useState<StationId[]>([]);
  const [station, setStation] = useState<StationId>("stock");

  useEffect(() => {
    const saved = loadDone();
    setDone(saved);
    const next = STATIONS.find((s) => !saved.includes(s.id));
    setStation(next?.id ?? "k");
  }, []);

  const current = useMemo(
    () => STATIONS.find((s) => s.id === station) ?? STATIONS[0],
    [station],
  );
  const mated = done.includes("mate") || station === "mate" || station === "k";
  const complete = done.length;

  function mark() {
    const next = done.includes(current.id) ? done : [...done, current.id];
    setDone(next);
    saveDone(next);
    const nxt = STATIONS.find((s) => !next.includes(s.id));
    if (nxt) setStation(nxt.id);
  }

  function reset() {
    setDone([]);
    saveDone([]);
    setStation("stock");
  }

  return (
    <AppShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Build</Badge>
            <Badge variant="warn">INTERNAL</Badge>
            <Badge variant="default">{complete} / {STATIONS.length} stations</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-4xl">
            {BUILD_TITLE}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg md:text-base">
            {BUILD_ONE_LINE}
          </p>
          <p className="max-w-2xl text-sm text-fg-muted">
            This is the build. Not a paragraph. Walk the stations. We make every
            part that is the pair. K stays empty until this coupon repeats.
          </p>
        </header>

        <section className="overflow-hidden rounded-[var(--radius-lg)] border border-accent/30 bg-bg-elevated">
          <QejcCouponRig station={station} mated={mated} />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <article className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Station {current.n}
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
              {current.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-fg">{current.do}</p>
            <p className="mt-2 text-sm text-fg-muted">Done means: {current.doneMeans}</p>
            {current.kEmpty && (
              <p className="mt-4 rounded-[var(--radius-sm)] border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">
                {K_METRIC.name} · {K_METRIC.unit}. {K_METRIC.law}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button type="button" className="min-h-11" onClick={mark}>
                {done.includes(current.id) ? "Station already marked" : "Mark station done"}
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/play">Run the five cases</Link>
              </Button>
              <Button type="button" variant="ghost" className="min-h-11" onClick={reset}>
                Reset traveler
              </Button>
            </div>
          </article>

          <ol className="space-y-1">
            {STATIONS.map((s) => {
              const isDone = done.includes(s.id);
              const active = s.id === station;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setStation(s.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-[var(--radius-sm)] border px-3 py-2.5 text-left text-sm",
                      active
                        ? "border-accent/40 bg-accent-dim/40"
                        : "border-transparent hover:bg-surface/70",
                    )}
                  >
                    <span className="font-mono text-[11px] text-fg-subtle">{s.n}</span>
                    <span className={cn("flex-1", isDone && "text-fg-muted")}>{s.title}</span>
                    <span className="text-[11px] uppercase tracking-[0.12em] text-fg-subtle">
                      {isDone ? "done" : active ? "now" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[var(--radius-md)] border border-border bg-bg-elevated p-5">
            <h2 className="font-display text-lg font-semibold">Buy</h2>
            <p className="mt-1 text-sm text-fg-muted">That is the whole buy list.</p>
            <ul className="mt-4 space-y-3">
              {BUY_LIST.map((b) => (
                <li key={b.id}>
                  <p className="text-sm font-medium text-fg">{b.item}</p>
                  <p className="text-sm text-fg-muted">{b.note}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[var(--radius-md)] border border-border bg-bg-elevated p-5">
            <h2 className="font-display text-lg font-semibold">We make</h2>
            <p className="mt-1 text-sm text-fg-muted">Nobody sells these.</p>
            <ul className="mt-4 space-y-3">
              {MAKE_LIST.map((b) => (
                <li key={b.id}>
                  <p className="text-sm font-medium text-fg">{b.item}</p>
                  <p className="text-sm text-fg-muted">{b.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
