import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useState } from "react";
import {
  ArrowRight,
  FlaskConical,
  Hammer,
  Sparkles,
  Wind,
  Hand,
  Cpu,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  STARDUST_META,
  STARDUST_PILLARS,
  STARDUST_REEL,
  STARDUST_ZONES,
} from "@/lib/stardust/architecture";
import {
  runTestFromStardust,
  type StardustFocus,
} from "@/lib/lab/from-stardust";
import { useProductLabStore } from "@/lib/lab/store";
import { buildTestNotebookEntries } from "@/lib/lab/write-test-notes";
import { useLabStore } from "@/lib/research/store";
import type { LabEvaluation } from "@/lib/lab/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { PrescriptionBlock } from "@/components/athanor/prescription-block";
import { FirstArticleSheet } from "@/components/athanor/first-article-sheet";
import { stampFirstArticle } from "@/lib/lab/first-article";

export const Route = createFileRoute("/stardust")({
  ...pageHead("Stardust"),
  component: StardustPage,
});

const FOCUS_OPTIONS: { id: StardustFocus; label: string }[] = [
  { id: "full", label: "Full matrix" },
  { id: "micro-nodes", label: "Micro-nodes" },
  { id: "pneumatics", label: "Pneumatics" },
  { id: "soft-touch", label: "Soft-touch" },
  { id: "tactile", label: "Tactile return" },
];

function StardustPage() {
  const [focus, setFocus] = useState<StardustFocus>("full");
  const [testing, setTesting] = useState(false);
  const [lastTest, setLastTest] = useState<LabEvaluation | null>(null);
  const [reelId, setReelId] = useState<(typeof STARDUST_REEL)[number]["id"]>(
    STARDUST_REEL[0]!.id,
  );
  const activeReel = STARDUST_REEL.find((c) => c.id === reelId) ?? STARDUST_REEL[0]!;
  const addEvaluation = useProductLabStore((s) => s.addEvaluation);
  const firstArticle = useProductLabStore((s) => s.firstArticle);
  const addNotebook = useLabStore((s) => s.addNotebook);

  const runTest = (focusOverride?: StardustFocus) => {
    const f = focusOverride ?? focus;
    setTesting(true);
    try {
      const { evaluation } = runTestFromStardust(f);
      const stamped = addEvaluation(evaluation);
      const notes = buildTestNotebookEntries(stamped);
      for (const n of notes) addNotebook(n);
      setLastTest(stamped);
      const run = stamped.trailRunNumber != null ? `#${stamped.trailRunNumber}` : "run";
      const label = `${stamped.overallPercent}% ${stamped.verdict}`;
      // HOLD/CAUTION are real gate results, not crashes — don't toast.error them
      if (stamped.verdict === "hold" || stamped.verdict === "reject") {
        toast.message(`Stardust ${run} · ${label}`, {
          description: "Trail + Notebook updated",
        });
      } else {
        toast.success(`Stardust ${run} · ${label} · trail + notes`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Stardust test failed";
      console.error("[stardust] run test", e);
      toast.error(msg);
    } finally {
      setTesting(false);
    }
  };

  const buildOne = () => {
    setTesting(true);
    try {
      const stamped = stampFirstArticle();
      setLastTest(stamped);
      setFocus("pneumatics");
      const run = stamped.trailRunNumber != null ? `#${stamped.trailRunNumber}` : "run";
      toast.success(`Built one · ${run} · ${stamped.overallPercent}% ${stamped.verdict}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "First article failed");
    } finally {
      setTesting(false);
    }
  };

  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 md:p-8">
          <div className="lab-grid pointer-events-none absolute inset-0 opacity-25" />
          <div className="relative space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="accent">Spec B · Body</Badge>
              <Badge variant="default">Execution layer · not Sheath</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
              {STARDUST_META.name}
            </h1>
            <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
              {STARDUST_META.summary}
            </p>
            <p className="font-mono text-sm text-violet">{STARDUST_META.mandate}</p>

            {/* Lab actions — same workbench pattern as Sheath */}
            <div className="mt-4 space-y-3 rounded-xl border border-violet/25 bg-violet/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet">
                Product Lab · Stardust subject
              </p>
              <p className="text-xs leading-relaxed text-fg-muted">
                Score the body here — separate from Sheath. Local gate scores the package and offers
                research-library options. Live multi-agent prose is Intelligence → Research.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFocus(f.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      focus === f.id
                        ? "border-violet/50 bg-violet/20 text-fg"
                        : "border-line bg-panel text-fg-3 hover:border-line-2 hover:text-fg",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="accent"
                  onClick={buildOne}
                  disabled={testing}
                >
                  <Hammer className="h-4 w-4" />
                  {testing
                    ? "Building…"
                    : firstArticle
                      ? "Rebuild first article"
                      : "Build one · left-arm zone"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => runTest()}
                  disabled={testing}
                >
                  <FlaskConical className="h-4 w-4" />
                  {testing ? "Testing…" : "Run test"}
                </Button>
                <Button asChild variant="secondary">
                  <Link to="/lab">Open Product Lab form</Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link to="/integration">Integration (marriage)</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link to="/sheath">Sheath (mind house)</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link
                    to="/research"
                    search={{
                      q: "Stardust chassis only: decentralized micro-pneumatics, soft-touch yield, tactile return without copper into core. Failure modes and DFM. Do not redesign the Sheath.",
                      mode: "team",
                    }}
                  >
                    Consult Intelligence
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              {lastTest ? (
                <div className="rounded-lg border border-line bg-panel-2/80 px-3 py-2 text-sm">
                  <span className="font-semibold text-fg">
                    Last trail run
                    {lastTest.trailRunNumber != null ? ` #${lastTest.trailRunNumber}` : ""}:
                  </span>{" "}
                  <span className="font-mono text-teal">{lastTest.overallPercent}%</span> ·{" "}
                  <span className="uppercase text-amber">{lastTest.verdict}</span>
                  <span className="text-fg-3">
                    {" "}
                    · sourcing {lastTest.sourcingPercent ?? lastTest.evidencePercent}% · empirical{" "}
                    {lastTest.empiricalPercent ?? 0}%
                    {lastTest.trailFitDelta != null
                      ? ` · Δ ${lastTest.trailFitDelta > 0 ? "+" : ""}${lastTest.trailFitDelta} pp`
                      : ""}
                  </span>
                  <div className="mt-2">
                    <PrescriptionBlock result={lastTest} compact />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Link
                      to="/trail"
                      className="text-xs text-teal underline-offset-2 hover:underline"
                    >
                      Open test trail
                    </Link>
                    <Link
                      to="/notebook"
                      className="text-xs text-fg-muted underline-offset-2 hover:underline"
                    >
                      Notes
                    </Link>
                    <Link
                      to="/lab"
                      className="text-xs text-fg-muted underline-offset-2 hover:underline"
                    >
                      Full lab
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {firstArticle || lastTest?.intake.partNumber === "STARDUST-FA-ARM-L" ? (
          <FirstArticleSheet
            lock={firstArticle}
            result={
              lastTest?.intake.partNumber === "STARDUST-FA-ARM-L" ? lastTest : null
            }
          />
        ) : null}

        <section className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">
              Micro-node matrix · production
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg-muted">
              Cross-section law: passive crystalline nodes woken by the Sheath FM field,
              capacitive copper residual threads for baseline tension and valve gain,
              pneumatic lines to the QEJC-01 pairs and zone accumulators. No central servo
              trunk. The brain is the drop-in Sheath. Diagram is not to scale.
            </p>
          </div>
          <figure className="overflow-hidden rounded-2xl border border-line bg-void">
            <img
              src="/media/stardust/micro-node-matrix.jpg"
              alt="Stardust micro-node matrix — limb and torso cross-section"
              className="w-full"
            />
            <figcaption className="px-4 py-2 font-mono text-[11px] text-fg-subtle">
              Stardust Empire · technical schematic · harmony through distribution
            </figcaption>
          </figure>
          <div className="grid gap-4 lg:grid-cols-2">
            <figure className="overflow-hidden rounded-2xl border border-line bg-void">
              <img
                src="/media/stardust/full-body-structure.jpg"
                alt="Stardust micro-node matrix — full figure, exploded structural module, FM tension map"
                className="w-full"
              />
              <figcaption className="px-4 py-2 font-mono text-[11px] text-fg-subtle">
                Full figure · exploded layer stack · Sheath FM tension map. Labels set to the QEJC-01 canon; nothing on it is measured.
              </figcaption>
            </figure>
            <figure className="overflow-hidden rounded-2xl border border-line bg-void">
              <img
                src="/media/stardust/bodywork-lab46.jpg"
                alt="Product Lab 46 — chassis and pneumatic matrix: McKibben bundles, QEJC-01 compressor pairs, PWM fail-closed valves"
                className="w-full"
              />
              <figcaption className="px-4 py-2 font-mono text-[11px] text-fg-subtle">
                Product Lab #46 · chassis & pneumatic matrix · locked path, not yet validated. Empirical 0, K empty.
              </figcaption>
            </figure>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
            <figure className="space-y-2">
              <video
                key={activeReel.src}
                src={activeReel.src}
                poster={activeReel.poster}
                controls
                className="max-h-[70vh] w-full bg-void"
              />
              <figcaption className="text-sm text-fg-2">
                <span className="font-semibold text-fg">{activeReel.title}</span>
                {" · "}
                {activeReel.note}
              </figcaption>
            </figure>
            <ul className="space-y-1.5">
              {STARDUST_REEL.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setReelId(c.id)}
                    className={cn(
                      "w-full rounded-lg border px-3 py-2 text-left text-xs",
                      reelId === c.id
                        ? "border-violet/40 bg-violet/15 text-fg"
                        : "border-line bg-panel text-fg-3 hover:text-fg",
                    )}
                  >
                    <span className="block font-medium text-fg">{c.title}</span>
                    <span className="font-mono text-[10px] text-fg-subtle">
                      {c.seconds}s
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          {STARDUST_PILLARS.map((p) => (
            <Card
              key={p.id}
              className={cn(
                "border-line bg-panel",
                focus !== "full" && focus === p.id && "ring-1 ring-violet/40",
              )}
            >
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
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={testing}
                  onClick={() => {
                    const pillarFocus = p.id as StardustFocus;
                    setFocus(pillarFocus);
                    runTest(pillarFocus);
                  }}
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Test this pillar
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-fg">Body zones</h2>
          <p className="text-sm text-fg-muted">
            Localized actuation. No central compressor trunk. Gloves are chassis sensory peripherals
            — not A1 Sheath collar geometry.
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
