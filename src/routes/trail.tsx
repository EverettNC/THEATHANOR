import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Download,
  FlaskConical,
  GitBranch,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  DatabaseBackup,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProductLabStore } from "@/lib/lab/store";
import {
  formatFitDelta,
  subjectFromEvaluation,
  trailBySubject,
  trailChronological,
  type TrailFamily,
} from "@/lib/lab/trail";
import type { LabEvaluation, Verdict } from "@/lib/lab/types";
import {
  buildDurableBundle,
  type DurableBundle,
  vaultAllRuns,
} from "@/lib/lab/vault";
import { useLabStore } from "@/lib/research/store";
import { syncNotebookFromTrail } from "@/lib/lab/record-lab-run";
import { downloadTextFile } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/trail")({
  ...pageHead("Test trail"),
  component: TestTrailPage,
});

type Filter = "all" | TrailFamily;

function verdictClass(v: Verdict): string {
  switch (v) {
    case "proceed-validated":
    case "proceed-paper":
      return "text-teal";
    case "caution":
      return "text-amber";
    case "hold":
      return "text-orange-400";
    case "reject":
      return "text-red";
    default:
      return "text-fg-muted";
  }
}

function TestTrailPage() {
  const history = useProductLabStore((s) => s.history);
  const nextRunNumber = useProductLabStore((s) => s.nextRunNumber);
  const lastId = useProductLabStore((s) => s.lastId);
  const archivedHistory = useProductLabStore((s) => s.archivedHistory);
  const exportMarkdown = useProductLabStore((s) => s.exportMarkdown);
  const removeEvaluation = useProductLabStore((s) => s.removeEvaluation);
  const clearHistory = useProductLabStore((s) => s.clearHistory);
  const importHistory = useProductLabStore((s) => s.importHistory);
  const restoreFromVault = useProductLabStore((s) => s.restoreFromVault);
  const notebook = useLabStore((s) => s.notebook);
  const addNotebookMany = useLabStore((s) => s.addNotebookMany);
  const fileRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const chrono = useMemo(() => trailChronological(history), [history]);
  const filtered = useMemo(
    () =>
      filter === "all"
        ? chrono
        : chrono.filter((e) => subjectFromEvaluation(e).family === filter),
    [chrono, filter],
  );
  const bySubject = useMemo(() => trailBySubject(history), [history]);
  const selected =
    filtered.find((e) => e.id === selectedId) ??
    filtered[filtered.length - 1] ??
    null;

  const exportTrail = () => {
    if (!history.length) {
      toast.error("No runs yet — run a test first");
      return;
    }
    const md = exportMarkdown();
    const name = `athanor-test-trail-${new Date().toISOString().slice(0, 10)}.md`;
    const ok = downloadTextFile(name, md);
    if (ok) toast.success("Trail exported");
    else {
      void navigator.clipboard?.writeText(md).then(
        () => toast.success("Download blocked — trail copied to clipboard"),
        () => toast.error("Could not export trail"),
      );
    }
  };

  const exportJsonBackup = () => {
    const bundle = buildDurableBundle(history, nextRunNumber, lastId, notebook);
    const name = `athanor-lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const ok = downloadTextFile(name, JSON.stringify(bundle, null, 2));
    if (ok) toast.success(`JSON backup downloaded (${history.length} runs · ${notebook.length} notes)`);
    else toast.error("Could not download backup");
  };

  const restoreVault = async () => {
    setBusy(true);
    try {
      const n = await restoreFromVault();
      const notes = syncNotebookFromTrail();
      // Also pull vault note count
      const vaultRuns = await vaultAllRuns();
      toast.success(
        `Vault restore: ${n} runs in trail · vault holds ${vaultRuns.length} · notes +${notes.restored}`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Vault restore failed");
    } finally {
      setBusy(false);
    }
  };

  const restoreSoftArchive = () => {
    if (!archivedHistory.length) {
      toast.message("No soft-archived runs in this browser");
      return;
    }
    const n = importHistory(archivedHistory);
    toast.success(`Restored ${archivedHistory.length} archived runs → trail now ${n}`);
  };

  const importJsonFile = async (file: File) => {
    setBusy(true);
    try {
      const text = await file.text();
      const raw = JSON.parse(text) as DurableBundle | { state?: { history?: LabEvaluation[] } };
      let runs: LabEvaluation[] = [];
      let notes: Array<{ title: string; body: string; tags: string[]; expertId?: string }> = [];
      let next: number | undefined;

      if ("productLab" in raw && raw.productLab) {
        runs = raw.productLab.history ?? [];
        next = raw.productLab.nextRunNumber;
        notes = raw.intelligence?.notebook ?? [];
      } else if ("state" in raw && raw.state && Array.isArray(raw.state.history)) {
        // raw zustand persist shape
        runs = raw.state.history;
        next = (raw.state as { nextRunNumber?: number }).nextRunNumber;
      } else if (Array.isArray((raw as { history?: LabEvaluation[] }).history)) {
        runs = (raw as { history: LabEvaluation[] }).history;
      }

      if (!runs.length && !notes.length) {
        toast.error("File has no trail history or notebook notes");
        return;
      }
      const total = importHistory(runs, next);
      if (notes.length) {
        addNotebookMany(
          notes.map((n) => ({
            title: n.title,
            body: n.body,
            tags: n.tags ?? ["imported"],
            expertId: n.expertId as never,
          })),
        );
      }
      syncNotebookFromTrail();
      toast.success(`Imported ${runs.length} runs · trail now ${total} · notes ${notes.length}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "stardust", label: "Stardust" },
    { id: "sheath", label: "Sheath" },
    { id: "lab", label: "Lab freeform" },
    { id: "integration", label: "Integration" },
  ];

  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Robotics · Test trail</Badge>
            <Badge variant="accent">Audit log · not research theater</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">
            Test trail
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            Ordered record of every Product Lab architecture-gate run. Same subject lanes stack so you
            can see fit move over time — Stardust pillars, Sheath phases, freeform parts. Notebook
            holds the long notes; this is the{" "}
            <strong className="text-fg">trail</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="accent" onClick={exportTrail}>
              <Download className="h-3.5 w-3.5" />
              Export trail (.md)
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={exportJsonBackup}>
              <Download className="h-3.5 w-3.5" />
              Download JSON backup
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importJsonFile(f);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => void restoreVault()}
            >
              <DatabaseBackup className="h-3.5 w-3.5" />
              Restore IndexedDB vault
            </Button>
            {archivedHistory.length > 0 ? (
              <Button type="button" size="sm" variant="secondary" onClick={restoreSoftArchive}>
                Undo soft-clear ({archivedHistory.length})
              </Button>
            ) : null}
            <Button asChild size="sm" variant="secondary">
              <Link to="/lab">
                <FlaskConical className="h-3.5 w-3.5" />
                Product Lab
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/stardust">
                <Sparkles className="h-3.5 w-3.5" />
                Stardust
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/sheath">
                <Shield className="h-3.5 w-3.5" />
                Sheath
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/notebook">Notebook notes</Link>
            </Button>
            {history.length > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-red"
                onClick={() => {
                  if (
                    typeof window !== "undefined" &&
                    window.confirm(
                      `Soft-clear trail (${history.length} runs)? Runs stay in IndexedDB vault + archive — use Restore vault / Undo soft-clear.`,
                    )
                  ) {
                    clearHistory();
                    setSelectedId(null);
                    toast.message("Trail soft-cleared — vault still holds runs");
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Soft-clear trail
              </Button>
            ) : null}
          </div>
          <p className="text-[11px] text-fg-subtle">
            Trail is mirrored to IndexedDB vault (survives localStorage quota / host split). Prefer{" "}
            <strong className="text-fg-muted">http://127.0.0.1:8080</strong> or{" "}
            <strong className="text-fg-muted">http://localhost:8080</strong> — pick one and stick to
            it; they are different browser storage buckets.
          </p>
        </header>

        {/* Stats */}
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Runs logged" value={String(history.length)} />
          <Stat label="Subject lanes" value={String(bySubject.size)} />
          <Stat
            label="Latest fit"
            value={
              chrono.length
                ? `${chrono[chrono.length - 1]!.overallPercent}%`
                : "—"
            }
          />
          <Stat
            label="Latest verdict"
            value={
              chrono.length
                ? chrono[chrono.length - 1]!.verdict.toUpperCase()
                : "—"
            }
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                filter === f.id
                  ? "border-teal/50 bg-teal/15 text-fg"
                  : "border-line bg-panel text-fg-3 hover:border-line-2 hover:text-fg",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {history.length === 0 ? (
          <Card className="border-dashed border-line-2 bg-panel/60">
            <CardContent className="flex min-h-[220px] flex-col items-center justify-center gap-3 p-8 text-center">
              <GitBranch className="h-8 w-8 text-fg-subtle" />
              <p className="max-w-md text-sm text-fg-muted">
                No runs in <strong className="text-fg">this browser</strong> yet. Active desk is{" "}
                <Link to="/lab" className="text-teal underline-offset-2 hover:underline">
                  Product Lab → Current testing
                </Link>
                . Load a package → Run test. Or restore earlier work below (Vault / Import JSON).
                Stick to <code className="text-fg-2">127.0.0.1:8080</code> so storage does not split.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="accent" size="sm">
                  <Link to="/lab">Current testing (Lab)</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link to="/stardust">Test Stardust</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link to="/sheath">Test Sheath</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            {/* Chronological trail */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Chronological · {filtered.length} run{filtered.length === 1 ? "" : "s"}
              </h2>
              <ol className="relative space-y-0 border-l border-line pl-4">
                {filtered.map((ev) => {
                  const sub = subjectFromEvaluation(ev);
                  const active = selected?.id === ev.id;
                  const n = ev.trailRunNumber ?? "·";
                  const delta = formatFitDelta(ev.trailFitDelta);
                  return (
                    <li key={ev.id} className="relative pb-4">
                      <span
                        className={cn(
                          "absolute -left-[1.3rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-void",
                          active ? "bg-teal" : "bg-fg-subtle",
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedId(ev.id)}
                        className={cn(
                          "w-full rounded-xl border px-3 py-2.5 text-left transition-colors",
                          active
                            ? "border-teal/40 bg-teal/10"
                            : "border-line bg-panel hover:border-line-2 hover:bg-panel-2",
                        )}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-mono text-xs text-fg-subtle">
                            #{n} · {new Date(ev.createdAt).toLocaleString()}
                          </span>
                          <span
                            className={cn(
                              "font-mono text-sm font-semibold uppercase",
                              verdictClass(ev.verdict),
                            )}
                          >
                            {ev.overallPercent}% · {ev.verdict}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-fg">{sub.label}</p>
                        <p className="truncate text-xs text-fg-muted">
                          {ev.intake.partNumber || ev.intake.name}
                          {ev.trailFitDelta != null ? (
                            <span className="text-fg-3">
                              {" "}
                              · Δ {delta} pp vs prior
                            </span>
                          ) : (
                            <span className="text-fg-3"> · first in lane</span>
                          )}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Detail + subject lanes */}
            <div className="space-y-4">
              {selected ? <RunDetail ev={selected} onDrop={removeEvaluation} /> : null}

              <Card className="border-line bg-panel">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Subject lanes</CardTitle>
                  <p className="text-xs text-fg-muted">
                    Progression on the same package / pillar
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[...bySubject.entries()].map(([key, runs]) => {
                    const label = subjectFromEvaluation(runs[0]!).label;
                    if (
                      filter !== "all" &&
                      subjectFromEvaluation(runs[0]!).family !== filter
                    ) {
                      return null;
                    }
                    const first = runs[0]!;
                    const last = runs[runs.length - 1]!;
                    const span = last.overallPercent - first.overallPercent;
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-line bg-panel-2/50 px-3 py-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-fg">{label}</p>
                          <span className="font-mono text-[11px] text-fg-subtle">
                            {runs.length} run{runs.length === 1 ? "" : "s"}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-xs text-fg-3">
                          {runs
                            .map(
                              (r) =>
                                `${r.overallPercent}% ${r.verdict.slice(0, 4)}`,
                            )
                            .join(" → ")}
                        </p>
                        {runs.length > 1 ? (
                          <p className="mt-0.5 text-[11px] text-fg-subtle">
                            Lane span {span > 0 ? "+" : ""}
                            {span} pp · first {first.overallPercent}% → latest{" "}
                            {last.overallPercent}%
                          </p>
                        ) : null}
                        <button
                          type="button"
                          className="mt-1 text-[11px] text-teal underline-offset-2 hover:underline"
                          onClick={() => setSelectedId(last.id)}
                        >
                          Jump to latest
                          <ArrowRight className="ml-0.5 inline h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AthanorShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
        {label}
      </p>
      <p className="mt-1 font-mono text-xl font-semibold text-fg">{value}</p>
    </div>
  );
}

function RunDetail({
  ev,
  onDrop,
}: {
  ev: LabEvaluation;
  onDrop: (id: string) => void;
}) {
  const sub = subjectFromEvaluation(ev);
  const sourcing = ev.sourcingPercent ?? ev.evidencePercent;
  const empirical = ev.empiricalPercent ?? 0;
  const n = ev.trailRunNumber ?? "—";

  return (
    <Card className="border-line bg-panel">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">Run #{n}</Badge>
          <Badge variant="accent">{sub.family}</Badge>
        </div>
        <CardTitle className="font-display text-lg text-fg">{sub.label}</CardTitle>
        <p className="text-xs text-fg-muted">{ev.intake.name}</p>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid grid-cols-3 gap-2 font-mono text-xs">
          <div className="rounded-lg border border-line bg-panel-2/60 px-2 py-1.5">
            <div className="text-fg-subtle">Fit</div>
            <div className="text-base text-teal">{ev.overallPercent}%</div>
          </div>
          <div className="rounded-lg border border-line bg-panel-2/60 px-2 py-1.5">
            <div className="text-fg-subtle">Sourcing</div>
            <div className="text-base">{sourcing}%</div>
          </div>
          <div className="rounded-lg border border-line bg-panel-2/60 px-2 py-1.5">
            <div className="text-fg-subtle">Empirical</div>
            <div className="text-base">{empirical}%</div>
          </div>
        </div>
        <p className={cn("font-mono text-xs uppercase", verdictClass(ev.verdict))}>
          {ev.verdict}
          {ev.trailFitDelta != null
            ? ` · Δ ${formatFitDelta(ev.trailFitDelta)} pp vs prior same subject`
            : " · first in this lane"}
        </p>
        <p className="text-xs leading-relaxed text-fg-muted">{ev.summary}</p>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
            Blockers
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-fg-2">
            {ev.blockers.length ? (
              ev.blockers.map((b) => <li key={b}>· {b}</li>)
            ) : (
              <li className="text-fg-subtle">none</li>
            )}
          </ul>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
            Gaps to close
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-fg-2">
            {ev.nextActions.slice(0, 5).map((a) => (
              <li key={a}>· {a}</li>
            ))}
          </ul>
        </div>
        {(ev.panelPrescription?.length ?? 0) > 0 && (
          <div className="rounded-lg border border-amber/25 bg-amber/5 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber">
              Panel USE THIS
            </p>
            <ul className="mt-1 space-y-1 text-xs text-fg-2">
              {ev.panelPrescription!.slice(0, 4).map((p) => (
                <li key={p} className="leading-snug">
                  · {p}
                </li>
              ))}
            </ul>
          </div>
        )}
        {(ev.offerings?.length ||
          ev.specialistScores.some((s) => (s.researchOptions?.length ?? 0) > 0)) && (
          <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-teal">
              Specialist offerings
            </p>
            <ul className="mt-1 space-y-1 text-xs text-fg-2">
              {(
                ev.offerings ??
                ev.specialistScores
                  .filter((s) => (s.researchOptions?.length ?? 0) > 0)
                  .map((s) => ({
                    expertId: s.expertId,
                    role: s.shortTitle,
                    items: s.researchOptions ?? [],
                  }))
              )
                .flatMap((o) => o.items.slice(0, 2).map((item) => `${o.role}: ${item}`))
                .slice(0, 8)
                .map((line) => (
                  <li key={line} className="leading-snug">
                    · {line}
                  </li>
                ))}
            </ul>
            <p className="mt-1 text-[10px] text-fg-subtle">Full list → Notebook · Offerings</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild size="sm" variant="secondary">
            <Link to="/notebook">Open notes</Link>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link to="/lab">Load in Lab</Link>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-red"
            onClick={() => {
              onDrop(ev.id);
              toast.message("Run dropped from trail");
            }}
          >
            Drop run
          </Button>
        </div>
        <p className="font-mono text-[10px] text-fg-subtle">
          {ev.id} · {new Date(ev.createdAt).toISOString()}
        </p>
      </CardContent>
    </Card>
  );
}
