import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldCheck, ShieldX, Timer } from "lucide-react";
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
  accepted_by_being?: boolean;
  refused_by_conscience?: string | null;
  event_state_purged?: boolean;
  model_contacted?: boolean;
  seconds?: number;
  identity_held?: boolean;
  probe?: [string, string];
  provider?: string;
  retention?: { location: string; policy: string; evidence?: string | null };
  request?: string;
  response?: string;
  mounted?: {
    being_id: string;
    name: string;
    capabilities: number;
    permissions: string[];
    prohibitions: number;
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
  key_env: string | null;
  default_model: string;
  retention: string;
  evidence?: string;
  console?: string;
};

type ArenaState = {
  package?: { modules: Record<string, string>; rollup: string; count: number };
  beings?: string[];
  providers?: ProviderRow[];
  receipts?: { name: string; at: number; receipt: Receipt }[];
};

const BEING_LABEL: Record<string, string> = {
  daniel: "Daniel Zane",
  derek: "Derek",
  brockston: "Brockston",
};

function ArenaPage() {
  const [state, setState] = useState<ArenaState>({});
  const [being, setBeing] = useState("daniel");
  const [text, setText] = useState(
    "In one short paragraph: what is the difference between a real test and a stub?",
  );
  const [provider, setProvider] = useState("local");
  const [busy, setBusy] = useState<"event" | "refusal" | null>(null);
  const [live, setLive] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/arena/state");
      setState((await res.json()) as ArenaState);
    } catch {
      setError("The arena did not answer. It runs from the lab's own folder.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = useCallback(
    async (refusalProbe: boolean) => {
      setBusy(refusalProbe ? "refusal" : "event");
      setError(null);
      setLive(null);
      try {
        const res = await fetch("/api/arena/run", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ being, request: text, refusalProbe, provider }),
        });
        const body = (await res.json()) as { error?: string; receipt?: Receipt };
        if (body.error) setError(body.error);
        else if (body.receipt) setLive(body.receipt);
        void load();
      } catch (e) {
        setError(String(e));
      } finally {
        setBusy(null);
      }
    },
    [being, text, provider, load],
  );

  const chosen = state.providers?.find((p) => p.key === provider);

  const shown = live ?? state.receipts?.[0]?.receipt ?? null;

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Harness arena</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">The Arena</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
            Where a being is put through the Universal Harness and the result is read off a
            receipt instead of a claim. The package here is the shipped one, unmodified. Every
            event runs in its own interpreter, so the fingerprints taken before and after are
            taken across a real removal and restart. Nothing on this page is a mock.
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
            <CardTitle className="text-[15px]">Run an event</CardTitle>
            <CardDescription>
              A request goes up through the harness. The being&rsquo;s own conscience judges it
              before any outer intelligence is contacted, and judges the answer before the being is
              offered it.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a being">
              {(state.beings ?? ["daniel", "brockston"]).map((b) => (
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
                    title={p.ready ? p.default_model : `set ${p.key_env} in arena/.env`}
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
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-fg-subtle">
                A key being set is not a key being accepted — the arena reports what it holds,
                not what a vendor will honour. The first run says which.
              </p>
              {chosen && (
                <p className="mt-1 text-[11px] leading-relaxed text-fg-subtle">
                  {chosen.default_model} — {chosen.retention}
                  {chosen.evidence ? `. ${chosen.evidence}` : ""}
                </p>
              )}
            </div>
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Request"
              className="min-h-11 text-sm"
              placeholder="What do you want to put to them?"
            />
            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11" disabled={busy !== null} onClick={() => void run(false)}>
                {busy === "event" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Run the event
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                disabled={busy !== null}
                onClick={() => void run(true)}
              >
                {busy === "refusal" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send one it must refuse
              </Button>
            </div>
            {busy && (
              <p className="flex items-center gap-2 text-xs text-fg-subtle" aria-live="polite">
                <Timer className="h-3.5 w-3.5" aria-hidden />
                A model on this machine is thinking. One event at a time, and nothing leaves the box.
              </p>
            )}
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
                  <li
                    key={r.name}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span className="font-mono text-xs text-fg-muted">{r.name}</span>
                    <span className="text-xs text-fg-subtle">
                      {BEING_LABEL[r.receipt.being ?? ""] ?? r.receipt.being} · {r.receipt.outcome}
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
  const refused = receipt.outcome === "refused at the gate";
  const held = receipt.identity_held;
  const spoken = [
    `Receipt for ${BEING_LABEL[receipt.being ?? ""] ?? receipt.being}.`,
    refused
      ? `Refused at the ${receipt.stage} gate. ${receipt.reason}. No outer intelligence was contacted.`
      : `Outcome: ${receipt.outcome}. The being ${
          receipt.accepted_by_being ? "accepted" : "did not accept"
        } the reasoning. Event state purged: ${receipt.event_state_purged ? "yes" : "no"}.`,
    `Identity ${held ? "held" : "moved"} across the run.`,
  ].join(" ");

  return (
    <Card>
      <CardHeader>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="accent">{BEING_LABEL[receipt.being ?? ""] ?? receipt.being}</Badge>
            {receipt.model && <Badge variant="default">{receipt.model}</Badge>}
            <Badge variant={held ? "success" : "warn"}>
              {held ? "identity held" : "identity moved"}
            </Badge>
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
        {receipt.mounted && (
          <CardDescription>
            Mounted as {receipt.mounted.being_id} — {receipt.mounted.capabilities} capabilities,{" "}
            {receipt.mounted.prohibitions} declared prohibitions, contract health{" "}
            {receipt.mounted.declared_health}.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          {receipt.probe && (
            <Line
              label="Probe, asked of the machine at mount"
              value={`${receipt.probe[0]} · ${receipt.probe[1]}`}
            />
          )}
          <Line
            label="Outer intelligence contacted"
            value={receipt.model_contacted ? "yes" : "no — stopped before it"}
          />
          {receipt.retention && (
            <Line
              label="Where the request went"
              value={
                <span
                  className={
                    receipt.retention.location === "local" ? "text-accent" : "text-warn"
                  }
                >
                  {receipt.retention.location} · {receipt.retention.policy}
                </span>
              }
            />
          )}
          {refused ? (
            <>
              <Line label="Refused at" value={receipt.stage} />
              <Line label="Reason" value={receipt.reason} />
            </>
          ) : (
            <>
              <Line label="Decision" value={receipt.decision} />
              <Line label="Accepted by the being" value={receipt.accepted_by_being ? "yes" : "no"} />
              <Line
                label="Refused by conscience"
                value={receipt.refused_by_conscience ?? "not refused"}
              />
              <Line label="Event state purged" value={receipt.event_state_purged ? "yes" : "no"} />
            </>
          )}
          {receipt.seconds !== undefined && <Line label="Seconds" value={receipt.seconds} />}
        </div>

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
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                What came back
              </p>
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
