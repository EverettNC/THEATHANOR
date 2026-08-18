import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Hammer,
  Sparkles,
  Sparkles,
  ShieldX,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { evaluateProduct } from "@/lib/lab/evaluate";
import { useProductLabStore } from "@/lib/lab/store";
import { buildTestNotebookEntries } from "@/lib/lab/write-test-notes";
import {
  CATEGORY_LABELS,
  TARGET_LABELS,
  emptyIntake,
  type LabEvaluation,
  type ProductCategory,
  type ProductIntake,
  type TargetSystem,
  type Verdict,
} from "@/lib/lab/types";
import { useLabStore } from "@/lib/research/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { PrescriptionBlock } from "@/components/athanor/prescription-block";
import { FirstArticleSheet } from "@/components/athanor/first-article-sheet";
import { stampFirstArticle } from "@/lib/lab/first-article";
import { SOLUTIONS } from "@/lib/lab/solutions";
import {
  catalogIdFromPartNumber,
  nextSolutionJob,
  runDeskJob,
  stampedCatalogIds,
} from "@/lib/lab/test-queue";
import { SOLUTIONS } from "@/lib/lab/solutions";
import {
  catalogIdFromPartNumber,
  nextSolutionJob,
  runDeskJob,
  stampedCatalogIds,
} from "@/lib/lab/test-queue";
import { ReadButton } from "@/components/research/read-aloud";
import {
  centralLabSpeechText,
  evaluationToSpeechText,
} from "@/lib/lab/speak";
import { EXPERTS } from "@/lib/research/experts";
import { EXPERTS } from "@/lib/research/experts";

function verdictMeta(v: Verdict) {
  switch (v) {
    case "proceed-validated":
      return {
        label: "PROCEED · VALIDATED",
        className: "border-green/40 bg-green/10 text-green",
        Icon: CheckCircle2,
      };
    case "proceed-paper":
      return {
        label: "PROCEED · PAPER",
        className: "border-teal/40 bg-teal-dim/40 text-teal",
        Icon: CheckCircle2,
      };
    case "caution":
      return {
        label: "CAUTION",
        className: "border-amber/40 bg-amber-dim/50 text-amber",
        Icon: AlertTriangle,
      };
    case "hold":
      return {
        label: "HOLD",
        className: "border-blue/40 bg-blue/10 text-blue",
        Icon: ClipboardList,
      };
    case "reject":
      return {
        label: "REJECT",
        className: "border-red/40 bg-red/10 text-red",
        Icon: XCircle,
      };
  }
}

function ScoreRing({
  percent,
  label,
  tone,
}: {
  percent: number;
  label: string;
  tone: "overall" | "evidence";
}) {
  const color =
    tone === "evidence"
      ? percent >= 60
        ? "text-teal"
        : "text-amber"
      : percent >= 75
        ? "text-green"
        : percent >= 55
          ? "text-amber"
          : "text-red";
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={cn(
          "flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-line bg-panel-2 font-display",
          color,
        )}
        style={{
          borderColor:
            percent >= 75
              ? "rgba(91,232,129,0.55)"
              : percent >= 55
                ? "rgba(232,168,56,0.55)"
                : "rgba(255,90,90,0.5)",
        }}
      >
        <span className="text-2xl font-bold tabular-nums">{percent}%</span>
      </div>
      <span className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
        {label}
      </span>
    </div>
  );
}

function ResultPanel({ result }: { result: LabEvaluation }) {
  const meta = verdictMeta(result.verdict);
  const Icon = meta.Icon;
  const offerings =
    result.offerings ??
    result.specialistScores
      .filter((s) => (s.researchOptions?.length ?? 0) > 0)
      .map((s) => ({
        expertId: s.expertId,
        role: s.shortTitle,
        items: s.researchOptions ?? [],
      }));

  return (
    <div className="space-y-5">
      <Card className="border-line bg-panel">
        <CardContent className="space-y-5 p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={meta.className}>
                  <Icon className="mr-1 h-3.5 w-3.5" />
                  {meta.label}
                </Badge>
                <Badge variant="default">Architecture gate</Badge>
                {result.trailRunNumber != null ? (
                  <Badge variant="accent">Trail #{result.trailRunNumber}</Badge>
                ) : null}
              </div>
              <h2 className="font-display text-xl font-semibold text-fg md:text-2xl">
                {result.intake.name || "Unnamed part"}
              </h2>
              <ReadButton
                text={evaluationToSpeechText(result)}
                label={result.intake.name || "Lab result"}
                actionLabel="Read"
              />
              <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">{result.summary}</p>
              {result.verdictRule ? (
                <p className="max-w-2xl text-[11px] leading-relaxed text-fg-subtle">
                  {result.verdictRule}
                </p>
              ) : null}
              {result.closureNote ? (
                <p
                  className={cn(
                    "max-w-2xl text-[11px] leading-relaxed",
                    result.closurePass ? "text-green" : "text-red",
                  )}
                >
                  <strong>Closure:</strong>{" "}
                  {result.closurePass ? "PASS" : "FAIL"} ·{" "}
                  {result.closureCornersPass ?? "?"}/{result.closureCornersTotal ?? "?"} corners ·{" "}
                  {result.closureNote.split("\n")[0]}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-4">
              <ScoreRing percent={result.overallPercent} label="Fit score" tone="overall" />
              <ScoreRing
                percent={result.sourcingPercent ?? result.evidencePercent}
                label="Sourcing"
                tone="evidence"
              />
              <ScoreRing
                percent={result.empiricalPercent ?? 0}
                label="Empirical"
                tone="evidence"
              />
            </div>
          </div>

          {(result.blockers.length > 0 || result.nextActions.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {result.blockers.length > 0 && (
                <div className="rounded-xl border border-red/25 bg-red/5 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red">
                    <ShieldX className="h-3.5 w-3.5" />
                    Risks / blockers
                  </p>
                  <ul className="space-y-1.5 text-sm text-fg-2">
                    {result.blockers.map((b) => (
                      <li key={b} className="leading-snug">
                        · {b}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.nextActions.length > 0 && (
                <div className="rounded-xl border border-amber/25 bg-amber/5 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber">
                    Gaps to close
                  </p>
                  <p className="mb-2 text-[11px] text-fg-subtle">
                    Package holes — separate from offerings below.
                  </p>
                  <ul className="space-y-1.5 text-sm text-fg-2">
                    {result.nextActions.map((a) => (
                      <li key={a} className="leading-snug">
                        · {a}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <PrescriptionBlock result={result} />

      {/* ── SEPARATE: what specialists are offering ── */}
      <Card className="border-teal/30 bg-teal/5">
        <CardContent className="space-y-4 p-5 md:p-6">
          <div>
            <h3 className="font-display text-base font-semibold text-fg">
              Specialist offerings
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted">
              Design forks from the lab research library — what they want you to consider updating.
              Not the score. Not invented measurements. Pick a fork → put it in the package → re-test.
            </p>
          </div>
          {offerings.length === 0 ? (
            <p className="text-sm text-fg-subtle">
              No library offerings matched this run. Expand knowledge or use Intelligence Research.
            </p>
          ) : (
            <div className="space-y-4">
              {offerings.map((o) => (
                <div
                  key={o.expertId}
                  className="rounded-xl border border-teal/20 bg-panel/80 px-4 py-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal">
                    {o.role}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm text-fg-2">
                    {o.items.map((item) => (
                      <li key={item} className="leading-snug">
                        · {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-fg-subtle">
            Full offerings also land in Notebook as{" "}
            <span className="text-fg-muted">Offerings · Run #…</span>
          </p>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-fg-subtle">
          Role scores ({result.specialistScores.length})
        </h3>
        <p className="text-[11px] text-fg-subtle">
          Score layer only — findings, risks, gaps. Offerings are in the section above.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {result.specialistScores.map((s) => (
            <Card key={s.expertId} className="border-line bg-panel">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-fg">{s.shortTitle}</p>
                    <p className="text-xs text-fg-subtle">Score axis</p>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        "font-display text-xl font-bold tabular-nums",
                        s.score >= 75 ? "text-green" : s.score >= 60 ? "text-amber" : "text-red",
                      )}
                    >
                      {s.score}%
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-fg-subtle">
                      conf {s.confidence}%
                    </p>
                  </div>
                </div>
                {s.findings.filter((f) => !/^Research option:/i.test(f)).length > 0 && (
                  <ul className="space-y-1 text-xs text-fg-muted">
                    {s.findings
                      .filter((f) => !/^Research option:/i.test(f))
                      .map((f) => (
                        <li key={f}>✓ {f}</li>
                      ))}
                  </ul>
                )}
                {s.risks.length > 0 && (
                  <ul className="space-y-1 text-xs text-red/90">
                    {s.risks.map((r) => (
                      <li key={r}>! {r}</li>
                    ))}
                  </ul>
                )}
                {s.workingPath ? (
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber">
                      USE THIS
                    </p>
                    <p className="text-xs leading-snug text-fg-2">{s.workingPath}</p>
                    {s.alternate ? (
                      <p className="mt-1 text-xs leading-snug text-fg-muted">{s.alternate}</p>
                    ) : null}
                    {s.third ? (
                      <p className="mt-1 text-xs leading-snug text-fg-muted">{s.third}</p>
                    ) : null}
                    {s.third ? (
                      <p className="mt-1 text-xs leading-snug text-fg-muted">{s.third}</p>
                    ) : null}
                  </div>
                ) : null}
                {s.requiredNext.filter((n) => !/research option/i.test(n)).length > 0 && (
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber">
                      Gaps
                    </p>
                    <ul className="space-y-1 text-xs text-fg-3">
                      {s.requiredNext
                        .filter((n) => !/research option/i.test(n))
                        .map((n) => (
                          <li key={n}>→ {n}</li>
                        ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-fg-subtle">
        Gate = score + trail. Under 95% a role files three options to test. Offerings =
        research-library forks. Live multi-agent prose = Intelligence → Research + Conductor.
      </p>
    </div>
  );
}

export function ProductLabDesk({
  central = false,
}: {
  /** Home / main room — you are already in. */
  central?: boolean;
}) {
  const [intake, setIntake] = useState<ProductIntake>(emptyIntake);
  const [result, setResult] = useState<LabEvaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const addEvaluation = useProductLabStore((s) => s.addEvaluation);
  const history = useProductLabStore((s) => s.history);
  const firstArticle = useProductLabStore((s) => s.firstArticle);
  const removeEvaluation = useProductLabStore((s) => s.removeEvaluation);
  const addNotebook = useLabStore((s) => s.addNotebook);

  const categories = useMemo(
    () => Object.entries(CATEGORY_LABELS) as [ProductCategory, string][],
    [],
  );
  const targets = useMemo(
    () => Object.entries(TARGET_LABELS) as [TargetSystem, string][],
    [],
  );

  function setField<K extends keyof ProductIntake>(key: K, value: ProductIntake[K]) {
    setIntake((prev) => ({ ...prev, [key]: value }));
  }

  function setClaim(key: keyof ProductIntake["claims"], value: boolean) {
    setIntake((prev) => ({
      ...prev,
      claims: { ...prev.claims, [key]: value },
    }));
  }

  function runLab() {
    setError(null);
    if (!intake.name.trim()) {
      setError("Name the product / part.");
      return;
    }
    if (!intake.useCase.trim() && !intake.specs.trim()) {
      setError("Add a use case or specs — empty submissions get held.");
      return;
    }
    const ev = evaluateProduct(intake);
    const stamped = addEvaluation(ev);
    setResult(stamped);

    // Notebook after trail stamp so run # / Δ land in the note
    const notes = buildTestNotebookEntries(stamped);
    for (const n of notes) {
      addNotebook(n);
    }
    const run =
      stamped.trailRunNumber != null ? `#${stamped.trailRunNumber}` : "run";
    toast.success(
      `Trail ${run} · ${stamped.overallPercent}% ${stamped.verdict} · ${notes.length} notes`,
    );
  }

  function loadHistory(ev: LabEvaluation) {
    setIntake(ev.intake);
    setResult(ev);
  }

  function resetForm() {
    setIntake(emptyIntake());
    setResult(null);
    setError(null);
  }

  function buildOne() {
    setError(null);
    const stamped = stampFirstArticle();
    setIntake(stamped.intake);
    setResult(stamped);
    const run =
      stamped.trailRunNumber != null ? `#${stamped.trailRunNumber}` : "run";
    toast.success(
      `Built one · ${run} · ${stamped.overallPercent}% ${stamped.verdict}`,
    );
  }

  function testQejc() {
    setError(null);
    const stamped = runDeskJob("qejc-01");
    setIntake(stamped.intake);
    setResult(stamped);
    const run =
      stamped.trailRunNumber != null ? `#${stamped.trailRunNumber}` : "run";
    toast.success(
      `QEJC-01 · ${run} · ${stamped.overallPercent}% ${stamped.verdict} · under 95% files three options`,
    );
  }

  const stampedIds = stampedCatalogIds(history);
  const solutionPending = nextSolutionJob(stampedIds);
  const latestBySolution = new Map(
    history.flatMap((ev) => {
      const id = catalogIdFromPartNumber(ev.intake.partNumber);
      return id ? ([[id, ev]] as const) : [];
    }),
  );

  function workSolutions() {
    setError(null);
    const done = stampedCatalogIds(useProductLabStore.getState().history);
    const pending = SOLUTIONS.filter((s) => !done.has(s.id));
    if (pending.length === 0) {
      toast.message("All six system packages already stamped. Re-run only if the package changes.");
      return;
    }
    let last = null as LabEvaluation | null;
    for (const spec of pending) {
      last = runDeskJob(spec.id);
    }
    if (last) {
      setIntake(last.intake);
      setResult(last);
    }
    toast.success(
      `Stamped ${pending.length} system package${pending.length === 1 ? "" : "s"} the market does not sell as a kit.`,
    );
  }

  function testQejc() {
    setError(null);
    const stamped = runDeskJob("qejc-01");
    setIntake(stamped.intake);
    setResult(stamped);
    const run =
      stamped.trailRunNumber != null ? `#${stamped.trailRunNumber}` : "run";
    toast.success(
      `QEJC-01 · ${run} · ${stamped.overallPercent}% ${stamped.verdict} · under 95% files three options`,
    );
  }

  const stampedIds = stampedCatalogIds(history);
  const solutionPending = nextSolutionJob(stampedIds);
  const latestBySolution = new Map(
    history.flatMap((ev) => {
      const id = catalogIdFromPartNumber(ev.intake.partNumber);
      return id ? ([[id, ev]] as const) : [];
    }),
  );

  function workSolutions() {
    setError(null);
    const done = stampedCatalogIds(useProductLabStore.getState().history);
    const pending = SOLUTIONS.filter((s) => !done.has(s.id));
    if (pending.length === 0) {
      toast.message("All six system packages already stamped. Re-run only if the package changes.");
      return;
    }
    let last = null as LabEvaluation | null;
    for (const spec of pending) {
      last = runDeskJob(spec.id);
    }
    if (last) {
      setIntake(last.intake);
      setResult(last);
    }
    toast.success(
      `Stamped ${pending.length} system package${pending.length === 1 ? "" : "s"} the market does not sell as a kit.`,
    );
  }

  return (
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">
              {central ? "Central Lab · you're in" : "Robotics · Product Lab"}
            </Badge>
            <Badge variant="accent">Real gate · not research theater</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">
            {central ? "Central Lab" : "Product Lab"}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            <strong className="text-fg">
              {central ? "You are in the desk." : "Your test desk."}
            </strong>{" "}
            Build one is the left-arm zone first article — forks locked, no fake MPN. Or enter a
            part, hit run — specialists score fit %. Under 95% they file three options to
            test. Brand-new duty has no vendor. Stamp the{" "}
            <Link to="/trail" className="text-teal underline-offset-2 hover:underline">
              Test trail
            </Link>
            , and write notes into the{" "}
            <Link to="/notebook" className="text-teal underline-offset-2 hover:underline">
              Notebook
            </Link>
            . Conductor API key powers deeper Research consults; this gate runs even offline.
          </p>
          <div className="flex flex-wrap gap-2">
            <ReadButton
              text={
                result
                  ? evaluationToSpeechText(result)
                  : centralLabSpeechText(firstArticle)
              }
              label={result ? result.intake.name : "Central Lab"}
              actionLabel="Read"
              prominent
              size="default"
              variant="accent"
            />
            <Button type="button" size="sm" variant="secondary" onClick={buildOne}>
              <Hammer className="h-3.5 w-3.5" />
              {firstArticle ? "Rebuild first article" : "Build one · left-arm zone"}
            </Button>
            <Button type="button" size="sm" variant="accent" onClick={testQejc}>
              <FlaskConical className="h-3.5 w-3.5" />
              Put testers on QEJC-01
            </Button>
            <Button type="button" size="sm" variant="accent" onClick={workSolutions}>
              <Sparkles className="h-3.5 w-3.5" />
              {solutionPending
                ? `Work solutions · ${SOLUTIONS.filter((s) => !stampedIds.has(s.id)).length} unstamped`
                : "Solutions stamped"}
            </Button>
            <Button type="button" size="sm" variant="accent" onClick={testQejc}>
              <FlaskConical className="h-3.5 w-3.5" />
              Put testers on QEJC-01
            </Button>
            <Button type="button" size="sm" variant="accent" onClick={workSolutions}>
              <Sparkles className="h-3.5 w-3.5" />
              {solutionPending
                ? `Work solutions · ${SOLUTIONS.filter((s) => !stampedIds.has(s.id)).length} unstamped`
                : "Solutions stamped"}
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/trail">Open test trail</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/notebook">Open their notes</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/conductor">Conductor (API)</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/papers">Everett’s papers</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/robotics">
                Robotics
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </header>

        <section aria-label="Who runs the test" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-fg">
                Test crew · they run the gate
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-fg-subtle">
                Hit Run test and these eight score the part. Central Lab testers. Not the
                Without Regret office team.
              </p>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link to="/team">Open the crew</Link>
            </Button>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {EXPERTS.map((e) => (
              <li key={e.id} className="rounded-lg border border-line bg-panel px-3 py-3">
                <p className="text-sm font-semibold text-fg">{e.name}</p>
                <p className="text-xs text-fg-subtle">{e.shortTitle}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-3">{e.title}</p>
              </li>
            ))}
          </ul>
        </section>

        <Card className="border-teal/30 bg-panel">
          <CardContent className="space-y-3 p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-teal">
                  Not on the market
                </p>
                <h2 className="font-display text-lg font-semibold text-fg">
                  System packages
                </h2>
              </div>
              <Button type="button" size="sm" variant="accent" onClick={workSolutions}>
                <Sparkles className="h-3.5 w-3.5" />
                Test them
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-fg-subtle">
              Vendors sell pieces. These are kits nobody ships. Class only. No fake MPN.
              Empirical 0 until a coupon exists.
            </p>
            <ul className="grid gap-2 md:grid-cols-2">
              {SOLUTIONS.map((s) => {
                const hit = latestBySolution.get(s.id);
                return (
                  <li
                    key={s.id}
                    className="rounded-lg border border-line bg-panel-2 px-3 py-2"
                  >
                    <p className="text-sm font-semibold text-fg">{s.name}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-fg-3">{s.gap}</p>
                    {hit ? (
                      <p className="mt-1 font-mono text-[11px] text-teal">
                        #{hit.trailRunNumber ?? "—"} · {hit.overallPercent}% · {hit.verdict}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-fg-subtle">unstamped</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* Intake */}
          <Card className="border-line bg-panel h-fit">
            <CardContent className="space-y-4 p-5 md:p-6">
              <div className="flex items-center gap-2 text-fg">
                <Beaker className="h-4 w-4 text-amber" />
                <h2 className="font-display text-lg font-semibold">Intake</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-fg-3 sm:col-span-2">
                  Product / part name *
                  <Input
                    value={intake.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="e.g. Parker miniature diaphragm compressor"
                    className="mt-1"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-fg-3">
                  Vendor
                  <Input
                    value={intake.vendor}
                    onChange={(e) => setField("vendor", e.target.value)}
                    placeholder="Parker / Festo / Smooth-On…"
                    className="mt-1"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-fg-3">
                  Part number
                  <Input
                    value={intake.partNumber}
                    onChange={(e) => setField("partNumber", e.target.value)}
                    placeholder="SKU / MPN"
                    className="mt-1"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-fg-3">
                  Category
                  <select
                    value={intake.category}
                    onChange={(e) => setField("category", e.target.value as ProductCategory)}
                    className="mt-1 flex h-10 w-full rounded-md border border-line bg-panel-2 px-3 text-sm text-fg"
                  >
                    {categories.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-medium text-fg-3">
                  Target system
                  <select
                    value={intake.targetSystem}
                    onChange={(e) => setField("targetSystem", e.target.value as TargetSystem)}
                    className="mt-1 flex h-10 w-full rounded-md border border-line bg-panel-2 px-3 text-sm text-fg"
                  >
                    {targets.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-fg-3">
                Use case *
                <Textarea
                  value={intake.useCase}
                  onChange={(e) => setField("useCase", e.target.value)}
                  placeholder="Where it sits (joint, Sheath stack, energy web…), duty cycle, human contact, why this part."
                  rows={3}
                  className="mt-1"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-fg-3">
                Specs / datasheet claims *
                <Textarea
                  value={intake.specs}
                  onChange={(e) => setField("specs", e.target.value)}
                  placeholder="Pressure, flow, voltage, Shore, temp, size, cycles, interface, noise…"
                  rows={4}
                  className="mt-1"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-fg-3">
                Datasheet link or note
                <Input
                  value={intake.datasheetNote}
                  onChange={(e) => setField("datasheetNote", e.target.value)}
                  placeholder="URL or ‘PDF on desk / Digi-Key p/n…’"
                  className="mt-1"
                />
              </label>

              <fieldset className="space-y-2 rounded-xl border border-line bg-panel-2/50 p-3">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                  Claims
                </legend>
                {(
                  [
                    ["cotsAvailable", "COTS / buyable now"],
                    ["datasheetInHand", "Datasheet in hand"],
                    ["traumaAwareCompliance", "Trauma-aware / yields on contact"],
                    ["decentralizedFriendly", "Decentralized / no single heart"],
                    ["offlineEdgeOk", "Works offline / edge"],
                    ["isolationSafe", "Preserves mind–body isolation"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2 text-sm text-fg-2"
                  >
                    <input
                      type="checkbox"
                      checked={intake.claims[key]}
                      onChange={(e) => setClaim(key, e.target.checked)}
                      className="h-4 w-4 rounded border-line accent-teal"
                    />
                    {label}
                  </label>
                ))}
              </fieldset>

              {error && (
                <p className="rounded-lg border border-red/30 bg-red/10 px-3 py-2 text-sm text-red">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" variant="accent" onClick={buildOne}>
                  <Hammer className="h-4 w-4" />
                  {firstArticle ? "Rebuild first article" : "Build one"}
                </Button>
                <Button type="button" variant="secondary" onClick={runLab}>
                  <FlaskConical className="h-4 w-4" />
                  Run test
                </Button>
                <Button type="button" variant="ghost" onClick={resetForm}>
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <div className="space-y-4">
            {firstArticle || result?.intake.partNumber === "STARDUST-FA-ARM-L" ? (
              <FirstArticleSheet
                lock={firstArticle}
                result={
                  result?.intake.partNumber === "STARDUST-FA-ARM-L" ? result : null
                }
              />
            ) : null}
            {result ? (
              <ResultPanel result={result} />
            ) : (
              <Card className="border-dashed border-line-2 bg-panel/60">
                <CardContent className="flex min-h-[280px] flex-col items-center justify-center gap-3 p-8 text-center">
                  <FlaskConical className="h-8 w-8 text-fg-subtle" />
                  <p className="max-w-sm text-sm text-fg-muted">
                    Fill intake and run the panel. Each specialist returns a %, findings, risks, and
                    required next steps. Overall fit % is the lab answer.
                  </p>
                </CardContent>
              </Card>
            )}

            {history.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                    Trail · recent ({history.length})
                  </h3>
                  <Link
                    to="/trail"
                    className="text-[11px] text-teal underline-offset-2 hover:underline"
                  >
                    Full trail
                  </Link>
                </div>
                <ul className="space-y-1.5">
                  {history.slice(0, 8).map((h) => {
                    const m = verdictMeta(h.verdict);
                    return (
                      <li
                        key={h.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-sm"
                      >
                        <button
                          type="button"
                          onClick={() => loadHistory(h)}
                          className="min-w-0 flex-1 text-left hover:text-teal"
                        >
                          <span className="font-mono text-[11px] text-fg-subtle">
                            {h.trailRunNumber != null ? `#${h.trailRunNumber}` : "·"}{" "}
                          </span>
                          <span className="font-medium text-fg">{h.intake.name}</span>
                          <span className="ml-2 tabular-nums text-fg-subtle">
                            {h.overallPercent}% · {m.label}
                            {h.trailFitDelta != null
                              ? ` · Δ${h.trailFitDelta > 0 ? "+" : ""}${h.trailFitDelta}`
                              : ""}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            removeEvaluation(h.id);
                            if (result?.id === h.id) setResult(null);
                          }}
                          className="text-xs text-fg-subtle hover:text-red"
                        >
                          drop
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
  );
}
