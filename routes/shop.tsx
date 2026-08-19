import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/shell";
import { BLUEPRINT, BUILD_START, SHOP_PUZZLES } from "@/lib/lab/shop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/shop")({ component: ShopPage });

function ShopPage() {
  return (
    <AppShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Shop</Badge>
            <Badge variant="warn">INTERNAL</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            We start on the pair
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            You locked the blueprint. Silicon answers the shop. This product is
            the pair. First article is the coupon.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="min-h-11">
              <Link to="/build">Open the build</Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/play">Run the five cases</Link>
            </Button>
          </div>
        </header>

        <section className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent-dim/20 p-5 md:p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            First article
          </p>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
            {BUILD_START.start}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg">
            {BUILD_START.firstArticle}
          </p>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-fg-muted">
            {BUILD_START.notThis.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Blueprint you locked
          </h2>
          <ol className="grid gap-3 md:grid-cols-2">
            {BLUEPRINT.map((b, i) => (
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

        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Shop puzzles — problem, research, three cures
          </h2>
          {SHOP_PUZZLES.map((p) => (
            <article
              key={p.id}
              className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                {p.owner}
              </p>
              <h3 className="mt-1 font-display text-base font-semibold">
                {p.problem}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                {p.research}
              </p>
              <ol className="mt-4 space-y-3">
                {p.cures.map((c, i) => (
                  <li key={c.title} className="border-t border-border pt-3">
                    <p className="text-sm font-semibold text-fg">
                      {i + 1}. {c.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-fg-muted">
                      {c.how}
                    </p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
