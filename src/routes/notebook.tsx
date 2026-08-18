import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = notebook.find((n) => n.id === selectedId) ?? notebook[0] ?? null;

  const createNote = () => {
    const id = addNotebook({
      title: "Untitled note",
      body: "",
      tags: ["lab"],
    });
    setSelectedId(id);
    toast.success("Note created");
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
              . You can still add a manual note. Speak / Download work on any entry.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" className="min-h-11">
              <Link to="/trail">Test trail</Link>
            </Button>
            <Button asChild variant="accent" className="min-h-11">
              <Link to="/lab">Run a test</Link>
            </Button>
            <Button onClick={createNote} variant="secondary" className="min-h-11">
              <Plus className="h-4 w-4" aria-hidden />
              Manual note
            </Button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Card className="h-fit max-h-[70vh] overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Entries</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[60vh] space-y-1 overflow-y-auto p-3 pt-0">
              {notebook.length === 0 && (
                <p className="p-2 text-sm text-fg-muted">
                  No notes yet. Run a test in Product Lab — specialists write here.
                </p>
              )}
              {notebook.map((n) => (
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
