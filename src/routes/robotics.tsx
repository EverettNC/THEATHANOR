import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bot,
  FlaskConical,
  GitBranch,
  Hammer,
  Play,
  Shield,
  Sparkles,
  Square,
  Wind,
  Cpu,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { PrescriptionBlock } from "@/components/athanor/prescription-block";
import { FirstArticleSheet } from "@/components/athanor/first-article-sheet";
import { stampFirstArticle } from "@/lib/lab/first-article";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  FAMILY_LABEL,
  TEST_QUEUE,
  catalogIdFromPartNumber,
  nextQueuedJob,
  runDeskJob,
  stampedCatalogIds,
  type DeskJobId,
} from "@/lib/lab/test-queue";
import type { CatalogFamily } from "@/lib/lab/product-catalog";
import { useProductLabStore } from "@/lib/lab/store";
import type { LabEvaluation } from "@/lib/lab/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/robotics")({
  ...pageHead("Robotics"),
  component: RoboticsDivisionPage,
});

/** Physical workstreams — Intelligence Fleet is above this, not in this list */
const WORKSTREAMS = [
  {
    id: "sheath",
    title: "Connective Sheath",
    owns: "House of the brain · material stack · air-gap · sovereign core",
    to: "/sheath" as const,
    icon: Shield,
  },
  {
    id: "stardust",
    title: "Stardust Matrix",
    owns: "Its own house · energy web · not a Sheath footnote",
    to: "/stardust" as const,
    icon: Sparkles,
  },
  {
    id: "muscle",
    title: "Micro-pneumatics",
    owns: "Muscle at the joints · still under test",
    to: "/stardust" as const,
    icon: Wind,
  },
  {
    id: "soft",
    title: "Soft-touch dynamics",
    owns: "Biological yield · trauma-aware limbs",
    to: "/stardust" as const,
    icon: Sparkles,
  },
  {
    id: "tactile",
    title: "Bi-directional tactile",
    owns: "AlphaWolf gloves · acoustic return · not A1 collar",
    to: "/stardust" as const,
    icon: Cpu,
  },
  {
    id: "lab",
    title: "Product Lab",
    owns: "Score parts · further down this rack",
    to: "/lab" as const,
    icon: FlaskConical,
  },
  {
    id: "trail",
    title: "Test trail",
    owns: "Hardware stamps · not being journals",
    to: "/trail" as const,
    icon: GitBranch,
  },
];

function RoboticsDivisionPage() {
  const history = useProductLabStore((s) => s.history);
  const firstArticle = useProductLabStore((s) => s.firstArticle);
  const stamped = stampedCatalogIds(history);
  const [walking, setWalking] = useState(false);
  const [busy, setBusy] = useState<DeskJobId | null>(null);
  const [lastRun, setLastRun] = useState<LabEvaluation | null>(null);
  const cancelRef = useRef(false);

  const latestById = new Map<DeskJobId, LabEvaluation>();
  for (const ev of history) {
    const id = catalogIdFromPartNumber(ev.intake.partNumber);
    if (id && !latestById.has(id)) latestById.set(id, ev);
  }

  const stampOne = (id: DeskJobId) => {
    const job = TEST_QUEUE.find((j) => j.id === id);
    const already = stampedCatalogIds(useProductLabStore.getState().history);
    if (already.has(id)) return null;
    const stampedEv = runDeskJob(id);
    setLastRun(stampedEv);
    const run = stampedEv.trailRunNumber != null ? `#${stampedEv.trailRunNumber}` : "run";
    toast.success(
      `${job?.label ?? id} ${run} · ${stampedEv.overallPercent}% ${stampedEv.verdict}`,
    );
    return stampedEv;
  };

  useEffect(() => {
    if (!walking) return;
    cancelRef.current = false;

    const next = nextQueuedJob(stamped);
    if (!next) {
      setWalking(false);
      setBusy(null);
      toast.message("Every unique product already has a stamp. Not restamping.");
      return;
    }

    setBusy(next.id);
    const wait = stamped.size === 0 ? 40 : 280;
    const timer = window.setTimeout(() => {
      if (cancelRef.current) {
        setWalking(false);
        setBusy(null);
        return;
      }
      try {
        stampOne(next.id);
      } catch (e) {
        setWalking(false);
        setBusy(null);
        toast.error(e instanceof Error ? e.message : "Gate failed");
      }
    }, wait);

    return () => window.clearTimeout(timer);
  }, [walking, stamped.size]);

  const remaining = TEST_QUEUE.filter((j) => !stamped.has(j.id)).length;

  const startWalk = () => {
    if (remaining === 0) {
      toast.message(
        `${TEST_QUEUE.length} unique products already stamped. Will not add repeats.`,
      );
      return;
    }
    setWalking(true);
  };

  const stopWalk = () => {
    cancelRef.current = true;
    setWalking(false);
    setBusy(null);
  };

  const buildOne = () => {
    const stampedEv = stampFirstArticle();
    setLastRun(stampedEv);
    const run =
      stampedEv.trailRunNumber != null ? `#${stampedEv.trailRunNumber}` : "run";
    toast.success(
      `Built one · ${run} · ${stampedEv.overallPercent}% ${stampedEv.verdict}`,
    );
  };

  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Robotics Division</Badge>
            <Badge variant="accent">Physical infrastructure & mechanics</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">
            Robotics Division
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            Physical rack — below the Intelligence Fleet. Sheath houses the mind. Stardust
            is its own house: pneumatics, soft-touch, tactile. Linkage, coils, and
            compressors still to add. Product Lab and the test trail sit further down.
            Integration waits.
          </p>
          <p className="max-w-3xl text-sm text-fg-subtle">
            The Intelligence Fleet is the top rack. Do not treat{" "}
            <Link to="/team" className="text-teal underline-offset-2 hover:underline">
              specialists
            </Link>{" "}
            as Robotics staff.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" size="sm" variant="accent" onClick={buildOne}>
              <Hammer className="h-3.5 w-3.5" />
              {firstArticle ? "Rebuild first article" : "Build one · left-arm zone"}
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/sheath">The Sheath</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/stardust">Stardust</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/lab">Product Lab</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/trail">Test trail</Link>
            </Button>
            <p className="w-full text-[11px] text-fg-subtle">
              Full canon in repo:{" "}
              <code className="text-teal">docs/architecture/ROBOTICS_DIVISION.md</code>
            </p>
          </div>
        </header>

        {firstArticle || lastRun?.intake.partNumber === "STARDUST-FA-ARM-L" ? (
          <FirstArticleSheet
            lock={firstArticle}
            result={
              lastRun?.intake.partNumber === "STARDUST-FA-ARM-L" ? lastRun : null
            }
          />
        ) : null}

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Card className="border-amber/30 bg-panel">
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber">
                  Specialist gate
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold text-fg">
                  Test the product. Get a path.
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-fg-muted">
                  One stamp per unique product. They walk only what is still unstamped — compressors,
                  valves, muscle, materials, edge, Integration T1–T7, Sheath, Stardust, software.
                  Under 95% they file three options. They do not restamp a lane to inflate the trail.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  disabled={walking || remaining === 0}
                  onClick={startWalk}
                >
                  <Play className="h-3.5 w-3.5" />
                  {remaining === 0
                    ? `${TEST_QUEUE.length} unique already stamped`
                    : walking
                      ? "Testing…"
                      : `Continue testing · ${remaining} unstamped`}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!walking}
                  onClick={stopWalk}
                >
                  <Square className="h-3.5 w-3.5" />
                  Hold
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link to="/lab">Custom part on Lab desk</Link>
                </Button>
              </div>
              <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {(
                  [
                    "scratch",
                    "cots",
                    "edge",
                    "sheath",
                    "stardust",
                    "solution",
                    "integration",
                    "software",
                  ] as CatalogFamily[]
                ).map((fam) => {
                  const rows = TEST_QUEUE.filter((j) => j.family === fam);
                  return (
                    <div key={fam}>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                        {FAMILY_LABEL[fam]} · {rows.length}
                      </p>
                      <ul className="grid gap-1">
                        {rows.map((j) => {
                          const hit = latestById.get(j.id);
                          const isBusy = busy === j.id;
                          const isDone = stamped.has(j.id);
                          return (
                            <li
                              key={j.id}
                              className={cn(
                                "rounded-lg border px-2.5 py-1.5 text-xs",
                                isBusy
                                  ? "border-amber/40 bg-amber/10 text-fg"
                                  : isDone
                                    ? "border-line bg-panel-2 text-fg-2"
                                    : "border-line bg-void text-fg-muted",
                              )}
                            >
                              <span className="font-medium">{j.label}</span>
                              {isBusy ? (
                                <span className="ml-2 text-amber">running</span>
                              ) : hit ? (
                                <span className="ml-2 tabular-nums text-teal">
                                  {hit.overallPercent}% {hit.verdict}
                                </span>
                              ) : (
                                <span className="ml-2 text-fg-subtle">queued</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-line bg-panel">
            <CardContent className="space-y-3 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Last gate
              </p>
              {(lastRun ?? history[0]) ? (
                <>
                  <p className="font-medium text-fg">
                    {(lastRun ?? history[0])!.intake.name}
                  </p>
                  <p className="text-xs leading-relaxed text-fg-muted">
                    {(lastRun ?? history[0])!.summary}
                  </p>
                  <PrescriptionBlock result={(lastRun ?? history[0])!} compact />
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/lab">Open on Lab desk</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/trail">Open trail</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/notebook">Notes</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-fg-muted">
                  Waiting. Hit Continue testing — they walk the queue and keep stamping.
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          {(
            [
              {
                to: "/sheath" as const,
                label: "The Sheath",
                sub: "House of the brain",
                body: "Firewall. Command decoupling. Material is the air-gap.",
                icon: Shield,
              },
              {
                to: "/stardust" as const,
                label: "Stardust",
                sub: "Energy web · muscle path",
                body: "Readiness, apportionment, micro-pneumatics at the joints.",
                icon: Sparkles,
              },
              {
                to: "/lab" as const,
                label: "Product Lab",
                sub: "Further down this rack",
                body: "Score parts. Hardware gate. Not the Intelligence Fleet.",
                icon: FlaskConical,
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
          <p className="text-sm text-fg-muted">
            Use this so the team knows what they are building. Not the Intelligence specialist
            cards.
          </p>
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

        <Card className="border-line bg-panel/60">
          <CardContent className="space-y-2 p-5 text-sm leading-relaxed text-fg-muted">
            <p className="font-semibold text-fg">Stack (COTS + software)</p>
            <p>
              Isaac Sim · Isaac ROS · Ollama on edge · Festo/Clippard valves · Parker/Nitto
              micro-compressors · platinum-cure silicone · PVDF piezo · LTO-class core. Full
              write-up:{" "}
              <code className="text-teal">docs/architecture/ROBOTICS_DIVISION.md</code>
            </p>
          </CardContent>
        </Card>
      </div>
    </AthanorShell>
  );
}
