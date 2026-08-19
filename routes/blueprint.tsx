import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/shell";
import { QEJC_BLUEPRINT, QEJC_ONE_BREATH, QEJC_STEPS } from "@/lib/lab/blueprint";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/blueprint")({ component: BlueprintPage });

function BlueprintPage() {
  return (
    <AppShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">QEJC</Badge>
            <Badge variant="warn">INTERNAL</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            Blueprint
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg md:text-base">
            {QEJC_ONE_BREATH}
          </p>
        </header>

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

        <section className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            How it moves
          </h2>
          <ol className="mt-3 space-y-2 text-sm leading-relaxed text-fg-muted">
            {QEJC_STEPS.map((s, i) => (
              <li key={s}>
                <span className="font-semibold text-fg">{i + 1}. </span>
                {s}
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button asChild className="min-h-11">
            <Link to="/build">Open the build</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/play">Run the pair</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
