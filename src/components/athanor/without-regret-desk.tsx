import { useMemo, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { LabBreakdown } from "@/components/athanor/lab-breakdown";
import { QejcBench } from "@/components/athanor/qejc-bench";
import { ReadButton } from "@/components/research/read-aloud";
import { ResearchResultView } from "@/components/research/research-result-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  clockState,
  formatWhen,
  lastDeskWrite,
  lastFiledForOfficeMember,
} from "@/lib/without-regret/clock";
import { OFFICE_TEAM, getOfficeMember } from "@/lib/without-regret/office-team";
import { runOfficeRest, talkToVesper } from "@/lib/without-regret/office-team-fn";
import { useConductorStore } from "@/lib/conductor/store";
import { saveOfficeVault } from "@/lib/without-regret/persist";
import {
  BLUEPRINT,
  BUILD_START,
  FOUNDATION,
  GATE_MEANS,
  MAKE_LAW,
  QEJC_GATES,
  QEJC_PRODUCT_ID,
  QEJC_REPO,
  QEJC_SKU,
  QEJC_SPEECH,
  QEJC_SPINE,
} from "@/lib/without-regret/qejc";
import { useOfficeRegiment } from "@/lib/without-regret/use-office-regiment";
import { useOfficeVault } from "@/lib/without-regret/vault";
import { toast } from "sonner";

type Room = "board" | "bench" | "qejc" | "products" | "tests" | "briefs" | "notes";

const ROOMS: { id: Room; label: string }[] = [
  { id: "board", label: "Board" },
  { id: "bench", label: "Bench" },
  { id: "qejc", label: "QEJC" },
  { id: "products", label: "Products" },
  { id: "tests", label: "Tests" },
  { id: "briefs", label: "Briefs" },
  { id: "notes", label: "Notes" },
];

function clockTone(state: ReturnType<typeof clockState>) {
  if (state === "on-clock") return "success" as const;
  if (state === "idle-today") return "warn" as const;
  return "default" as const;
}

function clockLabel(state: ReturnType<typeof clockState>) {
  if (state === "on-clock") return "On the clock";
  if (state === "idle-today") return "Idle today";
  return "Not working";
}

function flushVault() {
  const snap = useOfficeVault.getState().snapshot();
  void saveOfficeVault({ data: snap }).catch(() => {
    /* locker write is best-effort; zustand already kept it */
  });
}

export function WithoutRegretDesk() {
  const regiment = useOfficeRegiment();
  const products = useOfficeVault((s) => s.products);
  const tests = useOfficeVault((s) => s.tests);
  const sessions = useOfficeVault((s) => s.sessions);
  const notebook = useOfficeVault((s) => s.notebook);
  const dropNote = useOfficeVault((s) => s.dropNote);
  const fileOfficeTurns = useOfficeVault((s) => s.fileOfficeTurns);
  const fileProductTest = useOfficeVault((s) => s.fileProductTest);
  const vault = useOfficeVault();

  const [room, setRoom] = useState<Room>("board");
  const [drop, setDrop] = useState("");
  const [lastJob, setLastJob] = useState("");
  const [vesperReply, setVesperReply] = useState<{
    memberId: string;
    memberName: string;
    content: string;
    live: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [openBrief, setOpenBrief] = useState<string | null>(sessions[0]?.id ?? null);
  const [openNote, setOpenNote] = useState<string | null>(notebook[0]?.id ?? null);
  const [openPlate, setOpenPlate] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [openTest, setOpenTest] = useState<string | null>(null);

  const now = Date.now();
  const last = lastDeskWrite(vault);
  const deskState = clockState(last, now);

  const clock = useMemo(
    () =>
      OFFICE_TEAM.map((m) => {
        const filed = lastFiledForOfficeMember(vault, m.id);
        return { member: m, filed, state: clockState(filed, now) };
      }),
    [vault.notebook, vault.updatedAt, now],
  );

  const onClock = clock.filter((c) => c.state === "on-clock").length;
  const qejc = products.find((p) => p.id === QEJC_PRODUCT_ID || p.sku === QEJC_SKU) ?? products[0];
  const rest = products.filter((p) => p.id !== qejc?.id);

  async function tellVesper() {
    const q = drop.trim();
    if (!q) {
      toast.error("Tell Vesper what to test.");
      return;
    }
    setBusy(true);
    try {
      const { turn } = await talkToVesper({ data: { query: q, conductor: useConductorStore.getState().toOverride() } });
      const vesperHeld = turn.held?.length ? turn.held : null;
      if (turn.live && !vesperHeld) fileOfficeTurns(q, [turn]);
      setLastJob(q);
      setVesperReply(turn);
      flushVault();
      if (vesperHeld) {
        toast.error(`Vesper held, not filed. Numbers not in the canon: ${vesperHeld.join(", ")}`);
      } else {
        toast.success(turn.live ? "Vesper named the job." : "Vesper line is dark. Not working.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Vesper missed.");
    } finally {
      setBusy(false);
    }
  }

  async function putRestOnIt() {
    const q = lastJob.trim();
    if (!q) {
      toast.error("No job named. Tell Vesper first.");
      return;
    }
    setBusy(true);
    try {
      const named = vesperReply
        ? `Job Everett named: ${q}\n\nVesper restated:\n${vesperReply.content}`
        : q;
      const { turns } = await runOfficeRest({
        data: { query: named, conductor: useConductorStore.getState().toOverride() },
      });
      const live = turns.filter((t) => t.live && !t.held?.length);
      const held = turns.filter((t) => t.live && t.held?.length);
      if (live.length) fileOfficeTurns(q, live);
      for (const t of held) {
        toast.error(`${t.memberName} held, not filed. Numbers not in the canon: ${t.held!.join(", ")}`);
      }
      flushVault();
      setRoom("notes");
      if (live.length) {
        toast.success(
          `Canon, Quill, Forge, Warden on the named job. ${live.length} filed${held.length ? `, ${held.length} held` : ""}.`,
        );
      } else if (held.length) {
        toast.error(`None filed. ${held.length} held by lock law.`);
      } else {
        toast.error("Line dark. Four filed offline. Not working.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Office missed. Job is not filed.");
    } finally {
      setBusy(false);
    }
  }

  function fileOwnerOnly() {
    const q = drop.trim();
    if (!q) {
      toast.error("Write the note first.");
      return;
    }
    dropNote("Owner drop", q);
    setDrop("");
    setRoom("notes");
    flushVault();
    toast.success("Owner note filed.");
  }

  async function testProduct(id: string) {
    const p = products.find((x) => x.id === id);
    if (!p) {
      toast.error("No product on this desk.");
      return;
    }
    setTestingId(id);
    try {
      const { runOfficeProductTest } = await import("@/lib/without-regret/office-test");
      const rec = runOfficeProductTest(p);
      fileProductTest(rec);
      flushVault();
      setOpenTest(rec.id);
      setRoom("tests");
      toast.success(
        `${p.sku} · ${rec.metrics[0]?.value ?? "—"} · ${rec.status}. Filed on this lab. Not metal.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test did not finish.");
    } finally {
      setTestingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <LabBreakdown here="without-regret" />
      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="warn">Without Regret</Badge>
          <Badge variant="accent">This lab only</Badge>
          <Badge variant={clockTone(deskState)}>{clockLabel(deskState)}</Badge>
          {regiment.onDuty ? (
            <Badge variant="success">On duty</Badge>
          ) : (
            <Badge variant="warn">Duty paused</Badge>
          )}
        </div>
        <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">Without Regret</h1>
        <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
          {MAKE_LAW} Vesper, Canon, Quill, Forge, Warden. They walk this vault without waiting.
          Working means they filed in the last two hours. Last write {formatWhen(last, now)}.{" "}
          {onClock} of {OFFICE_TEAM.length} on the clock.
          {regiment.last ? ` Last stamp · ${regiment.last.note}` : ""}
          {regiment.error ? ` Duty error · ${regiment.error}` : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          <ReadButton text={QEJC_SPEECH} label="Without Regret" actionLabel="Read" prominent />
          <Button asChild size="sm" variant="secondary">
            <a href={QEJC_REPO} target="_blank" rel="noreferrer">
              EverettNC/QEJC
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          </Button>
        </div>
      </header>

      <section className="rounded-xl border border-amber/40 bg-amber-dim/30 p-5 md:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber">First article</p>
        <h2 className="mt-2 font-display text-xl font-semibold text-fg">{BUILD_START.start}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg">{BUILD_START.firstArticle}</p>
        <ul className="mt-3 space-y-1 text-xs text-fg-3">
          {BUILD_START.notThis.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {qejc && (
          <p className="mt-3 font-mono text-xs text-fg-subtle">
            {qejc.sku} · {qejc.name} · K empty · empirical 0
          </p>
        )}
      </section>

      <nav aria-label="Office rooms" className="flex flex-wrap gap-2">
        {ROOMS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRoom(r.id)}
            className={cn(
              "min-h-11 rounded-lg border px-3 text-sm",
              room === r.id
                ? "border-amber/40 bg-amber-dim/40 text-fg"
                : "border-line bg-panel text-fg-2 hover:border-line-2 hover:bg-panel-2",
            )}
          >
            {r.label}
          </button>
        ))}
      </nav>

      {room === "board" && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-fg">Office team · from QEJC</h2>
            <p className="text-xs text-fg-subtle">
              Talk does not count. Filed work in the last two hours.
            </p>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {clock.map(({ member, filed, state }) => (
                <li key={member.id} className="rounded-lg border border-line bg-panel px-3 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-fg">{member.name}</p>
                      <p className="text-xs uppercase tracking-wider text-fg-subtle">
                        {member.callsign}
                      </p>
                    </div>
                    <Badge variant={clockTone(state)}>{clockLabel(state)}</Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fg-3">{member.job}</p>
                  <p className="mt-2 text-xs text-fg-subtle">Last filed {formatWhen(filed, now)}</p>
                </li>
              ))}
            </ul>
          </section>

          <Card className="border-line bg-panel">
            <CardContent className="space-y-3 p-4 md:p-5">
              <h2 className="font-display text-lg font-semibold text-fg">Talk to Vesper</h2>
              <p className="text-xs text-fg-subtle">
                You tell Vesper what to test. He tells the other four. Not Mara.
              </p>
              <Textarea
                value={drop}
                onChange={(e) => setDrop(e.target.value)}
                rows={5}
                placeholder="Tell Vesper what to test."
              />
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11" disabled={busy} onClick={() => void tellVesper()}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Tell Vesper
                </Button>
                {lastJob ? (
                  <Button
                    variant="secondary"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => void putRestOnIt()}
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Vesper, put them on it
                  </Button>
                ) : null}
                <Button variant="secondary" className="min-h-11" disabled={busy} onClick={fileOwnerOnly}>
                  File owner note
                </Button>
              </div>
              {lastJob ? (
                <p className="text-xs text-fg-subtle">Named job: {lastJob}</p>
              ) : (
                <p className="text-xs text-fg-subtle">
                  No job named. Testers do not invent one. They do not pick leftover vault junk.
                </p>
              )}
            </CardContent>
          </Card>

          {vesperReply && (
            <section className="space-y-3 rounded-xl border border-line bg-panel p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-fg">Vesper</h2>
                <Badge variant={vesperReply.live ? "success" : "warn"}>
                  {vesperReply.live ? "Live" : "Line dark"}
                </Badge>
                <ReadButton
                  text={vesperReply.content}
                  label="Vesper"
                  voiceId="orion"
                  actionLabel="Read"
                  prominent
                />
              </div>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-fg-2">
                {vesperReply.content}
              </pre>
            </section>
          )}
        </div>
      )}

      {room === "bench" && (
        <Card className="border-line bg-panel">
          <CardContent className="space-y-3 p-4 md:p-6">
            <p className="text-sm text-amber">
              This bench is sim law. Not metal. 60/60 means the script matches the five cases.
              It is not K. It does not become the number. The council does not take it by default.
            </p>
            <QejcBench />
          </CardContent>
        </Card>
      )}

      {room === "qejc" && (
        <div className="space-y-6">
          <p className="text-sm text-fg-muted">
            Click a plate. It opens. Gates are questions, not scores. Coupon 0 means we have not
            made one. The bench 60/60 is sim law, not this.
          </p>
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-fg">Blueprint Everett locked</h2>
            <ol className="grid gap-2 md:grid-cols-2">
              {BLUEPRINT.map((b) => {
                const open = openPlate === `bp-${b.id}`;
                return (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => setOpenPlate(open ? null : `bp-${b.id}`)}
                      className={cn(
                        "w-full rounded-lg border px-3 py-3 text-left",
                        open ? "border-amber/40 bg-amber-dim/30" : "border-line bg-panel",
                      )}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                        {b.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-fg-2">{b.lock}</p>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-fg">Foundation</h2>
            <ul className="grid gap-2 md:grid-cols-2">
              {FOUNDATION.map((f) => {
                const open = openPlate === `fn-${f.id}`;
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => setOpenPlate(open ? null : `fn-${f.id}`)}
                      className={cn(
                        "w-full rounded-lg border px-3 py-3 text-left",
                        open ? "border-amber/40 bg-amber-dim/30" : "border-line bg-panel",
                      )}
                    >
                      <p className="text-sm font-semibold text-fg">{f.lock}</p>
                      <p className="mt-1 text-xs text-fg-3">{f.class}</p>
                      {open && <p className="mt-3 text-sm leading-relaxed text-fg-2">{f.more}</p>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-fg">Spine A → Z</h2>
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {QEJC_SPINE.map((s) => {
                const open = openPlate === `sp-${s.id}`;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setOpenPlate(open ? null : `sp-${s.id}`)}
                      className={cn(
                        "w-full rounded-lg border px-3 py-2 text-left",
                        open ? "border-amber/40 bg-amber-dim/30" : "border-line bg-panel",
                      )}
                    >
                      <p className="font-mono text-xs text-amber">{s.id}</p>
                      <p className="text-sm font-semibold text-fg">{s.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-fg-3">{s.we}</p>
                      {open && <p className="mt-3 text-sm leading-relaxed text-fg-2">{s.more}</p>}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-fg">Gates · coupon 0</h2>
            <p className="text-xs text-fg-subtle">
              A gate is a question this lab asks the pair. Coupon 0 = we have not cut metal. Click
              to read what it is asking. Then test the product on Products.
            </p>
            <ul className="grid gap-2 md:grid-cols-2">
              {QEJC_GATES.map((g) => {
                const open = openPlate === `gt-${g.kind}`;
                return (
                  <li key={g.kind}>
                    <button
                      type="button"
                      onClick={() => setOpenPlate(open ? null : `gt-${g.kind}`)}
                      className={cn(
                        "w-full rounded-lg border px-3 py-3 text-left",
                        open ? "border-amber/40 bg-amber-dim/30" : "border-line bg-panel",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-fg">{g.title}</p>
                        <Badge variant={g.status === "fail" ? "warn" : "default"}>{g.status}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-fg-subtle">{g.lead}</p>
                      {open && (
                        <div className="mt-3 space-y-2">
                          <p className="text-sm leading-relaxed text-fg-2">
                            {GATE_MEANS[g.kind]}
                          </p>
                          <ul className="space-y-1">
                            {g.metrics.map((m) => (
                              <li key={m.label} className="flex justify-between gap-2 text-xs">
                                <span className="text-fg-3">{m.label}</span>
                                <span className={m.ok ? "text-fg-2" : "text-amber"}>{m.value}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-fg-muted">{g.open}</p>
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      {room === "products" && (
        <div className="space-y-3">
          <p className="text-sm text-fg-muted">
            This lab’s products. Hit Test on this desk. Results stay here. Under 95% files three
            options. QEJC has no vendor.
          </p>
          <ul className="grid gap-2 md:grid-cols-2">
            {[qejc, ...rest].filter(Boolean).map((p) => (
              <li key={p!.id} className="rounded-lg border border-line bg-panel px-3 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-fg">{p!.name}</p>
                  {p!.sku === QEJC_SKU && <Badge variant="accent">Lead</Badge>}
                </div>
                <p className="font-mono text-xs text-fg-subtle">{p!.sku}</p>
                <p className="mt-2 text-xs leading-relaxed text-fg-3">{p!.description}</p>
                {p!.manufacturerNotes && (
                  <p className="mt-2 text-xs text-fg-muted">{p!.manufacturerNotes}</p>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="mt-3 min-h-11"
                  disabled={testingId === p!.id}
                  onClick={() => testProduct(p!.id)}
                >
                  {testingId === p!.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Test this product
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {room === "tests" && (
        <ul className="space-y-2">
          {tests.length === 0 && (
            <li className="text-sm text-fg-muted">
              No tests on this desk yet. Open Products and hit Test this product.
            </li>
          )}
          {tests.map((t) => {
            const open = openTest === t.id;
            return (
              <li key={t.id} className="rounded-lg border border-line bg-panel px-3 py-3">
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-2 text-left"
                  onClick={() => setOpenTest(open ? null : t.id)}
                >
                  <div>
                    <p className="text-sm font-semibold text-fg">{t.title}</p>
                    <p className="text-xs text-fg-subtle">
                      {t.status} · {formatWhen(t.createdAt)}
                    </p>
                  </div>
                  <Badge variant="default">{open ? "Close" : "Open"}</Badge>
                </button>
                <p className="mt-2 text-xs leading-relaxed text-fg-3">{t.summary}</p>
                {open && (
                  <div className="mt-3 space-y-2">
                    <ul className="space-y-1 text-xs">
                      {t.metrics.map((m) => (
                        <li key={m.label} className="flex justify-between gap-2">
                          <span className="text-fg-3">{m.label}</span>
                          <span className={m.ok ? "text-fg-2" : "text-amber"}>{m.value}</span>
                        </li>
                      ))}
                    </ul>
                    {t.recommendations.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-amber">
                          Options
                        </p>
                        <ul className="mt-1 space-y-1 text-xs text-fg-2">
                          {t.recommendations.slice(0, 12).map((r) => (
                            <li key={r}>· {r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {t.openIssues[0] && (
                      <p className="text-xs text-amber">Open: {t.openIssues[0]}</p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {room === "briefs" && (
        <div className="space-y-3">
          {sessions.length === 0 && <p className="text-sm text-fg-muted">No briefs filed.</p>}
          {sessions.map((s) => {
            const answer = [...s.messages].reverse().find((m) => m.result);
            const open = openBrief === s.id;
            return (
              <Card key={s.id} className="border-line bg-panel">
                <CardContent className="space-y-3 p-4">
                  <button
                    type="button"
                    className="flex w-full items-start justify-between gap-2 text-left"
                    onClick={() => setOpenBrief(open ? null : s.id)}
                  >
                    <div>
                      <p className="text-sm font-semibold text-fg">{s.title}</p>
                      <p className="text-xs text-fg-subtle">
                        {s.mode} · {formatWhen(s.updatedAt)}
                      </p>
                    </div>
                    <Badge variant="default">{open ? "Close" : "Open"}</Badge>
                  </button>
                  {open && answer?.result && <ResearchResultView result={answer.result} />}
                  {open && !answer?.result && (
                    <p className="text-xs text-fg-muted">
                      Owner drop is filed. Specialists did not answer this one.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {room === "notes" && (
        <ul className="space-y-2">
          {notebook.map((n) => {
            const open = openNote === n.id;
            const who = getOfficeMember(n.expertId ?? "");
            return (
              <li key={n.id} className="rounded-lg border border-line bg-panel px-3 py-3">
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-2 text-left"
                  onClick={() => setOpenNote(open ? null : n.id)}
                >
                  <div>
                    <p className="text-sm font-semibold text-fg">{n.title}</p>
                    <p className="text-xs text-fg-subtle">
                      {who ? who.name : "Owner"} · {formatWhen(n.updatedAt)}
                    </p>
                  </div>
                </button>
                {open && (
                  <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-fg-2">
                    {n.body}
                  </pre>
                )}
              </li>
            );
          })}
        </ul>
      )}

    </div>
  );
}
