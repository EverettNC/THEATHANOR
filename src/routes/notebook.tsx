import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useEffect, useMemo, useState } from "react";
import { Download, Plus, RefreshCw, Trash2 } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { ReadButton } from "@/components/research/read-aloud";
import { useLabStore } from "@/lib/research/store";
import { EXPERTS } from "@/lib/research/experts";
import { downloadTextFile } from "@/lib/speech";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { syncNotebookFromTrail } from "@/lib/lab/record-lab-run";
import { useProductLabStore } from "@/lib/lab/store";
import { toast } from "sonner";

export const Route = createFileRoute("/notebook")({
  ...pageHead("Notebook"),
  component: NotebookPage,
});

function NotebookPage() {
  const notebook = useLabStore((s) => s.notebook);
  const addNotebook = useLabStore((s) => s.addNotebook);
  const updateNotebook = useLabStore((s) => s.updateNotebook);
  const deleteNotebook = useLabStore((s) => s.deleteNotebook);
  const trailCount = useProductLabStore((s) => s.history.length);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "product-lab" | "manual">("all");

  // Auto-restore once when Notebook opens with empty notes but trail has runs
  useEffect(() => {
    if (notebook.length > 0 || trailCount === 0) return;
    const { restored, runs } = syncNotebookFromTrail();
    if (restored > 0) {
      toast.success(`Restored ${restored} notes from ${runs} trail run(s)`);
    }
  }, [notebook.length, trailCount]);

  const filtered = useMemo(() => {
    if (filter === "all") return notebook;
    if (filter === "product-lab") {
      return notebook.filter((n) => n.tags.includes("product-lab") || n.tags.includes("trail"));
    }
    return notebook.filter(
      (n) => !n.tags.includes("product-lab") && !n.tags.includes("specialist-note"),
    );
  }, [notebook, filter]);

  const selected =
    filtered.find((n) => n.id === selectedId) ??
    notebook.find((n) => n.id === selectedId) ??
    filtered[0] ??
    notebook[0] ??
    null;

  const createNote = () => {
    const id = addNotebook({
      title: "Untitled note",
      body: "",
      tags: ["lab", "manual"],
    });
    setSelectedId(id);
    toast.success("Note created");
  };

  const restoreFromTrail = () => {
    const { restored, runs } = syncNotebookFromTrail();
    if (restored === 0) {
      toast.message(
        runs === 0
          ? "No trail runs to restore from — run a test in Product Lab first."
          : "Notebook already has notes for every trail run.",
      );
      return;
    }
    toast.success(`Restored ${restored} notes from ${runs} trail run(s)`);
  };

  const downloadNote = () => {
    if (!selected) return;
    const md = `# ${selected.title}\n\n${selected.body}\n`;
    const ok = downloadTextFile(`${selected.title || "note"}.md`, md);
    if (ok) toast.success("Download started");
    else {
      void navigator.clipboard?.writeText(md).then(
        () => toast.success("Download blocked — note copied instead"),
        () => toast.error("Could not download. Try Save or copy manually."),
      );
    }
  };

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Badge variant="success">Specialist test notes</Badge>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Notebook</h1>
            <p className="max-w-xl text-sm text-fg-muted">
              This is <strong className="font-medium text-fg">their</strong> log when tests run —
              panel summary + each specialist’s findings, risks, and next steps (auto-filled from{" "}
              <Link to="/lab" className="text-teal underline-offset-2 hover:underline">
                Product Lab
              </Link>
              ). Ordered run history lives on the{" "}
              <Link to="/trail" className="text-teal underline-offset-2 hover:underline">
                Test trail
              </Link>
              . If a run scored but left this empty, hit <strong>Restore from trail</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" className="min-h-11">
              <Link to="/trail">Test trail</Link>
            </Button>
            <Button asChild variant="accent" className="min-h-11">
              <Link to="/lab">Run a test</Link>
            </Button>
            <Button
              type="button"
              onClick={restoreFromTrail}
              variant="secondary"
              className="min-h-11"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              Restore from trail
            </Button>
            <Button onClick={createNote} variant="secondary" className="min-h-11">
              <Plus className="h-4 w-4" aria-hidden />
              Manual note
            </Button>
          </div>
        </header>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `All (${notebook.length})`],
              [
                "product-lab",
                `Lab / trail (${notebook.filter((n) => n.tags.includes("product-lab") || n.tags.includes("trail")).length})`,
              ],
              ["manual", "Manual"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                filter === id
                  ? "border-teal/40 bg-teal/10 text-teal"
                  : "border-line bg-panel text-fg-muted hover:border-line-2"
              }`}
            >
              {label}
            </button>
          ))}
          {trailCount > 0 && notebook.length === 0 ? (
            <Badge variant="warn">Trail has {trailCount} run(s) — notes need restore</Badge>
          ) : null}
        </div>

        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Card className="h-fit max-h-[70vh] overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Entries</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[60vh] space-y-1 overflow-y-auto p-3 pt-0">
              {filtered.length === 0 && (
                <div className="space-y-2 p-2 text-sm text-fg-muted">
                  <p>
                    {notebook.length === 0
                      ? "No notes yet. Run a test in Product Lab — specialists write here."
                      : "No notes match this filter."}
                  </p>
                  {trailCount > 0 && notebook.length === 0 ? (
                    <Button type="button" size="sm" variant="accent" onClick={restoreFromTrail}>
                      Restore {trailCount} trail run(s)
                    </Button>
                  ) : null}
                </div>
              )}
              {filtered.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  aria-current={selected?.id === n.id ? "true" : undefined}
                  className={`w-full min-h-11 rounded-[var(--radius-sm)] border px-3 py-2.5 text-left transition-colors ${
                    selected?.id === n.id
                      ? "border-border-strong bg-surface-hover"
                      : "border-transparent hover:bg-surface"
                  }`}
                >
                  <p className="truncate text-sm font-medium">{n.title || "Untitled"}</p>
                  <p className="truncate text-xs text-fg-subtle">
                    {new Date(n.updatedAt).toLocaleString()}
                    {n.tags.includes("product-lab") ? " · lab" : ""}
                  </p>
                </button>
              ))}
            </CardContent>
          </Card>

          {selected ? (
            <Card>
              <CardContent className="space-y-4 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Input
                    value={selected.title}
                    onChange={(e) => updateNotebook(selected.id, { title: e.target.value })}
                    className="min-h-11 font-medium"
                    aria-label="Note title"
                  />
                  <div className="flex flex-wrap gap-2">
                    <ReadButton
                      text={`${selected.title}. ${selected.body}`}
                      label={`Note: ${selected.title || "Untitled"}`}
                      actionLabel="Speak"
                      prominent
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-11"
                      onClick={downloadNote}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden />
                      Download
                    </Button>
                    <Button
                      variant="danger"
                      size="default"
                      className="min-h-11"
                      onClick={() => {
                        deleteNotebook(selected.id);
                        setSelectedId(null);
                        toast.success("Note deleted");
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Delete
                    </Button>
                  </div>
                </div>
                <Textarea
                  value={selected.body}
                  onChange={(e) => updateNotebook(selected.id, { body: e.target.value })}
                  className="min-h-[320px] font-mono text-[13px]"
                  placeholder="Findings, BOM notes, experiment logs…"
                  aria-label="Note body"
                />
                <div className="flex flex-wrap gap-2">
                  {selected.tags.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                  {selected.expertId && (
                    <Badge variant="accent">
                      {EXPERTS.find((e) => e.id === selected.expertId)?.name ?? selected.expertId}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex min-h-[280px] items-center justify-center p-8 text-sm text-fg-muted">
                Select or create a note to begin.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AthanorShell>
  );
}
