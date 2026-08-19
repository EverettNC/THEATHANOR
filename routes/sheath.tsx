import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowRight, Cable, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ReadButton } from "@/components/read-aloud";
import { CATEGORY_LABELS, WING_LABELS } from "@/lib/lab/products";
import { useProductLab } from "@/lib/lab/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CHASSIS_POINTS } from "@/lib/lab/chassis";
import { MAIN_LAB, MAIN_LAB_PATHS, SHEATH_VARIETIES } from "@/lib/lab/main-lab";
import { FLOOR_IDEAS, SIGNAL_MIX } from "@/lib/lab/bounce";
import { SHEATH_PLATE } from "@/lib/lab/drawings";
import { useLabStore } from "@/lib/research/store";

export const Route = createFileRoute("/sheath")({ component: SheathWingPage });

function SheathWingPage() {
  const products = useProductLab((s) => s.products);
  const tests = useProductLab((s) => s.tests);
  const seedDemoIfEmpty = useProductLab((s) => s.seedDemoIfEmpty);
  const addNotebook = useLabStore((s) => s.addNotebook);
  const filedBounce = useRef(false);

  useEffect(() => {
    seedDemoIfEmpty();
  }, [seedDemoIfEmpty]);

  useEffect(() => {
    if (filedBounce.current) return;
    const already = useLabStore.getState().notebook.some((n) => n.tags.includes("bounce-signal-2"));
    if (already) {
      filedBounce.current = true;
      return;
    }
    filedBounce.current = true;
    for (const idea of FLOOR_IDEAS) {
      addNotebook({
        title: `${idea.who} — problem + 3 cures`,
        body: `PROBLEM: ${idea.problem}\n\nRESEARCH: ${idea.research}\n\n1) ${idea.cures[0]}\n2) ${idea.cures[1]}\n3) ${idea.cures[2]}`,
        tags: ["bounce-signal-2", "sheath", "cures"],
        expertId: idea.expertId,
      });
    }
  }, [addNotebook]);

  const sheathProducts = products.filter(
    (p) =>
      p.wing === "sheath" ||
      p.category === "sheath-enclosure" ||
      p.category === "cable-harness" ||
      p.category === "sensor-cover",
  );

  const intro =
    "The brain lives inside the sheath. The sheath is the protective layer — no direct contact between that intelligence and the robotic body. Control is sound, the sound the qubits are original with. That is how the body stays decentralized. No trunk.";

  return (
    <AppShell>
      <div className="fade-rise space-y-6 md:space-y-8">
        <header className="relative overflow-hidden rounded-[var(--radius-2xl)] border border-sheath/25 bg-gradient-to-br from-sheath-dim/40 to-bg-elevated p-6 md:p-8">
          <div className="lab-grid pointer-events-none absolute inset-0 opacity-25" />
          <div className="relative space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warn">Sheath</Badge>
              <Badge variant="default">Protects the brain</Badge>
              <Badge variant="accent">INTERNAL</Badge>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
              The Sheath
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">{intro}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button asChild className="min-h-11">
                <Link to="/products">
                  Register sheath product
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="secondary" className="min-h-11">
                <Link to="/tests">Run tests</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/research">Research console</Link>
              </Button>
              <ReadButton text={intro} label="Sheath Lab intro" prominent actionLabel="Speak" />
            </div>
          </div>
        </header>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Main lab door · open</Badge>
              <Badge variant="default">{MAIN_LAB.repo}</Badge>
            </div>
            <CardTitle className="text-base">They can pull from this</CardTitle>
            <CardDescription>{MAIN_LAB.note}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="grid gap-2 sm:grid-cols-2">
              {SHEATH_VARIETIES.map((v) => (
                <li
                  key={v.id}
                  className="rounded-[var(--radius-md)] border border-border bg-bg-elevated/40 px-3 py-2.5"
                >
                  <p className="text-sm font-semibold">{v.name}</p>
                  <p className="mt-1 text-xs text-fg-muted">{v.job}</p>
                  <p className="mt-1 text-[11px] text-fg-subtle">{v.pull}</p>
                </li>
              ))}
            </ul>
            <ul className="space-y-1 text-xs text-fg-muted">
              {MAIN_LAB_PATHS.map((p) => (
                <li key={p.id}>
                  <span className="font-mono text-fg-subtle">{p.path}</span>
                  <span className="text-fg-muted"> — {p.what}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warn">The Sheath</Badge>
              <Badge variant="default">Brain inside</Badge>
              <Badge variant="accent">Sound · INTERNAL</Badge>
            </div>
            <CardTitle className="font-display text-xl">{SHEATH_PLATE.title}</CardTitle>
            <CardDescription>{SHEATH_PLATE.subtitle}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <figure className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-bg">
              <img
                src={SHEATH_PLATE.src}
                alt="The Sheath: conformal circuit liner being fitted at the neck and chest. Not a trunk."
                className="h-auto w-full"
              />
              <figcaption className="px-3 py-2 text-xs text-fg-subtle">
                {SHEATH_PLATE.status}. Protective layer. Intelligence inside. Not in the chassis.
                Sound is the mechanism. No frequency on this plate.
              </figcaption>
            </figure>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">How the body is run</CardTitle>
            <CardDescription>
              Owner-stated. From the full-body plate. Not a coupon. Public share locked.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="grid gap-3 md:grid-cols-2">
              {CHASSIS_POINTS.map((p) => (
                <li
                  key={p.id}
                  className="rounded-[var(--radius-md)] border border-border bg-bg-elevated/50 px-3 py-3"
                >
                  <p className="text-sm font-semibold">{p.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-fg-muted">{p.body}</p>
                </li>
              ))}
            </ul>
            <figure className="overflow-hidden rounded-[var(--radius-md)] border border-border">
              <img
                src="/stardust/drawing-body-plate.jpg"
                alt="Full body structure: micro-node lattice on the heat path, no central trunk"
                className="h-auto w-full"
              />
              <figcaption className="px-3 py-2 text-xs text-fg-subtle">
                Full-body plate. Lattice where heat leaves. Sheath FM is the envelope. Printed
                counts are not K.
              </figcaption>
            </figure>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Floor bounce</Badge>
              <Badge variant="warn">Not applause</Badge>
            </div>
            <CardTitle className="text-base">Floor bounce</CardTitle>
            <CardDescription>{SIGNAL_MIX.rule}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-fg-muted">{SIGNAL_MIX.owner}</p>
            <ul className="grid gap-3">
              {FLOOR_IDEAS.map((idea) => (
                <li
                  key={idea.id}
                  className="rounded-[var(--radius-md)] border border-border bg-bg-elevated/40 px-3 py-3"
                >
                  <p className="text-sm font-semibold">
                    {idea.who}{" "}
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
                      {idea.role}
                    </span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed">
                    <span className="font-semibold text-fg">Problem. </span>
                    <span className="text-fg-muted">{idea.problem}</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed">
                    <span className="font-semibold text-fg">Research. </span>
                    <span className="text-fg-muted">{idea.research}</span>
                  </p>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-fg-muted">
                    {idea.cures.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: Cable,
              title: "Looms & flex",
              body: "Wrist looms, drag chains, bend life, crush and abrasion on TPU/nylon sheaths.",
            },
            {
              icon: Shield,
              title: "Brain inside, body outside",
              body: "Sheath is the wall. Intelligence never touches the chassis. Sound carries the will. Heat still walks the hollows.",
            },
            {
              icon: ArrowRight,
              title: "Path to tooling",
              body: "Battery → reports → manufacturing packet. Same experts as Research Lab.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <Card key={title}>
              <CardContent className="flex gap-3 p-4 md:p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-sheath/30 bg-sheath-dim">
                  <Icon className="h-4 w-4 text-sheath" aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs leading-relaxed text-fg-muted">{body}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold tracking-tight md:text-xl">
            Sheath-class products
          </h2>
          {sheathProducts.length === 0 && (
            <Card>
              <CardContent className="p-6 text-sm text-fg-muted">
                No sheath products yet. Register one under Products and set wing to Sheath Lab.
              </CardContent>
            </Card>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {sheathProducts.map((p) => {
              const n = tests.filter((t) => t.productId === p.id).length;
              return (
                <Card key={p.id} className="transition-colors hover:border-border-strong">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{p.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {CATEGORY_LABELS[p.category] ?? p.category}
                          {p.wing ? ` · ${WING_LABELS[p.wing] ?? p.wing}` : ""}
                        </CardDescription>
                      </div>
                      <Badge variant="default">{n} tests</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/tests" search={{ product: p.id }}>
                        Test Bay
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/handoff">MFG packet</Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
