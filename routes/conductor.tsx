import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, Radio } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { PROVIDERS, type ProviderId } from "@/lib/conductor/catalog";
import { keyShape } from "@/lib/conductor/clean-key";
import { LANE_OFF, LANE_SEATS } from "@/lib/conductor/seats";
import { getConductorEnv, testConductorSlot } from "@/lib/conductor/server";
import { useConductor, type ConductorSlot } from "@/lib/conductor/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/conductor")({ component: ConductorPage });

function ConductorPage() {
  const slots = useConductor((s) => s.slots);
  const forceOffline = useConductor((s) => s.forceOffline);
  const lastTest = useConductor((s) => s.lastTest);
  const setForceOffline = useConductor((s) => s.setForceOffline);
  const patchSlot = useConductor((s) => s.patchSlot);
  const setProvider = useConductor((s) => s.setProvider);
  const setLastTest = useConductor((s) => s.setLastTest);
  const reset = useConductor((s) => s.reset);
  const [env, setEnv] = useState({ nvidia: false, nvidia2: false, nvidia3: false });
  const [testing, setTesting] = useState<string | null>(null);

  useEffect(() => {
    void getConductorEnv().then(setEnv).catch(() => undefined);
  }, []);

  async function test(slot: ConductorSlot) {
    if (!slot.apiKey.trim()) {
      toast.error("Paste a key in this lane first.");
      return;
    }
    setTesting(slot.id);
    try {
      const result = await testConductorSlot({
        data: {
          slot: {
            id: slot.id,
            name: slot.name,
            baseUrl: slot.baseUrl,
            model: slot.model,
            apiKey: slot.apiKey,
            maxTokens: 64,
            noThink: slot.noThink,
          },
        },
      });
      setLastTest({
        at: Date.now(),
        ok: result.ok,
        via: result.via,
        ms: result.ms,
        note: result.note,
      });
      if (result.ok) toast.success(result.note);
      else toast.error(result.note);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(null);
    }
  }

  return (
    <AppShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Conductor</Badge>
            <Badge variant="warn">INTERNAL</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-4xl">
            Live lanes
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Paste keys. First live lane wins. Failover walks the list. No Grok.
            No Anthropic. Seats below are locked to the first article.
          </p>
        </header>

        <section className="rounded-[var(--radius-lg)] border border-warn/40 bg-warn/5 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-warn">
            This preview is not the Mac room
          </p>
          <p className="mt-2 text-sm leading-relaxed text-fg">
            Doctor’s keys live on that box. They do not arrive here. This
            process has empty NVIDIA env. Same key still works — paste it in a
            lane on this page. Do not paste it in chat.
          </p>
        </section>

        <section className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-subtle">
            Server env (no secrets shown)
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <EnvChip on={env.nvidia} label="NVIDIA 1" />
            <EnvChip on={env.nvidia2} label="NVIDIA 2" />
            <EnvChip on={env.nvidia3} label="NVIDIA 3" />
            <Badge variant="default">Grok — not offered</Badge>
            <Badge variant="default">Anthropic — blocked</Badge>
          </div>
          <p className="mt-3 text-xs text-fg-subtle">
            Empty paste fields still fall back to server env if it is set on this box.
          </p>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={forceOffline}
              onChange={(e) => setForceOffline(e.target.checked)}
            />
            Force offline (lab knowledge only)
          </label>
          {lastTest && (
            <p className={cn("mt-3 text-sm", lastTest.ok ? "text-accent" : "text-danger")}>
              {lastTest.ok ? "Live" : "Down"} · {lastTest.via} · {lastTest.note}
            </p>
          )}
        </section>

        <ol className="grid gap-4 lg:grid-cols-3">
          {slots.map((slot, i) => {
            const seat = LANE_SEATS.find((s) => s.id === slot.id);
            return (
            <li
              key={slot.id}
              className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5"
            >
              {seat && (
                <div className="mb-4 rounded-[var(--radius-sm)] border border-accent/25 bg-accent-dim/20 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {seat.door} · {seat.model}
                  </p>
                  <p className="mt-1 text-sm font-medium">{seat.who.join(" · ")}</p>
                  <p className="mt-2 text-xs leading-relaxed text-fg-muted">{seat.job}</p>
                  <ul className="mt-2 space-y-1 text-xs text-fg-subtle">
                    {seat.jobs.map((j) => (
                      <li key={j}>{j}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                    Lane {i + 1}
                  </p>
                  <Input
                    value={slot.name}
                    onChange={(e) => patchSlot(slot.id, { name: e.target.value })}
                    className="mt-1 h-9 font-display text-sm font-semibold"
                    aria-label={`Lane ${i + 1} name`}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-fg-muted">
                  <input
                    type="checkbox"
                    checked={slot.enabled}
                    onChange={(e) => patchSlot(slot.id, { enabled: e.target.checked })}
                  />
                  On
                </label>
              </div>

              <label className="mt-4 block text-xs font-medium text-fg-muted">
                Provider
                <select
                  className="mt-1 flex h-10 w-full rounded-[var(--radius-sm)] border border-border bg-bg px-3 text-sm text-fg"
                  value={slot.provider}
                  onChange={(e) => setProvider(slot.id, e.target.value as ProviderId)}
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mt-3 block text-xs font-medium text-fg-muted">
                Base URL
                <Input
                  className="mt-1 font-mono text-xs"
                  value={slot.baseUrl}
                  onChange={(e) => patchSlot(slot.id, { baseUrl: e.target.value })}
                  placeholder="https://integrate.api.nvidia.com/v1"
                />
              </label>

              <label className="mt-3 block text-xs font-medium text-fg-muted">
                Model
                <Input
                  className="mt-1 font-mono text-xs"
                  value={slot.model}
                  onChange={(e) => patchSlot(slot.id, { model: e.target.value })}
                  list={`${slot.id}-models`}
                />
                <datalist id={`${slot.id}-models`}>
                  {PROVIDERS.find((p) => p.id === slot.provider)?.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </datalist>
              </label>

              <label className="mt-3 block text-xs font-medium text-fg-muted">
                API key
                <Input
                  className="mt-1 font-mono text-xs"
                  type="password"
                  autoComplete="off"
                  value={slot.apiKey}
                  onChange={(e) => patchSlot(slot.id, { apiKey: e.target.value })}
                  placeholder="Paste here. Stays in this browser."
                />
              </label>
              <p className="mt-1 text-[11px] text-fg-subtle">{keyShape(slot.apiKey)}</p>

              <label className="mt-3 block text-xs font-medium text-fg-muted">
                Max tokens
                <Input
                  className="mt-1"
                  type="number"
                  min={256}
                  max={8000}
                  value={slot.maxTokens}
                  onChange={(e) =>
                    patchSlot(slot.id, { maxTokens: Number(e.target.value) || 2800 })
                  }
                />
              </label>

              <label className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
                <input
                  type="checkbox"
                  checked={slot.noThink}
                  onChange={(e) => patchSlot(slot.id, { noThink: e.target.checked })}
                />
                NVIDIA-style: no think
              </label>

              <Button
                type="button"
                className="mt-4 min-h-11 w-full"
                disabled={testing === slot.id}
                onClick={() => void test(slot)}
              >
                {testing === slot.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Radio className="h-4 w-4" />
                )}
                Test this lane
              </Button>
            </li>
            );
          })}
        </ol>

        <section className="rounded-[var(--radius-md)] border border-border bg-bg p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
            Not on a lane
          </p>
          <ul className="mt-2 space-y-1 text-sm text-fg-muted">
            {LANE_OFF.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="min-h-11" onClick={reset}>
            Reset lanes
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

function EnvChip({ on, label }: { on: boolean; label: string }) {
  return (
    <Badge variant={on ? "success" : "default"}>
      {label} · {on ? "env set" : "env empty"}
    </Badge>
  );
}
