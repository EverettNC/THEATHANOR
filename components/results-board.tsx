import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useProductLab } from "@/lib/lab/store";
import { isQejc } from "@/lib/lab/qejc";
import type { ProtocolRun } from "@/lib/lab/repeat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DESIGN_LOCK } from "@/lib/lab/design-lock";
import { useProbe } from "@/lib/lab/probe-store";
import { cn } from "@/lib/utils";

const LAW_KEY = "wr-qejc-protocol-v1";

function loadLaw(): ProtocolRun | null {
  try {
    const raw = localStorage.getItem(LAW_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ProtocolRun;
  } catch {
    return null;
  }
}

function verdict(status: string) {
  if (status === "pass") return { label: "Pass", cls: "text-accent" };
  if (status === "fail") return { label: "Fail", cls: "text-danger" };
  if (status === "conditional") return { label: "Hold", cls: "text-warn" };
  return { label: status, cls: "text-fg-muted" };
}

export function ResultsBoard() {
  const products = useProductLab((s) => s.products);
  const tests = useProductLab((s) => s.tests);
  const [law, setLaw] = useState<ProtocolRun | null>(null);

  useEffect(() => {
    setLaw(loadLaw());
    const on = () => setLaw(loadLaw());
    window.addEventListener("focus", on);
    return () => window.removeEventListener("focus", on);
  }, [tests.length]);

  const running = useProbe((s) => s.running);
  const lastTitle = useProbe((s) => s.lastTitle);
  const ticks = useProbe((s) => s.ticks);
  const qejc = products.find((p) => isQejc(p));
  const filed = tests
    .filter((t) => !qejc || t.productId === qejc.id)
    .filter((t) => !t.title.startsWith("Probe") && t.leadExpertName !== "Probe")
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 6);

  const lawHeld = Boolean(law?.holds && (law.total ?? 0) > 0);
  const lawRan = Boolean(law && law.total > 0);

  return (
    <section className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-subtle">
            Results
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">
            Can you ship it?
          </h2>
        </div>
        <Button asChild variant="outline" className="min-h-11">
          <Link to="/tests">Open all results</Link>
        </Button>
      </div>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <li className="rounded-[var(--radius-md)] border border-border bg-bg p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
            Probe
          </p>
          <p className={cn("mt-2 font-display text-2xl font-semibold", running ? "text-accent" : "text-fg-muted")}>
            {running ? "On" : "Sitting"}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {running
              ? lastTitle
                ? `${lastTitle} · ${ticks} ticks`
                : "Walking the queue."
              : "Start Probe. Software only."}
            <br />
            {DESIGN_LOCK.id} · frozen
          </p>
        </li>
        <li className="rounded-[var(--radius-md)] border border-border bg-bg p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
            Law (sim)
          </p>
          <p
            className={cn(
              "mt-2 font-display text-2xl font-semibold",
              lawHeld ? "text-accent" : lawRan ? "text-danger" : "text-fg-muted",
            )}
          >
            {lawHeld ? "Held" : lawRan ? "Broke" : "Not run"}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {lawRan ? `${law!.passed}/${law!.total} cases. Not metal.` : "Run the seven cases on Tests."}
          </p>
        </li>
        <li className="rounded-[var(--radius-md)] border border-border bg-bg p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
            First article
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-warn">Not passed</p>
          <p className="mt-1 text-xs text-fg-muted">No coupon. Nothing you can hold.</p>
        </li>
        <li className="rounded-[var(--radius-md)] border border-border bg-bg p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
            K
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-fg-muted">Empty</p>
          <p className="mt-1 text-xs text-fg-muted">Two coupons must overlap before a number is written.</p>
        </li>
      </ol>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
          Latest filings
        </p>
        {filed.length === 0 ? (
          <p className="mt-2 text-sm text-fg-muted">Nothing filed yet. Make a test on Results.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border rounded-[var(--radius-md)] border border-border bg-bg">
            {filed.map((t) => {
              const v = verdict(t.status);
              return (
                <li key={t.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="truncate text-xs text-fg-muted">
                      {t.leadExpertName} · {new Date(t.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={t.status === "pass" ? "success" : t.status === "fail" ? "default" : "warn"}>
                    <span className={v.cls}>{v.label}</span>
                  </Badge>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
