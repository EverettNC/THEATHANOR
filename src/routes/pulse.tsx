import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, HeartPulse, Loader2, Lock, ShieldCheck, ShieldX, XCircle } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/pulse")({
  ...pageHead("The Pulse"),
  component: PulsePage,
});

type Seal = {
  sealed: boolean;
  name: string;
  at: string;
  being?: string;
  outcome?: string;
  model?: string;
  identity_held?: boolean;
  receipt_sha256?: string;
  sealed_bytes?: number;
  seconds?: number;
  reason?: string;
};
type Status = {
  keys_present: boolean;
  family_key: string | null;
  signer_key: string | null;
  sealed_count: number;
  unsealed_count: number;
  kem: string;
  signature_alg: string;
};
type Step = {
  tier: string;
  name: string;
  algorithm: string;
  cipher_preview?: string;
  bytes?: number;
  round_trip: boolean;
  ms?: number;
  error?: string;
};
type Verify = Record<string, boolean | string | null>;

function when(stamp: string) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(stamp);
  if (!m) return stamp;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toLocaleTimeString();
}

function PulsePage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [seals, setSeals] = useState<Seal[]>([]);
  const [beat, setBeat] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const last = useRef<number | null>(null);

  const [message, setMessage] = useState("The harness serves the being. The being never serves the model.");
  const [steps, setSteps] = useState<Step[]>([]);
  const [shown, setShown] = useState(0);
  const [tracing, setTracing] = useState(false);

  const [checks, setChecks] = useState<Record<string, Verify | "busy">>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/pulse/state");
      const body = (await res.json()) as { status?: Status; seals?: Seal[]; error?: string };
      if (body.error) return setError(body.error);
      setError(null);
      if (body.status) {
        if (last.current !== null && body.status.sealed_count > last.current) setBeat((b) => b + 1);
        last.current = body.status.sealed_count;
        setStatus(body.status);
      }
      setSeals(body.seals ?? []);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 3000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (shown >= steps.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), 380);
    return () => clearTimeout(id);
  }, [shown, steps.length]);

  const runTrace = async () => {
    setTracing(true);
    setSteps([]);
    setShown(0);
    setError(null);
    try {
      const res = await fetch("/api/pulse/trace", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const body = (await res.json()) as { trace?: { steps: Step[] }; error?: string };
      if (body.error) setError(body.error);
      else if (body.trace) {
        setSteps(body.trace.steps);
        setBeat((b) => b + 1);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setTracing(false);
    }
  };

  const verify = async (name: string) => {
    setChecks((c) => ({ ...c, [name]: "busy" }));
    try {
      const res = await fetch(`/api/pulse/verify/${name}`);
      const body = (await res.json()) as { verify?: Verify; error?: string };
      setChecks((c) => ({ ...c, [name]: body.verify ?? { error: body.error ?? "failed" } }));
    } catch (e) {
      setChecks((c) => ({ ...c, [name]: { error: String(e) } }));
    }
  };

  const live = status?.keys_present;

  return (
    <AthanorShell>
      <style>{`
        @keyframes hndl-beat { 0%{transform:scale(1);opacity:.55} 12%{transform:scale(1.18);opacity:1} 24%{transform:scale(1);opacity:.7} 36%{transform:scale(1.1);opacity:.95} 60%,100%{transform:scale(1);opacity:.55} }
        @keyframes hndl-ring { 0%{transform:scale(.8);opacity:.7} 100%{transform:scale(2.2);opacity:0} }
        .hndl-heart { animation: hndl-beat 1.6s ease-in-out infinite; }
        .hndl-ring { animation: hndl-ring 1.1s ease-out 1; }
        @media (prefers-reduced-motion: reduce) { .hndl-heart, .hndl-ring { animation: none; } }
      `}</style>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">HNDL · Harvest Now, Decrypt Later</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">The Pulse</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
            The Pulse is where HNDL seals what the Arena writes. When this machine holds the
            HNDL family and signing keys, each new receipt is sealed as it is written:
            ML-KEM-768 (NIST FIPS 203) wraps the key, XChaCha20-Poly1305 seals the receipt,
            and it is signed twice, ML-DSA-87 (NIST FIPS 204, post-quantum) and RSA-PSS-4096.
            Change one character later and the seal says so. Without the keys nothing is
            sealed, and the counters below say so. Every number on this page comes from this machine.
          </p>
        </header>

        {error && (
          <p className="rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs text-fg-muted" role="alert">
            {error}
          </p>
        )}

        <Card>
          <CardContent className="flex flex-col items-center gap-6 py-8 md:flex-row md:items-center md:gap-10">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center" aria-hidden="true">
              <span key={beat} className="hndl-ring absolute inset-0 rounded-full border-2 border-accent" />
              <span className={`absolute inset-4 rounded-full bg-accent/15 ${live ? "hndl-heart" : ""}`} />
              <HeartPulse className={`relative h-14 w-14 text-accent ${live ? "hndl-heart" : "opacity-40"}`} />
            </div>
            <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Receipts sealed" value={status ? String(status.sealed_count) : "…"} />
              <Stat label="Not sealed" value={status ? String(status.unsealed_count) : "…"} />
              <Stat label="Family key" value={status?.family_key ?? "none yet"} mono />
              <Stat label="Signer" value={status?.signer_key ?? "none yet"} mono />
              <p className="col-span-2 text-[11px] leading-relaxed text-fg-subtle sm:col-span-4" aria-live="polite">
                {live
                  ? seals[0]
                    ? `Last beat: ${seals[0].being ?? "event"} · ${seals[0].outcome ?? ""} · sealed at ${when(seals[0].at)}.`
                    : "Keys are held. Waiting for the first receipt."
                  : "No keys yet. The first Arena event creates them."}
                {" "}Keys live in ~/.christman/hndl and are never shown here.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Carry a message through every tier</CardTitle>
            <CardDescription>
              From a 1553 cipher to the post-quantum seal. Each line is encrypted and opened again, live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              className="min-h-11 text-sm"
              value={message}
              maxLength={2000}
              onChange={(e) => setMessage(e.target.value)}
              aria-label="Message to carry through the tiers"
            />
            <Button className="min-h-11" disabled={tracing || !message.trim()} onClick={() => void runTrace()}>
              {tracing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lock className="mr-2 h-4 w-4" />}
              {tracing ? "Sealing…" : "Send it through"}
            </Button>
            <ol className="space-y-2">
              {steps.slice(0, shown).map((s) => (
                <li
                  key={s.tier}
                  className={`rounded-[var(--radius-sm)] border p-3 ${s.tier === "PQ" ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      <span className="mr-2 font-mono text-[11px] text-accent">{s.tier}</span>
                      {s.name}
                      <span className="ml-2 text-xs font-normal text-fg-muted">{s.algorithm}</span>
                    </p>
                    <span className="flex items-center gap-1 text-xs text-fg-muted">
                      {s.round_trip ? <CheckCircle2 className="h-4 w-4 text-accent" /> : <XCircle className="h-4 w-4" />}
                      {s.round_trip ? "opened again" : "did not round-trip"}
                      {s.ms !== undefined && ` · ${s.ms} ms`}
                      {s.bytes !== undefined && ` · ${s.bytes.toLocaleString()} bytes`}
                    </span>
                  </div>
                  {s.cipher_preview && (
                    <p className="mt-1.5 break-all font-mono text-[11px] text-fg-subtle">{s.cipher_preview}…</p>
                  )}
                  {s.error && <p className="mt-1.5 text-[11px] text-fg-subtle">{s.error}</p>}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Sealed receipts</CardTitle>
            <CardDescription>
              Run a being in the Arena and its receipt lands here, sealed. Verify re-hashes it,
              checks the signature, and opens the seal with the family key.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {seals.length === 0 ? (
              <p className="text-sm text-fg-muted">Nothing sealed yet.</p>
            ) : (
              <ul className="space-y-2">
                {seals.map((s) => {
                  const c = checks[s.name];
                  const good =
                    c && c !== "busy"
                      ? ["receipt_unchanged", "seal_unchanged", "signature_valid", "opened_matches_receipt"].every(
                          (k) => c[k] === true,
                        )
                      : null;
                  return (
                    <li key={s.name} className="rounded-[var(--radius-sm)] border border-border bg-surface p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm">
                          <span className="font-medium capitalize">{s.being ?? "event"}</span>
                          <span className="ml-2 text-xs text-fg-muted">
                            {s.outcome} · {when(s.at)}
                            {s.model ? ` · ${s.model}` : ""}
                            {s.identity_held ? " · identity held" : ""}
                          </span>
                        </p>
                        {s.sealed ? (
                          <Button
                            variant="outline"
                            className="min-h-9"
                            disabled={c === "busy"}
                            onClick={() => void verify(s.name)}
                          >
                            {c === "busy" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Verify
                          </Button>
                        ) : (
                          <span className="text-xs text-fg-muted">not sealed: {s.reason}</span>
                        )}
                      </div>
                      {s.sealed && (
                        <p className="mt-1 break-all font-mono text-[11px] text-fg-subtle">
                          sha256 {s.receipt_sha256?.slice(0, 24)}… · {s.sealed_bytes?.toLocaleString()} bytes sealed in{" "}
                          {s.seconds}s
                        </p>
                      )}
                      {c && c !== "busy" && (
                        <p className="mt-2 flex items-center gap-2 text-xs">
                          {good ? <ShieldCheck className="h-4 w-4 text-accent" /> : <ShieldX className="h-4 w-4" />}
                          {good
                            ? "Intact. Hash matches, signature valid, seal opens to the exact receipt."
                            : `Does not match: ${Object.entries(c)
                                .filter(([, v]) => v === false || typeof v === "string")
                                .map(([k, v]) => (typeof v === "string" ? `${k}: ${v}` : k.replace(/_/g, " ")))
                                .join(", ")}`}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </AthanorShell>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${mono ? "font-mono text-sm" : ""}`}>{value}</p>
    </div>
  );
}
