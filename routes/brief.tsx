import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Check, Copy, Play } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ReadButton } from "@/components/read-aloud";
import { QejcCouponRig } from "@/components/qejc-coupon-rig";
import {
  BRIEF_MARK,
  BRIEF_ONE_BREATH,
  BRIEF_SPEAK,
  BRIEF_TITLE,
  BRIEF_WHY,
  DO_NOT_SAY,
  FIRE_BEATS,
  HOLD_LAW,
  READER_NOTES,
  briefMarkdown,
} from "@/lib/lab/brief";
import { QEJC_BLUEPRINT, QEJC_COUNSEL } from "@/lib/lab/blueprint";
import { BUILD_ONE_LINE, K_ACCEPTANCE, K_METRIC, STATIONS } from "@/lib/lab/first-article";
import { copyText, selectAll } from "@/lib/copy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { StationId } from "@/lib/lab/first-article";

export const Route = createFileRoute("/brief")({ component: BriefPage });

const FIRE_TO_STATION: StationId[] = ["click", "click", "click", "mate", "k"];

function BriefPage() {
  const [beat, setBeat] = useState(0);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const current = FIRE_BEATS[beat] ?? FIRE_BEATS[0];
  const md = briefMarkdown();

  async function copy() {
    const ok = await copyText(md);
    if (ok) {
      setCopied(true);
      toast.success("Copied. Paste it where they can read it.");
      window.setTimeout(() => setCopied(false), 2000);
      return;
    }
    selectAll(box.current);
    toast.message("Text is selected. Copy it from the box.");
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Brief</Badge>
            <Badge variant="warn">{BRIEF_MARK}</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-4xl">
            {BRIEF_TITLE}
          </h1>
          <p className="text-base leading-relaxed text-fg md:text-lg">
            {BRIEF_ONE_BREATH}
          </p>
          <p className="text-sm leading-relaxed text-fg-muted md:text-base">
            {BRIEF_WHY}
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {QEJC_COUNSEL.map((c) => (
              <article
                key={c.id}
                className="rounded-[var(--radius-md)] border border-accent/30 bg-accent-dim/20 p-4"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                  For counsel · {c.title}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-fg">{c.line}</p>
              </article>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-11" onClick={() => void copy()}>
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? "Copied" : "Copy brief"}
            </Button>
            <ReadButton
              text={BRIEF_SPEAK}
              label="QEJC brief"
              size="default"
              variant="secondary"
              className="min-h-11"
            />
            <Button asChild variant="ghost" className="min-h-11">
              <Link to="/play">Watch it fire</Link>
            </Button>
          </div>
        </header>

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-tight">
              The text
            </h2>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => void copy()}>
              {copied ? "Copied" : "Copy this"}
            </Button>
          </div>
          <textarea
            ref={box}
            readOnly
            value={md}
            onFocus={(e) => selectAll(e.currentTarget)}
            onClick={(e) => selectAll(e.currentTarget)}
            spellCheck={false}
            aria-label="QEJC brief text"
            className="min-h-[14rem] w-full resize-y rounded-[var(--radius-md)] border border-border bg-bg-elevated px-4 py-3 font-mono text-[13px] leading-relaxed text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          />
          <p className="text-xs text-fg-subtle">
            Tap the box to select it all, then copy. No file. No download.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            How it fires
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-bg-elevated">
            <QejcCouponRig station={FIRE_TO_STATION[beat] ?? "k"} mated={beat >= 3} />
          </div>
          <div className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent-dim/20 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Beat {current.n} of {FIRE_BEATS.length}
            </p>
            <h3 className="mt-2 font-display text-xl font-semibold">{current.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-fg md:text-base">{current.say}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                className="min-h-11"
                onClick={() => setBeat((n) => Math.min(FIRE_BEATS.length - 1, n + 1))}
                disabled={beat >= FIRE_BEATS.length - 1}
              >
                <Play className="h-4 w-4" aria-hidden />
                Next beat
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setBeat(0)}
              >
                Start over
              </Button>
            </div>
          </div>
          <ol className="grid gap-2 sm:grid-cols-5">
            {FIRE_BEATS.map((b, i) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setBeat(i)}
                  className={cn(
                    "flex h-full w-full flex-col rounded-[var(--radius-sm)] border px-3 py-2 text-left",
                    i === beat
                      ? "border-accent/40 bg-accent-dim/40"
                      : "border-border bg-bg-elevated hover:bg-surface/70",
                  )}
                >
                  <span className="font-mono text-[11px] text-fg-subtle">{b.n}</span>
                  <span className="mt-1 text-sm font-medium leading-snug">{b.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Fail-closed
          </h2>
          <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border bg-bg-elevated">
            {HOLD_LAW.map((h) => (
              <li key={h.case} className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_1.2fr]">
                <p className="text-sm font-medium">{h.case}</p>
                <p className="text-sm text-fg-muted">{h.result}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            What it is
          </h2>
          <ol className="grid gap-3 md:grid-cols-2">
            {QEJC_BLUEPRINT.map((b, i) => (
              <li
                key={b.id}
                className="rounded-[var(--radius-md)] border border-border bg-bg-elevated p-4"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                  {String(i + 1).padStart(2, "0")} · {b.title}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-fg">{b.lock}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            K — written before the first click
          </h2>
          <p className="text-sm text-fg-muted">
            {K_METRIC.symbol} is named. Value empty. This rule exists so the first
            coupon cannot become the number by default.
          </p>
          <ul className="space-y-2 rounded-[var(--radius-md)] border border-border bg-bg-elevated p-4 text-sm leading-relaxed">
            <li>
              <span className="font-medium">Protocol.</span>{" "}
              {K_ACCEPTANCE.clicksPerCoupon} clicks. Discard the first{" "}
              {K_ACCEPTANCE.discardFirst}. Median of the rest is the coupon result.
              Scatter is the IQR.
            </li>
            <li>
              <span className="font-medium">First coupon.</span> {K_ACCEPTANCE.firstCoupon}
            </li>
            <li>
              <span className="font-medium">Second coupon.</span> {K_ACCEPTANCE.secondCoupon}
            </li>
            <li>
              <span className="font-medium">Write K when.</span> {K_ACCEPTANCE.writeWhen}
            </li>
            <li>
              <span className="font-medium">Forbidden.</span> {K_ACCEPTANCE.forbidden}
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            How we build it
          </h2>
          <p className="text-sm leading-relaxed text-fg-muted">{BUILD_ONE_LINE}</p>
          <ol className="space-y-2">
            {STATIONS.map((s) => (
              <li key={s.id} className="flex gap-3 text-sm">
                <span className="font-mono text-[11px] text-fg-subtle">{s.n}</span>
                <span>
                  <span className="font-medium">{s.title}.</span>{" "}
                  <span className="text-fg-muted">{s.do}</span>
                </span>
              </li>
            ))}
          </ol>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/build">Open the build traveler</Link>
          </Button>
        </section>

        <section className="rounded-[var(--radius-md)] border border-warn/30 bg-warn/5 p-5">
          <h2 className="font-display text-lg font-semibold">What we will not say</h2>
          <p className="mt-1 text-sm text-warn">
            {K_METRIC.symbol} is named. Value empty. {K_METRIC.law}
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-fg">
            {DO_NOT_SAY.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Reader notes — mine
          </h2>
          <p className="text-sm text-fg-muted">
            Raised on this brief. Closed on this brief.
          </p>
          <ol className="space-y-4">
            {READER_NOTES.map((n) => (
              <li
                key={n.id}
                className="rounded-[var(--radius-md)] border border-border bg-bg-elevated p-4"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                  Raised · {n.id}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-fg">{n.mine}</p>
                <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                  Closed
                </p>
                <p className="mt-1 text-sm leading-relaxed text-fg-muted">{n.closed}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AppShell>
  );
}
