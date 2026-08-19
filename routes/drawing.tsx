import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/shell";
import { FIRST_DRAWING, RELATED_PLATES } from "@/lib/lab/drawings";
import { PLATE_IDEAS } from "@/lib/lab/bounce";
import { TRACE_LAW, TRACES, WORKING_READ } from "@/lib/lab/hollows";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/drawing")({ component: DrawingPage });

const KIND: Record<(typeof TRACES)[number]["kind"], { label: string; variant: "success" | "warn" | "default" }> = {
  seen: { label: "On the plate", variant: "success" },
  said: { label: "You said this", variant: "warn" },
  "not-on-plate": { label: "Not on this plate", variant: "default" },
};

function DrawingPage() {
  return (
    <AppShell>
      <div className="fade-rise space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Drawing 001</Badge>
            <Badge variant="warn">INTERNAL · experiment</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-4xl">
            {FIRST_DRAWING.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            {TRACE_LAW.rule} The team read the plate. Then they picked a next coupon
            from what is actually there.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="min-h-11">
              <Link to="/play">Play the coupon</Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/ledger">Ledger</Link>
            </Button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <figure className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-bg-elevated">
            <img
              src={FIRST_DRAWING.src}
              alt="Limb wall cutaway. Black plate, gold facing, orange honeycomb, circular hollow, rectangular slot."
              className="h-auto w-full object-cover"
            />
            <figcaption className="border-t border-border px-4 py-3 text-xs text-fg-muted">
              {FIRST_DRAWING.subtitle}. First plate you sent. Not a first article.
            </figcaption>
          </figure>

          <ol className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-bg-elevated">
            {TRACES.map((t) => {
              const k = KIND[t.kind];
              return (
                <li key={t.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-fg-subtle">{t.n}</span>
                    <Badge variant={k.variant}>{k.label}</Badge>
                    <p className="text-sm font-semibold">{t.name}</p>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-fg-muted">{t.note}</p>
                </li>
              );
            })}
          </ol>
        </div>

        <section className="space-y-3 rounded-[var(--radius-lg)] border border-accent/25 bg-accent-dim/30 p-5">
          <h2 className="text-sm font-semibold">Working pick — from the plate</h2>
          <p className="text-sm leading-relaxed text-fg">{WORKING_READ.twoVoids}</p>
          <p className="text-sm leading-relaxed text-fg-muted">{WORKING_READ.pick}</p>
          <p className="text-sm leading-relaxed text-fg-muted">{WORKING_READ.why}</p>
          <p className="text-xs text-fg-subtle">{WORKING_READ.notMeasured}</p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Team bounce off this plate</h2>
          <p className="text-xs text-fg-muted">
            Problem. Research. Three cures. Nobody gets to point without a path.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {PLATE_IDEAS.map((idea) => (
              <article
                key={idea.id}
                className="rounded-[var(--radius-md)] border border-border bg-bg-elevated px-4 py-3"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
                  {idea.who} · {idea.role}
                </p>
                <p className="mt-2 text-sm font-semibold">{idea.problem}</p>
                <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                  <span className="font-semibold text-fg">Research. </span>
                  {idea.research}
                </p>
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-fg-muted">
                  {idea.cures.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Related plates</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {RELATED_PLATES.map((p) => (
              <figure
                key={p.id}
                className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-bg-elevated"
              >
                <img src={p.src} alt={p.title} className="h-48 w-full object-cover" />
                <figcaption className="space-y-1 px-3 py-2">
                  <p className="text-sm font-semibold">{p.title}</p>
                  <p className="text-xs text-fg-muted">{p.note}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
