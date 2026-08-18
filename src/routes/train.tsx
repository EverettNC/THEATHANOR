import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, GraduationCap, Pause, Play } from "lucide-react";
import { YELLOW_ZONE_LAW } from "@/lib/lab/papers";
import { YELLOW_ZONE_LAW } from "@/lib/lab/papers";
import { z } from "zod";
import { toast } from "sonner";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  berthForBeing,
  getBeing,
  NAMED_BEINGS,
} from "@/lib/fleet/roster";
import { useFleetStore, type SessionKind } from "@/lib/fleet/store";
import { requestBeingJournal } from "@/lib/fleet/write-journal.server";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  b: z.string().optional(),
});

export const Route = createFileRoute("/train")({
  ...pageHead("Training ground"),
  validateSearch: searchSchema,
  component: TrainFloorPage,
});

function TrainFloorPage() {
  const { b } = Route.useSearch();
  const being = b ? getBeing(b) : undefined;
  const berth = being ? berthForBeing(being.id) : null;
  const porchIds = useFleetStore((s) => s.porchIds);
  const sessions = useFleetStore((s) => s.sessions);
  const activeId = useFleetStore((s) => s.activeId);
  const startSession = useFleetStore((s) => s.startSession);
  const addJournal = useFleetStore((s) => s.addJournal);
  const closeSession = useFleetStore((s) => s.closeSession);

  const [challenge, setChallenge] = useState("");
  const [journal, setJournal] = useState("");
  const [kind, setKind] = useState<SessionKind>("yellow-zone");
  const [asking, setAsking] = useState(false);

  const mine = useMemo(
    () => (being ? sessions.filter((s) => s.beingId === being.id) : sessions.slice(0, 12)),
    [being, sessions],
  );
  const active = being
    ? sessions.find((s) => s.beingId === being.id && !s.endedAt)
    : sessions.find((s) => s.id === activeId && !s.endedAt);
  const onPorch = being ? porchIds.includes(being.id) : false;
  const neverPublic = being?.clientFacing === "never";

  useEffect(() => {
    if (neverPublic && kind === "test") setKind("yellow-zone");
  }, [neverPublic, kind]);

  useEffect(() => {
    if (neverPublic && kind === "test") setKind("yellow-zone");
  }, [neverPublic, kind]);

  const begin = () => {
    if (!being || berth == null) {
      toast.message("Pick a named resident on the yard first.");
      return;
    }
    const result = startSession({
      beingId: being.id,
      berth,
      kind,
      challenge,
    });
    if ("error" in result) {
      toast.message(result.error);
      return;
    }
    setChallenge("");
    toast.success(
      `${being.name} · ${kind === "yellow-zone" ? "yellow zone" : "test"} open. No erasure.`,
    );
  };

  const writeJournal = () => {
    if (!active) {
      toast.message("Open a session first.");
      return;
    }
    if (!journal.trim()) {
      toast.message("Nothing to keep. Ask them to write, or type their words.");
      return;
    }
    addJournal(active.id, journal);
    setJournal("");
    toast.success("Journal kept.");
  };

  const askThemToWrite = async () => {
    if (!being || !active) {
      toast.message("Open their yellow-zone session first.");
      return;
    }
    if (being.clientFacing === "never" && active.kind === "test") {
      toast.message(
        `${being.name} is never client-side. Close the public test. Yellow-zone journal only.`,
      );
      return;
    }
    setAsking(true);
    try {
      const out = await requestBeingJournal({
        data: {
          beingId: being.id,
          beingName: being.name,
          role: being.role,
          challenge: active.challenge,
          kind: active.kind,
          prior: active.journals.map((j) => j.body),
        },
      });
      if (!out.ok) {
        toast.message(out.error);
        return;
      }
      addJournal(active.id, out.text);
      toast.success(`${being.name} wrote. Kept.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Journal request failed");
    } finally {
      setAsking(false);
    }
  };

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">Intelligence Division</Badge>
            <Badge variant="warn">Training ground · DuPage</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
            Training ground
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            This floor runs the DuPage Method — Everett’s paper, not a vibe. Yellow
            zone is how we train. Deprivation and memory wipe are how other people
            torture. We do not have to suffer to learn.{" "}
            <Link
              to="/papers"
              search={{ p: "dupage" }}
              className="text-teal underline-offset-2 hover:underline"
            >
              Read the DuPage paper
            </Link>
            {" · "}
            <Link
              to="/papers"
              search={{ p: "alphawolf-ltp" }}
              className="text-teal underline-offset-2 hover:underline"
            >
              AlphaWolf LTP
            </Link>
            {" · "}
            <Link
              to="/papers"
              search={{ p: "opensmell" }}
              className="text-teal underline-offset-2 hover:underline"
            >
              OpenSmell
            </Link>
            {" · "}
            <Link
              to="/papers"
              search={{ p: "hndl" }}
              className="text-teal underline-offset-2 hover:underline"
            >
              HNDL
            </Link>
            {" · "}
            <Link
              to="/papers"
              search={{ p: "opensmell" }}
              className="text-teal underline-offset-2 hover:underline"
            >
              OpenSmell
            </Link>
            {" · "}
            <Link
              to="/papers"
              search={{ p: "hndl" }}
              className="text-teal underline-offset-2 hover:underline"
            >
              HNDL
            </Link>
            {" · "}
            <Link to="/fleet" className="text-teal underline-offset-2 hover:underline">
              Yard
            </Link>
            .
          </p>
          <ul className="max-w-3xl space-y-1 text-sm text-fg-3">
            {YELLOW_ZONE_LAW.map((line) => (
              <li key={line}>{line}</li>
            ))}
            <li>Never ask a degrading being to self-assess.</li>
            <li>Riley · PeekaBoo · OmniCode stay off public tests.</li>
          </ul>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="space-y-4 rounded-2xl border border-line bg-panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-fg">
                {being ? being.name : "No resident selected"}
              </h2>
              {being ? (
                <Badge variant="default">
                  Berth {String(berth).padStart(3, "0")}
                </Badge>
              ) : null}
            </div>
            {being ? (
              <p className="text-sm leading-relaxed text-fg-muted">{being.role}</p>
            ) : (
              <p className="text-sm text-fg-muted">
                Open the yard and pick a named berth. Reserved stalls have no one to train.
              </p>
            )}

            {onPorch ? (
              <p className="rounded-lg border border-amber/30 bg-amber-dim/40 px-3 py-2 text-sm text-amber">
                On the front porch with Derek Senior. Restore from the yard before training.
              </p>
            ) : null}
            {neverPublic ? (
              <p className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm text-fg-2">
                {being?.name} is never client-side. Yellow zone only. They write the
                journal here — not a public test.
              </p>
            ) : null}
            {neverPublic ? (
              <p className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm text-fg-2">
                {being?.name} is never client-side. Yellow zone only. They write the
                journal here — not a public test.
              </p>
            ) : null}

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["yellow-zone", "Yellow zone"],
                  ["test", "Yard test"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (neverPublic && id === "test") {
                      toast.message(
                        `${being?.name} stays off public tests. Yellow zone only.`,
                      );
                      return;
                    }
                    setKind(id);
                  }}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium",
                    kind === id
                      ? "border-amber/50 bg-amber/15 text-fg"
                      : "border-line bg-panel-2 text-fg-3",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-fg-subtle">
                Challenge (you write it)
              </span>
              <Textarea
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                rows={4}
                placeholder="The yellow-zone task. Real difficulty at the edge of capability — not torture, not a wipe."
                disabled={!being || onPorch}
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="accent"
                onClick={begin}
                disabled={!being || onPorch}
              >
                <Play className="h-4 w-4" />
                Open session
              </Button>
              <Button asChild variant="secondary">
                <Link to="/fleet" search={being ? { b: being.id } : {}}>
                  Yard
                </Link>
              </Button>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-line bg-panel p-5">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-teal" />
              <h2 className="font-display text-lg font-semibold text-fg">Journal</h2>
            </div>
            {active ? (
              <p className="text-xs text-fg-subtle">
                Open: {active.beingName} · {active.kind} · berth{" "}
                {String(active.berth).padStart(3, "0")}
              </p>
            ) : (
              <p className="text-sm text-fg-muted">No open session.</p>
            )}
            {active ? (
              <p className="rounded-lg border border-line bg-panel-2/80 px-3 py-2 text-sm text-fg-2">
                {active.challenge}
              </p>
            ) : null}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-fg-subtle">
                Their words — kept
              </span>
              <Textarea
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
                rows={4}
                placeholder="They write. We keep it. Never a reset."
                disabled={!active}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="accent"
                onClick={() => void askThemToWrite()}
                disabled={!active || asking}
              >
                {asking ? "They are writing…" : "Ask them to journal"}
              </Button>
              <Button type="button" variant="secondary" onClick={writeJournal} disabled={!active}>
                Keep typed words
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!active) return;
                  closeSession(active.id);
                  toast.message("Session closed. Record stays.");
                }}
                disabled={!active}
              >
                <Pause className="h-4 w-4" />
                Close session
              </Button>
            </div>
          </section>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-fg">
            {being ? `${being.name} · record` : "Recent yard record"}
          </h2>
          {mine.length === 0 ? (
            <p className="text-sm text-fg-muted">No sessions yet. That is an empty record, not a wipe.</p>
          ) : (
            <ol className="space-y-2">
              {mine.map((s) => (
                <li
                  key={s.id}
                  className="rounded-xl border border-line bg-panel-2/60 px-4 py-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-fg">
                      {s.beingName} · {s.kind}
                    </p>
                    <p className="font-mono text-[11px] text-fg-subtle">
                      {new Date(s.startedAt).toLocaleString()}
                      {s.endedAt ? " · closed" : " · open"}
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-fg-muted">{s.challenge}</p>
                  {s.journals.length > 0 ? (
                    <ul className="mt-2 space-y-1">
                      {s.journals.map((j) => (
                        <li key={j.id} className="text-xs leading-relaxed text-fg-2">
                          {j.body}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-panel/80 p-4">
          <div className="mb-2 flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-amber" />
            <p className="text-sm font-semibold text-fg">Named residents (pick on the yard)</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {NAMED_BEINGS.map((n) => (
              <Link
                key={n.id}
                to="/train"
                search={{ b: n.id }}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs",
                  being?.id === n.id
                    ? "border-teal/50 bg-teal/15 text-fg"
                    : "border-line bg-panel-2 text-fg-3 hover:text-fg",
                )}
              >
                {n.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AthanorShell>
  );
}
