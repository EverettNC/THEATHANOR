import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Plus, Send, Trash2, Users, User, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { initialsFor, type GrokBot } from "@/lib/grok-team/bots";
import { runGrokTeam } from "@/lib/grok-team/server";
import { useConductor } from "@/lib/conductor/store";
import { lastBotWork, useGrokTeam } from "@/lib/grok-team/store";
import { useLabStore } from "@/lib/research/store";
import { formatAge } from "@/lib/lab/crew";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/groks")({ component: GroksPage });

function GroksPage() {
  const bots = useGrokTeam((s) => s.bots);
  const threads = useGrokTeam((s) => s.threads);
  const activeThreadId = useGrokTeam((s) => s.activeThreadId);
  const addBot = useGrokTeam((s) => s.addBot);
  const removeBot = useGrokTeam((s) => s.removeBot);
  const createThread = useGrokTeam((s) => s.createThread);
  const setActiveThread = useGrokTeam((s) => s.setActiveThread);
  const appendMessage = useGrokTeam((s) => s.appendMessage);
  const deleteThread = useGrokTeam((s) => s.deleteThread);
  const addNotebook = useLabStore((s) => s.addNotebook);

  const [mode, setMode] = useState<"one" | "floor">("floor");
  const [botId, setBotId] = useState(bots[0]?.id ?? "vesper");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [hireOpen, setHireOpen] = useState(false);
  const [hireName, setHireName] = useState("");
  const [hireJob, setHireJob] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const active = threads.find((t) => t.id === activeThreadId) ?? null;

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active?.messages.length, busy]);

  const selected = useMemo(
    () => bots.find((b) => b.id === botId) ?? bots[0],
    [bots, botId],
  );

  const ensureThread = () => {
    if (active && active.mode === mode && (mode === "floor" || active.botId === botId)) {
      return active.id;
    }
    return createThread({
      mode,
      botId: mode === "one" ? botId : undefined,
      title: mode === "floor" ? "Office" : selected?.name,
    });
  };

  const submit = async () => {
    const q = query.trim();
    if (!q || busy) return;
    const targets: GrokBot[] = mode === "floor" ? bots : selected ? [selected] : [];
    if (!targets.length) return;

    const threadId = ensureThread();
    appendMessage(threadId, {
      id: `${Date.now()}-u`,
      botId: mode === "floor" ? "floor" : botId,
      botName: "Everett",
      role: "user",
      content: q,
      createdAt: Date.now(),
      live: true,
    });
    setQuery("");
    setBusy(true);
    try {
      const history =
        useGrokTeam
          .getState()
          .threads.find((t) => t.id === threadId)
          ?.messages.filter((m) => m.role === "user" || m.role === "assistant")
          .slice(-8)
          .map((m) => ({ role: m.role, content: m.content })) ?? [];
      const { turns } = await runGrokTeam({
        data: { query: q, mode, bots: targets, history, slots: useConductor.getState().livePayload() },
      });
      for (const turn of turns) {
        appendMessage(threadId, {
          id: `${Date.now()}-${turn.botId}`,
          botId: turn.botId,
          botName: turn.botName,
          role: "assistant",
          content: turn.content,
          createdAt: Date.now(),
          live: turn.live,
        });
        if (turn.live) {
          addNotebook({
            title: `${turn.botName} — private team`,
            body: turn.content,
            tags: ["grok-team", "private", "live"],
          });
        }
      }
      if (turns.some((t) => !t.live)) {
        toast.message("One or more Groks answered dark — line was down.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Team failed");
    } finally {
      setBusy(false);
    }
  };

  const hire = () => {
    const name = hireName.trim();
    const job = hireJob.trim();
    if (!name || !job) {
      toast.error("Name and job.");
      return;
    }
    const id = addBot({ name, job });
    setBotId(id);
    setHireName("");
    setHireJob("");
    setHireOpen(false);
    toast.success(`${name} is on the private team.`);
  };

  return (
    <AppShell>
      <div className="fade-rise flex flex-col gap-5 lg:flex-row lg:gap-6">
        <aside className="w-full shrink-0 space-y-4 lg:w-64">
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Private</Badge>
              <Badge variant="default">Grok team</Badge>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              Your Groks
            </h1>
            <p className="text-sm text-fg-muted">
              This office is yours. Not The Floor (startups). Talk to one, or send the office.
            </p>
          </header>

          <div className="flex rounded-[var(--radius-sm)] border border-border p-0.5">
            <button
              type="button"
              className={cn(
                "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[6px] text-xs font-semibold",
                mode === "floor" ? "bg-surface text-fg" : "text-fg-muted",
              )}
              onClick={() => setMode("floor")}
            >
              <Users className="h-3.5 w-3.5" aria-hidden />
              Office
            </button>
            <button
              type="button"
              className={cn(
                "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[6px] text-xs font-semibold",
                mode === "one" ? "bg-surface text-fg" : "text-fg-muted",
              )}
              onClick={() => setMode("one")}
            >
              <User className="h-3.5 w-3.5" aria-hidden />
              One
            </button>
          </div>

          <ul className="space-y-1.5">
            {bots.map((bot) => {
              const last = lastBotWork(threads, bot.id);
              const on = last !== null && now - last <= 2 * 60 * 60 * 1000;
              const selectedBot = mode === "one" && bot.id === botId;
              return (
                <li key={bot.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setBotId(bot.id);
                      setMode("one");
                    }}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors",
                      selectedBot
                        ? "border-border-strong bg-surface"
                        : "border-transparent bg-transparent hover:bg-surface/70",
                    )}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-bg-elevated text-[10px] font-semibold">
                      {initialsFor(bot.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{bot.name}</span>
                        <span
                          className={cn(
                            "h-1.5 w-1.5 shrink-0 rounded-full",
                            on ? "bg-success" : "bg-fg-subtle",
                          )}
                          aria-label={on ? "On the clock" : "Not working"}
                        />
                      </span>
                      <span className="block text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
                        {bot.callsign}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-fg-muted">
                        {bot.job}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-fg-subtle">
                        {last ? formatAge(last, now) : "No filing"}
                      </span>
                    </span>
                    {!bot.seed && (
                      <span
                        role="button"
                        tabIndex={0}
                        className="mt-1 text-fg-subtle hover:text-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeBot(bot.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") removeBot(bot.id);
                        }}
                        aria-label={`Remove ${bot.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {hireOpen ? (
            <div className="space-y-2 rounded-[var(--radius-md)] border border-border bg-surface p-3">
              <p className="text-xs font-semibold">Add a Grok</p>
              <Input
                value={hireName}
                onChange={(e) => setHireName(e.target.value)}
                placeholder="Name"
                aria-label="New Grok name"
              />
              <Textarea
                value={hireJob}
                onChange={(e) => setHireJob(e.target.value)}
                placeholder="Their job in this office"
                rows={3}
                aria-label="New Grok job"
              />
              <div className="flex gap-2">
                <Button type="button" size="sm" className="min-h-10" onClick={hire}>
                  Put them on
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="min-h-10"
                  onClick={() => setHireOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => setHireOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden />
              Add a Grok
            </Button>
          )}

          {threads.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
                Threads
              </p>
              {threads.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveThread(t.id);
                    setMode(t.mode);
                    if (t.botId) setBotId(t.botId);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-left text-xs",
                    t.id === activeThreadId ? "bg-surface text-fg" : "text-fg-muted hover:bg-surface/60",
                  )}
                >
                  <span className="truncate">{t.title}</span>
                  <Trash2
                    className="h-3 w-3 shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteThread(t.id);
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="flex min-h-[70vh] min-w-0 flex-1 flex-col rounded-[var(--radius-xl)] border border-border bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Shield className="h-3.5 w-3.5 text-accent" aria-hidden />
                {mode === "floor" ? "The office" : selected?.name}
              </p>
              <p className="truncate text-xs text-fg-muted">
                {mode === "floor"
                  ? `${bots.length} Groks · private · they all file`
                  : selected?.job}
              </p>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {!active?.messages.length && (
              <p className="text-sm text-fg-muted">
                Private team. Say the job. Office hits everyone. One is a closed room.
              </p>
            )}
            {active?.messages.map((m) => (
              <article
                key={m.id}
                className={cn(
                  "max-w-[46rem] rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm leading-relaxed",
                  m.role === "user"
                    ? "ml-auto bg-bg-elevated text-fg"
                    : "bg-bg-elevated/60 text-fg",
                )}
              >
                {m.role === "assistant" && (
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
                    {m.botName}
                    {!m.live ? " · dark" : ""}
                  </p>
                )}
                <p className="whitespace-pre-wrap">{m.content}</p>
              </article>
            ))}
            {busy && (
              <p className="flex items-center gap-2 text-sm text-fg-muted">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {mode === "floor" ? "Office is working…" : `${selected?.name} is working…`}
              </p>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            className="border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === "floor"
                    ? "Send the office a job…"
                    : `Private to ${selected?.name ?? "Grok"}…`
                }
                rows={2}
                className="min-h-[3rem] flex-1"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void submit();
                  }
                }}
              />
              <Button type="submit" className="min-h-11 sm:self-end" disabled={busy}>
                <Send className="h-4 w-4" aria-hidden />
                {mode === "floor" ? "Send office" : "Send"}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
