import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  Plus,
  Send,
  Trash2,
  Users,
  User,
  Sparkles,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { ResearchResultView } from "@/components/research/research-result-view";
import { EXPERTS, getExpert, type ExpertId } from "@/lib/research/experts";
import { RESEARCH_STARTERS } from "@/lib/research/knowledge";
import { runResearch } from "@/lib/research/server";
import { useLabStore } from "@/lib/research/store";
import { useConductorStore } from "@/lib/conductor/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { z } from "zod";

const searchSchema = z.object({
  q: z.string().optional(),
  mode: z.enum(["solo", "team", "full"]).optional(),
  expert: z.string().optional(),
});

export const Route = createFileRoute("/research")({
  validateSearch: searchSchema,
  component: ResearchPage,
});

function ResearchPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/research" });
  const sessions = useLabStore((s) => s.sessions);
  const activeSessionId = useLabStore((s) => s.activeSessionId);
  const createSession = useLabStore((s) => s.createSession);
  const setActiveSession = useLabStore((s) => s.setActiveSession);
  const appendMessage = useLabStore((s) => s.appendMessage);
  const deleteSession = useLabStore((s) => s.deleteSession);
  const addNotebook = useLabStore((s) => s.addNotebook);

  const [mode, setMode] = useState<"solo" | "team" | "full">(search.mode ?? "team");
  const [expertId, setExpertId] = useState<ExpertId>(
    (search.expert as ExpertId) || "kai",
  );
  const [query, setQuery] = useState(search.q ?? "");
  const [busy, setBusy] = useState(false);
  const appliedStarter = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const active = sessions.find((s) => s.id === activeSessionId) ?? null;

  useEffect(() => {
    if (search.q && !appliedStarter.current) {
      appliedStarter.current = true;
      setQuery(search.q);
      if (search.mode) setMode(search.mode);
      if (search.expert && getExpert(search.expert)) {
        setExpertId(search.expert as ExpertId);
        setMode(search.mode ?? "solo");
      }
    }
  }, [search.q, search.mode, search.expert]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active?.messages.length, busy]);

  const modeLabel = useMemo(() => {
    if (mode === "solo") return getExpert(expertId)?.name ?? "Specialist";
    if (mode === "full") return "Full lab (8)";
    return "Core team (auto-routed)";
  }, [mode, expertId]);

  const ensureSession = () => {
    if (activeSessionId && sessions.some((s) => s.id === activeSessionId)) {
      return activeSessionId;
    }
    return createSession({ mode, expertId: mode === "solo" ? expertId : undefined });
  };

  const submit = async (text?: string) => {
    const q = (text ?? query).trim();
    if (!q || busy) return;

    const sessionId = ensureSession();
    setActiveSession(sessionId);
    const userMsgId = `${Date.now()}-u`;
    appendMessage(sessionId, {
      id: userMsgId,
      role: "user",
      content: q,
      createdAt: Date.now(),
    });
    setQuery("");
    setBusy(true);

    // clear URL starter once used
    if (search.q) {
      navigate({ search: {}, replace: true });
    }

    try {
      const result = await runResearch({
        data: {
          query: q,
          mode,
          expertId: mode === "solo" ? expertId : undefined,
          conductor: useConductorStore.getState().toOverride(),
        },
      });
      appendMessage(sessionId, {
        id: `${Date.now()}-a`,
        role: "assistant",
        content: result.summary,
        createdAt: Date.now(),
        result,
      });

      // Notebook = their test notes from this consult
      const sectionMd = result.sections
        .map((s) => `## ${s.expertName} — ${s.shortTitle}\n\n${s.content}`)
        .join("\n\n");
      addNotebook({
        title: `Research · ${result.title.slice(0, 72)}`,
        body: [
          `# ${result.title}`,
          ``,
          result.modelNote ? `*${result.modelNote}*` : "",
          ``,
          `## Summary`,
          result.summary,
          ``,
          sectionMd,
          ``,
          `## Open questions`,
          ...(result.openQuestions.length
            ? result.openQuestions.map((q) => `- ${q}`)
            : ["- —"]),
          ``,
          `## Experiments`,
          ...(result.experiments.length
            ? result.experiments.map((e) => `- ${e}`)
            : ["- —"]),
        ]
          .filter(Boolean)
          .join("\n"),
        tags: ["research", "specialist-note", mode],
      });
      toast.success("Specialists wrote notes → Notebook");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Research failed";
      toast.error(msg);
      appendMessage(sessionId, {
        id: `${Date.now()}-a`,
        role: "assistant",
        content: `Could not complete research: ${msg}`,
        createdAt: Date.now(),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AthanorShell>
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        {/* Sidebar history */}
        <aside className="w-full shrink-0 space-y-3 lg:w-56">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Threads</h2>
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="New thread"
              onClick={() =>
                createSession({ mode, expertId: mode === "solo" ? expertId : undefined })
              }
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex max-h-40 flex-col gap-1 overflow-y-auto lg:max-h-[calc(100dvh-12rem)]">
            {sessions.length === 0 && (
              <p className="text-xs text-fg-subtle">No threads yet</p>
            )}
            {sessions.map((s) => (
              <div
                key={s.id}
                className={cn(
                  "group flex items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-2",
                  activeSessionId === s.id
                    ? "border-border-strong bg-surface"
                    : "border-transparent hover:bg-surface/80",
                )}
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => setActiveSession(s.id)}
                >
                  <p className="truncate text-xs font-medium">{s.title}</p>
                  <p className="text-[10px] text-fg-subtle">
                    {new Date(s.updatedAt).toLocaleDateString()}
                  </p>
                </button>
                <button
                  type="button"
                  className="opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label="Delete thread"
                  onClick={() => deleteSession(s.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-fg-subtle hover:text-danger" />
                </button>
              </div>
            ))}
          </div>
        </aside>

        {/* Main console */}
        <div className="min-w-0 flex-1 space-y-4">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Intelligence Division</Badge>
              <Badge variant="default">{modeLabel}</Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Consult the lab</h1>
            <p className="max-w-2xl text-sm text-fg-muted">
              Intelligence owns completed mind systems (CHRISTMAN_MIND, AlphaVox, AlphaWolf,
              Inferno, shared cognition) plus this research console. Not Robotics — physical
              chassis work is under Robotics. Ask materials, controls, soft systems, perception,
              manufacturing, autonomy.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "CHRISTMAN_MIND",
                "AlphaVox",
                "AlphaWolf",
                "Inferno",
                "Formatting–Feeling",
                "Ollama edge",
              ].map((s) => (
                <Badge key={s} variant="default">
                  {s}
                </Badge>
              ))}
            </div>
          </header>

          {/* Mode controls */}
          <Card>
            <CardContent className="space-y-4 p-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "team" as const, label: "Team", icon: Users, hint: "Top specialists" },
                    { id: "solo" as const, label: "Solo", icon: User, hint: "One expert" },
                    { id: "full" as const, label: "Full lab", icon: Sparkles, hint: "All 8" },
                  ] as const
                ).map(({ id, label, icon: Icon, hint }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    className={cn(
                      "inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors",
                      mode === id
                        ? "border-accent/40 bg-accent-dim text-accent"
                        : "border-border bg-bg-elevated text-fg-muted hover:text-fg",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                    <span className="hidden text-xs opacity-70 sm:inline">· {hint}</span>
                  </button>
                ))}
              </div>

              {mode === "solo" && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {EXPERTS.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setExpertId(e.id)}
                      className={cn(
                        "rounded-[var(--radius-sm)] border px-2.5 py-2 text-left transition-colors",
                        expertId === e.id
                          ? "border-border-strong bg-surface-hover"
                          : "border-border bg-bg-elevated hover:bg-surface",
                      )}
                    >
                      <p className="text-xs font-semibold">{e.initials}</p>
                      <p className="truncate text-[11px] text-fg-muted">{e.shortTitle}</p>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <Textarea
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      void submit();
                    }
                  }}
                  placeholder="e.g. Recommend a polymer gear stack for a 5 Nm continuous wrist at 50°C…"
                  className="min-h-[96px] flex-1"
                  disabled={busy}
                />
                <Button
                  size="lg"
                  className="sm:h-[96px] sm:w-28"
                  disabled={busy || !query.trim()}
                  onClick={() => void submit()}
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Run
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-fg-subtle">
                Ctrl/Cmd + Enter to submit · Responses grounded in the lab library
                {mode === "team" ? " · Team mode auto-routes relevant experts" : ""}
              </p>
            </CardContent>
          </Card>

          {/* Starters when empty */}
          {(!active || active.messages.length === 0) && !busy && (
            <div className="grid gap-2 sm:grid-cols-2">
              {RESEARCH_STARTERS.slice(0, 4).map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => void submit(s.prompt)}
                  className="rounded-[var(--radius-md)] border border-border bg-surface p-3 text-left transition-colors hover:border-border-strong hover:bg-surface-hover"
                >
                  <p className="text-sm font-medium">{s.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{s.prompt}</p>
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          <div className="space-y-4">
            {active?.messages.map((m) => (
              <div key={m.id}>
                {m.role === "user" ? (
                  <div className="ml-auto max-w-3xl rounded-[var(--radius-lg)] border border-border bg-bg-elevated px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                      You
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
                  </div>
                ) : m.result ? (
                  <ResearchResultView result={m.result} />
                ) : (
                  <Card>
                    <CardContent className="p-4 text-sm text-fg-muted">{m.content}</CardContent>
                  </Card>
                )}
              </div>
            ))}

            {busy && (
              <Card>
                <CardContent className="flex items-center gap-3 p-5">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <div>
                    <p className="text-sm font-medium">Lab is synthesizing…</p>
                    <p className="text-xs text-fg-muted shimmer bg-clip-text">
                      Routing specialists and grounding against the library
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
            <div ref={bottomRef} />
          </div>
        </div>
      </div>
    </AthanorShell>
  );
}
