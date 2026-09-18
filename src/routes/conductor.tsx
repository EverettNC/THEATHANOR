import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { useEffect, useState } from "react";
import {
  Cable,
  CheckCircle2,
  Loader2,
  Radio,
  RotateCcw,
  Save,
  Shield,
  Zap,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { LabBreakdown } from "@/components/athanor/lab-breakdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getConductorEnvStatus, probeConductor } from "@/lib/conductor/server";
import { useConductorStore } from "@/lib/conductor/store";
import type { ProviderId, ProviderSlot } from "@/lib/conductor/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/conductor")({
  ...pageHead("Conductor"),
  component: ConductorPage,
});

type SlotId = Exclude<ProviderId, "offline">;

function SlotCard({
  slot,
  onChange,
}: {
  slot: ProviderSlot;
  onChange: (patch: Partial<ProviderSlot>) => void;
}) {
  return (
    <Card className={cn("border-line bg-panel", !slot.enabled && "opacity-70")}>
      <CardContent className="space-y-3 p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className={cn("h-4 w-4", slot.enabled ? "text-teal" : "text-fg-subtle")} />
            <h3 className="font-display text-base font-semibold text-fg">{slot.label}</h3>
            <Badge
              variant={
                slot.id === "nvidia" || slot.id === "nvidia2"
                  ? "accent"
                  : slot.id === "nebius"
                    ? "info"
                    : slot.id === "xai"
                      ? "warn"
                      : slot.id === "opus5"
                        ? "info"
                        : "default"
              }
            >
              {slot.id}
            </Badge>
          </div>
          <label className="flex items-center gap-2 text-sm text-fg-2">
            <input
              type="checkbox"
              checked={slot.enabled}
              onChange={(e) => onChange({ enabled: e.target.checked })}
              className="h-4 w-4 accent-teal"
            />
            Enabled
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-fg-3">
          Base URL
          <Input
            value={slot.baseUrl}
            onChange={(e) => onChange({ baseUrl: e.target.value })}
            className="mt-1 font-mono text-xs"
            spellCheck={false}
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-fg-3">
          Model
          <Input
            value={slot.model}
            onChange={(e) => onChange({ model: e.target.value })}
            className="mt-1 font-mono text-xs"
            spellCheck={false}
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-fg-3">
          API key (optional override)
          <Input
            type="password"
            value={slot.apiKey}
            onChange={(e) => onChange({ apiKey: e.target.value })}
            placeholder="Leave empty to use server env"
            className="mt-1 font-mono text-xs"
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 text-xs font-medium text-fg-3">
            Max tokens
            <Input
              type="number"
              min={256}
              max={32000}
              value={slot.maxTokens}
              onChange={(e) => onChange({ maxTokens: Number(e.target.value) || 2000 })}
              className="mt-1"
            />
          </label>
          <label className="flex items-end gap-2 pb-2 text-sm text-fg-2">
            <input
              type="checkbox"
              checked={slot.noThink}
              onChange={(e) => onChange({ noThink: e.target.checked })}
              className="h-4 w-4 accent-teal"
            />
            Send /no_think (NVIDIA-style)
          </label>
        </div>
      </CardContent>
    </Card>
  );
}

function ConductorPage() {
  const config = useConductorStore((s) => s.config);
  const setConfig = useConductorStore((s) => s.setConfig);
  const setSlot = useConductorStore((s) => s.setSlot);
  const resetDefaults = useConductorStore((s) => s.resetDefaults);
  const toOverride = useConductorStore((s) => s.toOverride);

  const [env, setEnv] = useState<{
    nvidiaEnv: boolean;
    nvidiaSource?: string | null;
    nebiusEnv?: boolean;
    xaiEnv: boolean;
    opus5Env?: boolean;
    nvidiaModel: string;
    nvidiaModel2?: string;
    nebiusModel?: string;
    xaiModel: string;
    opus5Model?: string;
  } | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeNote, setProbeNote] = useState<string | null>(null);

  useEffect(() => {
    void getConductorEnvStatus().then(setEnv).catch(() => setEnv(null));
  }, []);

  async function runProbe() {
    setProbing(true);
    setProbeNote(null);
    try {
      const result = await probeConductor({ data: { conductor: toOverride() } });
      if (result.ok) {
        const msg = `Live · ${result.provider} · ${result.model} · ${result.latencyMs}ms — ${result.sample}`;
        setProbeNote(msg);
        toast.success("Conductor probe OK");
      } else {
        const detail = "detail" in result && result.detail ? ` — ${result.detail}` : "";
        setProbeNote(
          `Failed: ${result.error}${result.tried?.length ? ` (tried ${result.tried.join(", ")})` : ""}${detail}`,
        );
        toast.error("Probe failed — see detail under Test");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Probe error";
      setProbeNote(msg);
      toast.error(msg);
    } finally {
      setProbing(false);
    }
  }

  const slots: SlotId[] = ["nvidia", "nvidia2", "nebius", "xai", "opus5", "custom"];

  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Conductor</Badge>
            <Badge variant="accent">API · model · priority</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">
            Global Conductor
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            One conductor. Two rooms and a sponsored street. Live brains are{" "}
            <strong className="text-fg">NVIDIA Super first</strong>, Ultra when heavy. Empty key
            is a dead slot — not fake-live. No Grok key required. Keys you paste stay in this
            browser. Everett is HNIC.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to="/lab">Product Lab</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/without-regret">Without Regret</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/floor">The Floor</Link>
            </Button>
          </div>
        </header>

        <LabBreakdown />

        {/* Status strip */}
        <Card className="border-line bg-panel">
          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm font-medium text-fg">
                <Cable className="h-4 w-4 text-amber" />
                Server env (without revealing secrets)
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant={env?.nvidiaEnv ? "success" : "default"}>
                  NVIDIA env {env?.nvidiaEnv ? `set · ${env.nvidiaSource ?? "NVIDIA_API_KEY"}` : "missing"}
                </Badge>
                <Badge variant={env?.nebiusEnv ? "success" : "default"}>
                  Nebius env {env?.nebiusEnv ? "set" : "missing"}
                </Badge>
                <Badge variant={env?.xaiEnv ? "success" : "default"}>
                  xAI env {env?.xaiEnv ? "set" : "missing"}
                </Badge>
                <Badge variant={env?.opus5Env ? "success" : "default"}>
                  Opus 5 env {env?.opus5Env ? "set" : "missing"}
                </Badge>
                {env && (
                  <span className="text-fg-subtle">
                    defaults · {env.nvidiaModel} · {env.nvidiaModel2 ?? "super"} ·{" "}
                    {env.nebiusModel ?? "nebius"} · {env.xaiModel} ·{" "}
                    {env.opus5Model ?? "opus5"}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm text-fg-2">
                <input
                  type="checkbox"
                  checked={config.forceOffline}
                  onChange={(e) => setConfig({ forceOffline: e.target.checked })}
                  className="h-4 w-4 accent-amber"
                />
                Force offline (lab knowledge only)
              </label>
              <Button type="button" variant="accent" onClick={runProbe} disabled={probing}>
                {probing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                Test connection
              </Button>
            </div>
          </CardContent>
        </Card>

        {probeNote && (
          <div
            className={cn(
              "rounded-xl border px-4 py-3 text-sm leading-relaxed",
              probeNote.startsWith("Live")
                ? "border-green/30 bg-green/10 text-fg-2"
                : "border-red/30 bg-red/10 text-fg-2",
            )}
          >
            {probeNote.startsWith("Live") ? (
              <CheckCircle2 className="mr-2 inline h-4 w-4 text-green" />
            ) : (
              <Shield className="mr-2 inline h-4 w-4 text-red" />
            )}
            {probeNote}
          </div>
        )}

        {/* Priority */}
        <section className="space-y-2">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-fg-subtle">
            Priority order
          </h2>
          <p className="text-xs text-fg-muted">
            First enabled provider with a key (Conductor paste or server env) wins. Failover walks
            the list.
          </p>
          <div className="flex flex-wrap gap-2">
            {config.order
              .filter((id): id is SlotId => id !== "offline")
              .map((id, i) => (
                <Badge key={id} variant="default" className="font-mono">
                  {i + 1}. {id}
                  {config.slots[id]?.enabled ? "" : " (off)"}
                </Badge>
              ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setConfig({
                  order: ["nvidia", "nvidia2", "nebius", "xai", "opus5", "custom"],
                })
              }
            >
              Ultra → Super → Nebius
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setConfig({
                  order: ["nvidia2", "nebius", "nvidia", "xai", "opus5", "custom"],
                })
              }
            >
              Super → Nebius (floor)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setConfig({
                  order: ["nebius", "nvidia2", "nvidia", "xai", "opus5", "custom"],
                })
              }
            >
              Nebius first
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setConfig({
                  order: ["xai", "nvidia", "nvidia2", "nebius", "opus5", "custom"],
                })
              }
            >
              xAI → NVIDIA
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setConfig({
                  order: ["custom", "nvidia", "nvidia2", "nebius", "xai", "opus5"],
                })
              }
            >
              Custom first (Ollama)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setConfig({
                  order: ["opus5", "nvidia", "nvidia2", "nebius", "xai", "custom"],
                })
              }
            >
              Opus 5 first
            </Button>
          </div>
        </section>

        {/* Slots */}
        <section className="grid gap-4 lg:grid-cols-1 xl:grid-cols-2">
          {slots.map((id) => (
            <SlotCard
              key={id}
              slot={config.slots[id]}
              onChange={(patch) => setSlot(id, patch)}
            />
          ))}
        </section>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="accent"
            onClick={() => {
              toast.success("Conductor settings saved in this browser");
            }}
          >
            <Save className="h-4 w-4" />
            Settings auto-save
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              resetDefaults();
              toast.message("Reset to defaults");
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset defaults
          </Button>
        </div>

        <Card className="border-amber/25 bg-amber-dim/20">
          <CardContent className="space-y-2 p-4 text-sm text-fg-2">
            <p className="font-semibold text-amber">Making it real</p>
            <ol className="list-decimal space-y-1 pl-5 text-fg-muted">
              <li>
                Paste a real key in a drop box: NVIDIA, Nebius, xAI, or Opus 5 (Claude family).
              </li>
              <li>Hit <strong className="text-fg">Test connection</strong> until you see Live.</li>
              <li>
                Run <Link to="/research" className="text-teal underline-offset-2 hover:underline">Research</Link>{" "}
                — briefs use Conductor.
              </li>
              <li>
                Score COTS in{" "}
                <Link to="/lab" className="text-teal underline-offset-2 hover:underline">Product Lab</Link>{" "}
                (architecture gate works offline; live models power deeper consults).
              </li>
              <li>Custom URL → local Ollama for offline sovereignty.</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </AthanorShell>
  );
}
