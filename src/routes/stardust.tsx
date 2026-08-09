import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Wind, Hand, Cpu } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  STARDUST_META,
  STARDUST_PILLARS,
  STARDUST_ZONES,
} from "@/lib/stardust/architecture";

export const Route = createFileRoute("/stardust")({ component: StardustPage });

function StardustPage() {
  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 md:p-8">
          <div className="lab-grid pointer-events-none absolute inset-0 opacity-25" />
          <div className="relative space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="accent">Spec B · Body</Badge>
              <Badge variant="default">Execution layer</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
              {STARDUST_META.name}
            </h1>
            <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
              {STARDUST_META.summary}
            </p>
            <p className="font-mono text-sm text-violet">{STARDUST_META.mandate}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild variant="accent">
                <Link to="/lab">
                  Score parts in Product Lab
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/integration">Marry to Sheath in Integration</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link
                  to="/research"
                  search={{
                    q: "Design review: Stardust decentralized micro-node pneumatic chassis with capacitive apportionment and soft-touch trauma-aware limbs. Failure modes and DFM.",
                    mode: "team",
                  }}
                >
                  Consult Intelligence
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-2">
          {STARDUST_PILLARS.map((p) => (
            <Card key={p.id} className="border-line bg-panel">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  {p.id === "pneumatics" ? (
                    <Wind className="h-4 w-4 text-teal" />
                  ) : p.id === "tactile" ? (
                    <Hand className="h-4 w-4 text-amber" />
                  ) : p.id === "micro-nodes" ? (
                    <Sparkles className="h-4 w-4 text-violet" />
                  ) : (
                    <Cpu className="h-4 w-4 text-blue" />
                  )}
                  <Badge variant="default">{p.short}</Badge>
                </div>
                <CardTitle className="font-display text-lg text-fg">{p.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed text-fg-muted">{p.body}</p>
                <ul className="space-y-1.5">
                  {p.bullets.map((b) => (
                    <li key={b} className="flex gap-2 text-xs leading-relaxed text-fg-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal" />
                      {b}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-fg">Body zones</h2>
          <p className="text-sm text-fg-muted">
            Localized actuation. No central compressor trunk. Gloves are chassis sensory
            peripherals — not A1 Sheath collar geometry.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {STARDUST_ZONES.map((z) => (
              <div
                key={z.id}
                className="rounded-xl border border-line bg-panel-2/60 px-4 py-3"
              >
                <p className="text-sm font-semibold text-fg">{z.label}</p>
                <p className="mt-0.5 font-mono text-[11px] text-fg-subtle">{z.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AthanorShell>
  );
}
