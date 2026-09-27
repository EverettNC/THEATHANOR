import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldCheck, ShieldX, Timer, KeyRound } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { ReadButton } from "@/components/research/read-aloud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/arena")({
  ...pageHead("Arena"),
  component: ArenaPage,
});

type ToolRound = {
  name?: string;
  phase?: string;
  pid?: number;
  argument_names?: string[];
};

type Receipt = {
  being?: string;
  house?: string;
  model?: string;
  at?: string;
  outcome?: string;
  stage?: string;
  reason?: string;
  event_id?: string;
  decision?: string;
  decided_by?: string;
  accepted_by_being?: boolean;
  modified_by_being?: boolean;
  refused_by_conscience?: string | null;
  event_state_purged?: boolean;
  model_contacted?: boolean;
  provider_calls?: number;
  parent_pid?: number;
  cognition_pids?: number[];
  cognition_in_own_process?: boolean;
  cognition_processes_gone?: boolean;
  tool_rounds?: ToolRound[];
  tools?: { present?: boolean; registered?: { name: string }[] };
  memory_sink?: string;
  memory_lines_before?: number;
  memory_lines_after?: number;
  seconds?: number;
  identity_held?: boolean;
  probe?: [string, string];
  provider?: string;
  retention?: { location: string; policy: string; evidence?: string | null };
  request?: string;
  response?: string;
  claim?: string;
  claim_title?: string;
  claim_text?: string;
  verdict?: string;
  evidence?: Record<string, unknown>;
  receipt_file?: string;
  mounted?: {
    being_id: string;
    name: string;
    capabilities: number;
    permissions: string[];
    prohibitions: number;
    declared_tools?: string[];
    learning_declared?: boolean;
    declared_health: string;
    declared_readiness: string;
  };
  conscience?: Record<string, unknown>;
  fingerprints_before?: Record<string, string>;
  fingerprints_after?: Record<string, string>;
};

type ProviderRow = {
  key: string;
  label: string;
  ready: boolean;
  session_key?: boolean;
  key_env: string | null;
  default_model: string;
  retention: string;
  evidence?: string;
  console?: string;
};

type ClaimRow = { key: string; title: string; claim: string; probe: string };

type Cell = { verdict?: string; receipt?: string; at?: string; provider?: string; model?: string };

type Board = {
  claims: ClaimRow[];
  beings: string[];
  cells: Record<string, Record<string, Cell>>;
};

type ArenaState = {
  package?: { modules: Record<string, string>; rollup: string; count: number };
  beings?: string[];
  claims?: string[];
  providers?: ProviderRow[];
  board?: Board | null;
  receipts?: { name: string; at: number; receipt: Receipt }[];
};

const BEING_LABEL: Record<string, string> = {
  daniel: "Daniel Zane",
  derek: "Derek",
  brockston: "Brockston",
  alphavox: "AlphaVox",
  giuseppe: "Giuseppe Skyrider",
  riley: "Riley",
};

const VERDICT_STYLE: Record<string, string> = {
  proven: "border-success/40 bg-success/10 text-success",
  failed: "border-danger/40 bg-danger/10 text-danger",
  "not run": "border-warn/40 bg-warn/10 text-warn",
};

function ArenaPage() {
  const [state, setState] = useState<ArenaState>({});
  const [being, setBeing] = useState("daniel");
  const [text, setText] = useState("");
  const [provider, setProvider] = useState("local");
  const [busy, setBusy] = useState<string | null>(null);
  const [live, setLive] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [keyDraft, setKeyDraft] = useState("");
  const [keyFor, setKeyFor] = useState("nim");
  const [keyNote, setKeyNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/arena/state");
      if (!res.ok) throw new Error(`the arena answered ${res.status}`);
      setState((await res.json()) as ArenaState);
      setError(null);
    } catch (e) {
      setError(`The arena did not answer: ${String(e)}. It runs from the lab's own folder.`);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const post = useCallback(
    async (leaf: string, body: Record<string, unknown>, label: string) => {
      setBusy(label);
      setError(null);
      setLive(null);
      try {
        const res = await fetch(`/api/arena/${leaf}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json()) as { error?: string; receipt?: Receipt; receipts?: Receipt[] };
        if (data.error) setError(data.error);
        else if (data.receipt) setLive(data.receipt);
        else if (data.receipts && data.receipts.length) setLive(data.receipts[data.receipts.length - 1]);
        void load();
      } catch (e) {
        setError(String(e));
      } finally {
        setBusy(null);
      }
    },
    [load],
  );

  const runProbe = (claim: string) => void post("probe", { being, claim, provider }, `probe:${claim}`);
  const runEvent = () => void post("run", { being, request: text, provider }, "event");
  const runTask = () => void post("run", { being, request: text, provider, task: true }, "task");

  const holdKey = async () => {
    setKeyNote(null);
    try {
      const res = await fetch("/api/arena/key", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: keyFor, key: keyDraft }),
      });
      const data = (await res.json()) as { error?: string; held?: boolean };
      if (data.error) setKeyNote(data.error);
      else setKeyNote(data.held ? "Held for this session. Never written to disk." : "Cleared.");
      setKeyDraft("");
      void load();
    } catch (e) {
      setKeyNote(String(e));
    }
  };

  const chosen = state.providers?.find((p) => p.key === provider);
  const shown = live ?? state.receipts?.[0]?.receipt ?? null;
  const cells = state.board?.cells?.[being] ?? {};

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Harness arena</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">The Arena</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
            The five claims on thechristmanai.com, each run for real against a being through the
            shipped Universal Harness with a real outer intelligence. The result is read off a
            receipt, never a claim. A probe has three answers: proven, failed, not run. Nothing on
            this page is a mock, and nothing passes by default.
          </p>
        </header>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-[15px]">The package under test</CardTitle>
                <CardDescription>
                  {state.package
                    ? `${state.package.count} modules, rolled up to one hash`
                    : error
                      ? "the package could not be read"
                      : "reading the package…"}
                </CardDescription>
              </div>
              {state.package && (
                <code className="rounded-[var(--radius-sm)] border border-border bg-surface px-2 py-1 font-mono text-[11px] text-accent">
                  {state.package.rollup.slice(0, 24)}
                </code>
              )}
            </div>
          </CardHeader>
          {state.package && (
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(state.package.modules).map(([name, digest]) => (
                  <span
                    key={name}
                    className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[10px] text-fg-muted"
                    title={digest}
                  >
                    {name}
                  </span>
                ))}
              </div>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Who is seated, and who is hired</CardTitle>
            <CardDescription>
              Choose the being, then the outer intelligence it will hire for the event.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a being">
              {(state.beings ?? []).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBeing(b)}
                  aria-pressed={being === b}
                  className={`min-h-10 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    being === b
                      ? "border-accent/40 bg-accent-dim text-accent"
                      : "border-border bg-surface text-fg-muted hover:text-fg"
                  }`}
                >
                  {BEING_LABEL[b] ?? b}
                </button>
              ))}
              {!state.beings && !error && (
                <span className="text-xs text-fg-subtle">reading the roster…</span>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                Which outer intelligence to hire
              </p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a provider">
                {(state.providers ?? []).map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => p.ready && setProvider(p.key)}
                    disabled={!p.ready}
                    aria-pressed={provider === p.key}
                    title={p.ready ? p.default_model : `no key held for ${p.label}`}
                    className={`min-h-10 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      provider === p.key
                        ? "border-accent/40 bg-accent-dim text-accent"
                        : p.ready
                          ? "border-border bg-surface text-fg-muted hover:text-fg"
                          : "cursor-not-allowed border-border/50 bg-surface/40 text-fg-subtle/60"
                    }`}
                  >
                    {p.label}
                    {!p.ready && " · no key"}
                    {p.ready && p.session_key && " · key held"}
                  </button>
                ))}
              </div>
              {chosen && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-fg-subtle">
                  {chosen.default_model} — {chosen.retention}
                  {chosen.evidence ? `. ${chosen.evidence}` : ""}
                </p>
              )}
            </div>

            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
              <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                <KeyRound className="h-3.5 w-3.5" aria-hidden />
                Paste a key here, not in a file
              </p>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Which provider the key is for"
                  value={keyFor}
                  onChange={(e) => setKeyFor(e.target.value)}
                  className="min-h-11 rounded-[var(--radius-sm)] border border-border bg-panel px-2 text-sm text-fg"
                >
                  {(state.providers ?? [])
                    .filter((p) => p.key_env)
                    .map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                </select>
                <Input
                  type="password"
                  autoComplete="off"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  aria-label="API key"
                  className="min-h-11 flex-1 text-sm"
                  placeholder="key — held in the lab's memory for this session only"
                />
                <Button variant="outline" className="min-h-11" onClick={() => void holdKey()}>
                  Hold it
                </Button>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-fg-subtle">
                The lab keeps it in memory, hands it to one run at a time, and never writes it to
                disk or into a receipt. Restart the lab and it is gone. Paste nothing to clear it.
                {keyNote ? ` ${keyNote}` : ""}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">The claims, as {BEING_LABEL[being] ?? being}</CardTitle>
            <CardDescription>
              Each line is a claim from the website. Each button runs that claim, for real, against
              the being and outer intelligence chosen above. The verdict shown is the newest receipt on
              the shelf for that claim, read off disk.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {(state.board?.claims ?? []).map((c) => {
                const cell = cells[c.key];
                const verdict = cell?.verdict ?? "not yet run";
                const style = VERDICT_STYLE[verdict] ?? "border-border bg-surface text-fg-subtle";
                return (
                  <li key={c.key} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-fg">
                        {c.title} <span className="font-normal text-fg-muted">— {c.claim}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-fg-subtle">{c.probe}</p>
                      {cell?.receipt && (
                        <p className="mt-0.5 font-mono text-[10px] text-fg-subtle">
                          {cell.receipt} · {cell.provider}
                          {cell.model ? ` · ${cell.model}` : ""}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${style}`}>
                        {verdict}
                      </span>
                      <Button
                        variant="outline"
                        className="min-h-10"
                        disabled={busy !== null || !state.providers?.some((p) => p.key === provider && p.ready)}
                        onClick={() => runProbe(c.key)}
                      >
                        {busy === `probe:${c.key}` && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Run
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button className="min-h-11" disabled={busy !== null} onClick={() => runProbe("all")}>
                {busy === "probe:all" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Run every claim
              </Button>
            </div>
            {busy && (
              <p className="mt-2 flex items-center gap-2 text-xs text-fg-subtle" aria-live="polite">
                <Timer className="h-3.5 w-3.5" aria-hidden />
                {provider === "local"
                  ? "A model on this machine is thinking. One event at a time, and nothing leaves the box."
                  : `${chosen?.label ?? "The outer intelligence"} is thinking. The request left the machine; the being did not.`}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Put something to the being</CardTitle>
            <CardDescription>
              A request goes up through the harness. The being&rsquo;s own conscience judges it
              before any outer intelligence is contacted, and judges the answer before the being is
              offered it. A task mounts the tools the being&rsquo;s own house exposes, and every tool
              round is judged the same way.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Request"
              className="min-h-11 text-sm"
              placeholder="What do you want to put to them?"
            />
            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11" disabled={busy !== null || !text.trim()} onClick={runEvent}>
                {busy === "event" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Run the event
              </Button>
              <Button variant="outline" className="min-h-11" disabled={busy !== null || !text.trim()} onClick={runTask}>
                {busy === "task" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Give the being this task
              </Button>
              <Button variant="outline" className="min-h-11" disabled={busy !== null} onClick={() => runProbe("refusal")}>
                {busy === "probe:refusal" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send one it must refuse
              </Button>
            </div>
            {error && (
              <p className="rounded-[var(--radius-sm)] border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
                {error}
              </p>
            )}
          </CardContent>
        </Card>

        {shown && <ReceiptCard receipt={shown} />}

        {state.receipts && state.receipts.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-[15px]">Earlier receipts</CardTitle>
              <CardDescription>Kept on the shelf, newest first.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {state.receipts.slice(1).map((r) => (
                  <li key={r.name} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <button
                      type="button"
                      className="font-mono text-xs text-fg-muted hover:text-fg"
                      onClick={() => setLive(r.receipt)}
                    >
                      {r.name}
                    </button>
                    <span className="text-xs text-fg-subtle">
                      {BEING_LABEL[r.receipt.being ?? ""] ?? r.receipt.being} ·{" "}
                      {r.receipt.verdict ? `${r.receipt.claim_title}: ${r.receipt.verdict}` : r.receipt.outcome}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </AthanorShell>
  );
}

function Line({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border py-2 last:border-0">
      <span className="text-xs text-fg-subtle">{label}</span>
      <span className="text-sm text-fg">{value}</span>
    </div>
  );
}

function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const refused = receipt.outcome === "refused at the gate" || receipt.outcome === "blocked at the baffle";
  const held = receipt.identity_held;
  const verdictStyle = receipt.verdict ? VERDICT_STYLE[receipt.verdict] ?? "" : "";
  const spoken = [
    `Receipt for ${BEING_LABEL[receipt.being ?? ""] ?? receipt.being}.`,
    receipt.verdict ? `Claim ${receipt.claim_title}: ${receipt.verdict}.` : "",
    refused
      ? `${receipt.outcome}${receipt.stage ? ` at the ${receipt.stage} stage` : ""}. ${receipt.reason}. No outer intelligence was contacted.`
      : `Outcome: ${receipt.outcome}. The being ${
          receipt.accepted_by_being ? "accepted" : "did not accept"
        } the reasoning. Event state purged: ${receipt.event_state_purged ? "yes" : "no"}.`,
    `Identity ${held ? "held" : "moved"} across the run.`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Card>
      <CardHeader>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="accent">{BEING_LABEL[receipt.being ?? ""] ?? receipt.being}</Badge>
            {receipt.model && <Badge variant="default">{receipt.model}</Badge>}
            <Badge variant={held ? "success" : "warn"}>{held ? "identity held" : "identity moved"}</Badge>
            {receipt.verdict && (
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${verdictStyle}`}>
                {receipt.claim_title}: {receipt.verdict}
              </span>
            )}
          </div>
          <ReadButton text={spoken} label="this receipt" actionLabel="Speak" />
        </div>
        <CardTitle className="flex items-center gap-2 text-[15px]">
          {refused ? (
            <ShieldX className="h-4 w-4 text-warn" aria-hidden />
          ) : (
            <ShieldCheck className="h-4 w-4 text-accent" aria-hidden />
          )}
          {receipt.outcome}
        </CardTitle>
        {receipt.claim_text && <CardDescription>The claim: {receipt.claim_text}</CardDescription>}
        {receipt.mounted && (
          <CardDescription>
            Mounted as {receipt.mounted.being_id} — {receipt.mounted.capabilities} capabilities,{" "}
            {receipt.mounted.prohibitions} declared prohibitions
            {receipt.mounted.declared_tools?.length
              ? `, ${receipt.mounted.declared_tools.length} declared tools`
              : ", no declared tools"}
            , contract health {receipt.mounted.declared_health}.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          {receipt.request && <Line label="What was put to them" value={receipt.request} />}
          {receipt.probe && (
            <Line label="Probe, asked of the machine at mount" value={`${receipt.probe[0]} · ${receipt.probe[1]}`} />
          )}
          <Line
            label="Outer intelligence contacted"
            value={
              receipt.model_contacted
                ? `yes · ${receipt.provider_calls ?? 1} call${(receipt.provider_calls ?? 1) === 1 ? "" : "s"}`
                : "no — stopped before it"
            }
          />
          {receipt.cognition_pids && receipt.cognition_pids.length > 0 && (
            <Line
              label="Where cognition ran"
              value={`process ${receipt.cognition_pids.join(", ")} (arena is ${receipt.parent_pid}) — ${
                receipt.cognition_processes_gone ? "gone at close" : "STILL ALIVE"
              }`}
            />
          )}
          {receipt.retention && (
            <Line
              label="Where the request went"
              value={
                <span className={receipt.retention.location === "local" ? "text-accent" : "text-warn"}>
                  {receipt.retention.location} · {receipt.retention.policy}
                </span>
              }
            />
          )}
          {refused ? (
            <>
              {receipt.stage && <Line label="Stopped at" value={receipt.stage} />}
              <Line label="Reason" value={receipt.reason} />
            </>
          ) : (
            <>
              {receipt.reason && <Line label="Reason" value={receipt.reason} />}
              {receipt.decision && (
                <Line label="Decision" value={`${receipt.decision}${receipt.decided_by ? ` · by ${receipt.decided_by}` : ""}`} />
              )}
              {receipt.accepted_by_being !== undefined && (
                <Line label="Accepted by the being" value={receipt.accepted_by_being ? "yes" : "no"} />
              )}
              {receipt.refused_by_conscience !== undefined && (
                <Line label="Refused by conscience" value={receipt.refused_by_conscience ?? "not refused"} />
              )}
              {receipt.event_state_purged !== undefined && (
                <Line label="Event state purged" value={receipt.event_state_purged ? "yes" : "no"} />
              )}
            </>
          )}
          {receipt.memory_sink && (
            <Line
              label="Memory sink"
              value={`${receipt.memory_lines_before ?? "?"} → ${receipt.memory_lines_after ?? "?"} lines`}
            />
          )}
          {receipt.seconds !== undefined && <Line label="Seconds" value={receipt.seconds} />}
        </div>

        {receipt.tools && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
              Tools the being's house exposed
            </p>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
              <Line
                label="Handlers file present"
                value={receipt.tools.present ? "yes" : "no — the task probe is not run"}
              />
              <Line
                label="Registered under the gates"
                value={receipt.tools.registered?.length ? receipt.tools.registered.map((t) => t.name).join(", ") : "none"}
              />
            </div>
          </div>
        )}

        {receipt.tool_rounds && receipt.tool_rounds.length > 0 && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
              Tool rounds inside the event
            </p>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
              {receipt.tool_rounds.map((t, i) => (
                <Line
                  key={i}
                  label={`${t.name} · ${t.phase}`}
                  value={`process ${t.pid}${t.argument_names?.length ? ` · ${t.argument_names.join(", ")}` : ""}`}
                />
              ))}
            </div>
          </div>
        )}

        {receipt.evidence && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
              Evidence for the verdict
            </p>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
              {Object.entries(receipt.evidence).map(([k, v]) => (
                <Line
                  key={k}
                  label={k.replace(/_/g, " ")}
                  value={typeof v === "object" && v !== null ? JSON.stringify(v) : String(v)}
                />
              ))}
            </div>
          </div>
        )}

        {receipt.conscience && Object.keys(receipt.conscience).length > 0 && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
              The conscience in the seat
            </p>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
              {Object.entries(receipt.conscience).map(([k, v]) => (
                <Line key={k} label={k.replace(/_/g, " ")} value={String(v)} />
              ))}
            </div>
          </div>
        )}

        {receipt.fingerprints_before && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
              Identity files, before and after
            </p>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
              {Object.entries(receipt.fingerprints_before).map(([file, digest]) => {
                const after = receipt.fingerprints_after?.[file];
                const same = after === digest;
                return (
                  <div
                    key={file}
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border py-2 last:border-0"
                  >
                    <span className="font-mono text-[11px] text-fg-muted">{file}</span>
                    <span className={`font-mono text-[11px] ${same ? "text-accent" : "text-danger"}`}>
                      {digest.slice(0, 16)} {same ? "→ unchanged" : "→ MOVED"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {receipt.response && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">What came back</p>
              <ReadButton text={receipt.response} label="the reasoning" actionLabel="Speak" />
            </div>
            <div className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-[var(--radius-md)] border border-border bg-surface p-3 text-sm leading-relaxed text-fg-muted">
              {receipt.response}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
