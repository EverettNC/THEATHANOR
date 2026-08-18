import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bot,
  FlaskConical,
  GitBranch,
  Play,
  Shield,
  Sparkles,
  Workflow,
  Wind,
  Zap,
  Cpu,
  Package,
  Loader2,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EQUIPMENT_CATALOG } from "@/lib/lab/equipment-catalog";
import { intakeFromSheathCanvas } from "@/lib/lab/from-sheath-canvas";
import { intakeFromStardust, type StardustFocus } from "@/lib/lab/from-stardust";
import { evaluateProduct } from "@/lib/lab/evaluate";
import { recordLabRun } from "@/lib/lab/record-lab-run";
import { useProductLabStore } from "@/lib/lab/store";
import { subjectFromEvaluation } from "@/lib/lab/trail";
import type { LabEvaluation, Verdict } from "@/lib/lab/types";
import type { SheathPhaseId } from "@/lib/sheath/architecture";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/robotics")({
  ...pageHead("Robotics"),
  component: RoboticsDivisionPage,
});

/** Physical workstreams — not Intelligence research personas */
const WORKSTREAMS = [
  {
    id: "lab",
    title: "Product Lab",
    owns: "Parts · equipment bay · 8 specialists · fit % + trail",
    to: "/lab" as const,
    icon: FlaskConical,
  },
  {
    id: "sheath",
    title: "Connective Sheath",
    owns: "House of the brain · material stack · air-gap · A1 envelope",
    to: "/sheath" as const,
    icon: Shield,
  },
  {
    id: "stardust",
    title: "Stardust Matrix",
    owns: "Energy web · grains · heat→charge dry loop · muscle path",
    to: "/stardust" as const,
    icon: Sparkles,
  },
  {
    id: "muscle",
    title: "Micro-pneumatics",
    owns: "Pistons · zone compressors · trauma-aware compliance",
    to: "/stardust" as const,
    icon: Wind,
  },
  {
    id: "scavenge",
    title: "Kinetic / thermal return",
    owns: "Under-skin coil · chest plate field · charge home · no liquid coolant",
    to: "/stardust" as const,
    icon: Zap,
  },
  {
    id: "integration",
    title: "Integration",
    owns: "Mind + body under test · T1–T7",
    to: "/integration" as const,
    icon: Workflow,
  },
  {
    id: "edge",
    title: "Sensory edge",
    owns: "OpenSmell · Pulse Tether · Sound path packages",
    to: "/lab" as const,
    icon: Cpu,
  },
] as const;

type GateJob =
  | { kind: "sheath"; phase: SheathPhaseId; label: string }
  | { kind: "stardust"; focus: StardustFocus; label: string }
  | { kind: "equipment"; id: string; label: string };

const GATE_QUEUE: GateJob[] = [
  { kind: "sheath", phase: 1, label: "Sheath · P1 Raw Barrier (material)" },
  { kind: "sheath", phase: 2, label: "Sheath · P2 Sensory Highways" },
  { kind: "sheath", phase: 3, label: "Sheath · P3 Parasitic Power / Litz" },
  { kind: "sheath", phase: 4, label: "Sheath · P4 Field Interface" },
  { kind: "stardust", focus: "pneumatics", label: "Stardust · Micro-pneumatics" },
  { kind: "stardust", focus: "micro-nodes", label: "Stardust · Grain / micro-nodes" },
  { kind: "stardust", focus: "full", label: "Stardust · Full matrix + energy loop" },
  { kind: "stardust", focus: "soft-touch", label: "Stardust · Soft-touch" },
  { kind: "stardust", focus: "tactile", label: "Stardust · Tactile return" },
  ...EQUIPMENT_CATALOG.map(
    (eq): GateJob => ({ kind: "equipment", id: eq.id, label: eq.shortName }),
  ),
];

function verdictClass(v: Verdict): string {
  switch (v) {
    case "proceed-validated":
    case "proceed-paper":
      return "text-green";
    case "caution":
      return "text-amber";
    case "hold":
      return "text-blue";
    case "reject":
      return "text-red";
    default:
      return "text-fg-muted";
  }
}

function jobKey(j: GateJob): string {
  if (j.kind === "sheath") return `sheath-p${j.phase}`;
  if (j.kind === "stardust") return `stardust-${j.focus}`;
  return `eq-${j.id}`;
}

function runGateJob(job: GateJob): LabEvaluation {
  if (job.kind === "sheath") {
    const intake = intakeFromSheathCanvas({
      phaseId: job.phase,
      mode: "product",
      upperText: "Connective Sheath · Model A1",
      lowerText: "Robotics Division material test",
      showDimensions: true,
      showSpecs: true,
    });
    return evaluateProduct(intake);
  }
  if (job.kind === "stardust") {
    return evaluateProduct(intakeFromStardust(job.focus));
  }
  const eq = EQUIPMENT_CATALOG.find((e) => e.id === job.id);
  if (!eq) throw new Error(`Unknown equipment ${job.id}`);
  return evaluateProduct(eq.intake);
}

function RoboticsDivisionPage() {
  const history = useProductLabStore((s) => s.history);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [lastRun, setLastRun] = useState<LabEvaluation | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const recent = useMemo(() => history.slice(0, 8), [history]);

  const laneStatus = useMemo(() => {
    const map = new Map<string, LabEvaluation>();
    for (const h of history) {
      const k = subjectFromEvaluation(h).key;
      const prev = map.get(k);
      if (!prev || (h.trailRunNumber ?? 0) >= (prev.trailRunNumber ?? 0)) {
        map.set(k, h);
      }
    }
    return map;
  }, [history]);

  async function runOne(job: GateJob) {
    const key = jobKey(job);
    setBusyKey(key);
    try {
      const raw = runGateJob(job);
      const { evaluation, notesFiled } = recordLabRun(raw);
      setLastRun(evaluation);
      const n = evaluation.trailRunNumber != null ? `#${evaluation.trailRunNumber}` : "run";
      toast.success(
        `${job.label} · trail ${n} · ${evaluation.overallPercent}% ${evaluation.verdict} · ${notesFiled} notes`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gate run failed");
    } finally {
      setBusyKey(null);
    }
  }

  async function runRoboticsSweep() {
    setBatchBusy(true);
    let ok = 0;
    try {
      // Core division packages first — Sheath materials + full Stardust + muscle
      const core: GateJob[] = [
        { kind: "sheath", phase: 1, label: "Sheath · P1" },
        { kind: "sheath", phase: 2, label: "Sheath · P2" },
        { kind: "sheath", phase: 3, label: "Sheath · P3" },
        { kind: "stardust", focus: "pneumatics", label: "Micro-pneumatics" },
        { kind: "stardust", focus: "full", label: "Full Stardust" },
        { kind: "stardust", focus: "micro-nodes", label: "Micro-nodes" },
      ];
      let last: LabEvaluation | null = null;
      for (const job of core) {
        setBusyKey(jobKey(job));
        const raw = runGateJob(job);
        const { evaluation } = recordLabRun(raw);
        last = evaluation;
        ok += 1;
      }
      setLastRun(last);
      toast.success(`Robotics sweep done · ${ok} trail stamps · 8-specialist gate each`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sweep failed");
    } finally {
      setBusyKey(null);
      setBatchBusy(false);
    }
  }

  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Robotics Division</Badge>
            <Badge variant="accent">Physical infrastructure · LIVE GATE</Badge>
            <Badge variant="default">Intelligence done · this desk is the body</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">
            Robotics Division
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            <strong className="text-fg">Run the division.</strong> Eight specialists score every
            package — Sheath material, Stardust grains, micro-pneumatics, dry heat→charge, sensory
            edge. Intelligence / beings / StackPsych are finished elsewhere.{" "}
            <strong className="text-fg">This room builds and tests the body.</strong>
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="accent"
              disabled={batchBusy || busyKey != null}
              onClick={() => void runRoboticsSweep()}
            >
              {batchBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Run robotics sweep (Sheath + Stardust)
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/lab">
                Product Lab desk
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/trail">
                <GitBranch className="h-3.5 w-3.5" />
                Test trail
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/sheath">Sheath deck</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/stardust">Stardust deck</Link>
            </Button>
          </div>
          <p className="text-[11px] text-fg-subtle">
            Sweep stamps the trail in this browser (prefer 127.0.0.1). Each run files specialist
            notes. Civil policy / StackPsych live on Constance Care + stack — not this desk.
          </p>
        </header>

        {/* LIVE GATE QUEUE */}
        <section className="space-y-3 rounded-2xl border border-amber/35 bg-amber-dim/15 p-4 md:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-amber" />
                <h2 className="font-display text-lg font-semibold text-fg">
                  Gate queue · 8 specialists
                </h2>
              </div>
              <p className="mt-1 text-xs text-fg-muted">
                One click = architecture gate + trail stamp + notebook notes. Materials, muscle,
                grains, energy loop, edge packages.
              </p>
            </div>
            <Badge variant="accent">{history.length} runs in trail</Badge>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {GATE_QUEUE.map((job) => {
              const key = jobKey(job);
              const busy = busyKey === key;
              return (
                <li
                  key={key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-fg">{job.label}</p>
                    <p className="text-[10px] uppercase tracking-wider text-fg-subtle">
                      {job.kind === "sheath"
                        ? "material · mind house"
                        : job.kind === "stardust"
                          ? "body · energy · muscle"
                          : "equipment bay"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    className="h-8 shrink-0 px-2.5 text-[11px]"
                    disabled={batchBusy || busyKey != null}
                    onClick={() => void runOne(job)}
                  >
                    {busy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    Run
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Last run + recent trail */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-line bg-panel">
            <CardContent className="space-y-3 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                Last gate result
              </p>
              {(lastRun ?? history[0]) ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {lastRun.trailRunNumber != null ? (
                      <Badge variant="accent">#{lastRun.trailRunNumber}</Badge>
                    ) : null}
                    <Badge variant="default">{lastRun.verdict}</Badge>
                    <span
                      className={cn(
                        "font-display text-2xl font-bold tabular-nums",
                        verdictClass(lastRun.verdict),
                      )}
                    >
                      {lastRun.overallPercent}%
                    </span>
                  </div>
                  <p className="font-medium text-fg">{lastRun.intake.name}</p>
                  <p className="text-xs leading-relaxed text-fg-muted">{lastRun.summary}</p>
                  {(lastRun.panelPrescription?.length ?? 0) > 0 ? (
                    <div className="rounded-lg border border-amber/25 bg-amber/5 p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber">
                        Panel USE THIS
                      </p>
                      <ul className="space-y-1 text-[11px] text-fg-2">
                        {lastRun.panelPrescription!.slice(0, 4).map((p) => (
                          <li key={p}>· {p}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/lab">Open on Lab desk</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/trail">Open trail</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-fg-muted">
                  No run from this page yet. Hit <strong className="text-fg">Run robotics sweep</strong>{" "}
                  or any queue button — specialists work immediately.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-line bg-panel">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                  Trail · recent ({history.length})
                </p>
                <Link
                  to="/trail"
                  className="text-[11px] text-teal underline-offset-2 hover:underline"
                >
                  Full trail
                </Link>
              </div>
              {recent.length === 0 ? (
                <p className="text-sm text-fg-muted">
                  Empty trail in this browser. Sweep will fill it.
                </p>
              ) : (
                <ul className="max-h-[280px] space-y-1.5 overflow-y-auto">
                  {recent.map((h) => (
                    <li
                      key={h.id}
                      className="rounded-lg border border-line bg-panel-2/80 px-2.5 py-2 text-xs"
                    >
                      <span className="font-mono text-fg-subtle">
                        {h.trailRunNumber != null ? `#${h.trailRunNumber}` : "·"}{" "}
                      </span>
                      <span className="font-medium text-fg">{h.intake.name.slice(0, 42)}</span>
                      <span className={cn("ml-2 tabular-nums", verdictClass(h.verdict))}>
                        {h.overallPercent}% · {h.verdict}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {laneStatus.size > 0 ? (
                <p className="text-[11px] text-fg-subtle">
                  {laneStatus.size} subject lane{laneStatus.size === 1 ? "" : "s"} with at least one
                  stamp.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <section className="grid gap-3 sm:grid-cols-3">
          {(
            [
              {
                to: "/sheath" as const,
                label: "The Sheath",
                sub: "House of the brain",
                body: "Material is the air-gap. Platinum silicone · PMMA · PVDF · Litz · LTO. Make the collar work.",
                icon: Shield,
              },
              {
                to: "/stardust" as const,
                label: "Stardust",
                sub: "Energy web · muscle",
                body: "Grains fire pistons. Heat under skin → chest plate → charge. No liquid coolant.",
                icon: Sparkles,
              },
              {
                to: "/integration" as const,
                label: "Integration",
                sub: "Marriage under test",
                body: "Cognitive-physical bridge. Prove the gap holds under load.",
                icon: Workflow,
              },
            ] as const
          ).map(({ to, label, sub, body, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-amber/40 hover:bg-panel-2"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-amber/30 bg-amber-dim/40">
                <Icon className="h-4 w-4 text-amber" />
              </div>
              <p className="font-display text-lg font-semibold text-fg group-hover:text-amber">
                {label}
              </p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                {sub}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted">{body}</p>
            </Link>
          ))}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-amber" />
            <h2 className="font-display text-lg font-semibold text-fg">
              Workstreams — what Robotics owns
            </h2>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {WORKSTREAMS.map((w) => {
              const Icon = w.icon;
              return (
                <Link
                  key={w.id}
                  to={w.to}
                  className="flex gap-3 rounded-xl border border-line bg-panel/80 p-4 transition-colors hover:border-line-2 hover:bg-panel-2"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-void">
                    <Icon className="h-4 w-4 text-teal" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-fg">{w.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">{w.owns}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-amber" />
              <h2 className="font-display text-lg font-semibold text-fg">
                Equipment bay · edge packages
              </h2>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link to="/lab">Lab desk</Link>
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {EQUIPMENT_CATALOG.map((eq) => {
              const plate = eq.plates[0];
              return (
                <div
                  key={eq.id}
                  className="overflow-hidden rounded-2xl border border-line bg-panel"
                >
                  <div className="relative aspect-[16/9] bg-void">
                    {plate ? (
                      <img
                        src={plate.src}
                        alt={plate.alt}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-2 p-4">
                    <p className="font-display text-base font-semibold text-fg">{eq.name}</p>
                    <p className="text-xs text-fg-muted">{eq.tagline}</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      disabled={batchBusy || busyKey != null}
                      onClick={() =>
                        void runOne({ kind: "equipment", id: eq.id, label: eq.shortName })
                      }
                    >
                      <Play className="h-3 w-3" />
                      Gate this package
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <Card className="border-line bg-panel/60">
          <CardContent className="space-y-2 p-5 text-sm leading-relaxed text-fg-muted">
            <p className="font-semibold text-fg">Stack (COTS + software)</p>
            <p>
              Isaac Sim · Isaac ROS · Ollama edge · Festo/Clippard valves · Parker/Nitto
              micro-compressors · platinum-cure silicone · PVDF · Litz · LTO-class core · dry
              heat→charge under skin ·{" "}
              <strong className="text-fg-muted">OpenSmell MQ-135</strong> ·{" "}
              <strong className="text-fg-muted">AlphaWolf Pulse Tether</strong>. Canon:{" "}
              <code className="text-teal">docs/architecture/ROBOTICS_DIVISION.md</code>
            </p>
          </CardContent>
        </Card>
      </div>
    </AthanorShell>
  );
}
