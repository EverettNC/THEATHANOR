import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import {
  Download,
  Link2,
  Link2Off,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INTEGRATION_SCENARIOS } from "@/lib/integration/scenarios";
import { useIntegrationStore } from "@/lib/integration/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/integration")({
  ...pageHead("Integration"),
  component: IntegrationPage,
});

function healthColor(h: string) {
  if (h === "nominal") return "text-green border-green/30 bg-green/10";
  if (h === "degraded") return "text-amber border-amber/30 bg-amber/10";
  if (h === "attacked") return "text-red border-red/30 bg-red/10";
  return "text-fg-muted border-line bg-panel";
}

function IntegrationPage() {
  const state = useIntegrationStore();
  const {
    coupled,
    chassisProfile,
    sheathPower,
    chassisPower,
    airGapMm,
    gapState,
    coreIntegrity,
    paths,
    zoneAlive,
    logs,
    lastScenario,
    lastResult,
    checklist,
    run,
    toggleCouple,
    setProfile,
    restoreChassisPower,
    reset,
    exportReport,
  } = state;

  const onExport = () => {
    const json = exportReport();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `athanor-integration-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Integration report downloaded");
  };

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Spec C · Marriage</Badge>
            <Badge variant="accent">Air-gap test range</Badge>
            {lastResult !== "idle" && (
              <Badge
                variant={
                  lastResult === "pass" ? "success" : lastResult === "fail" ? "warn" : "info"
                }
              >
                {lastScenario ?? "—"} · {lastResult}
              </Badge>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold text-fg">Integration</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
            Where mind and body marry for testing. The Sheath issues sovereign command across the
            synaptic gap; Stardust executes without a central brain. Instrumented scenarios —
            reality over theory.
          </p>
        </header>

        {/* Couple diagram */}
        <Card className="border-line bg-panel">
          <CardContent className="grid gap-4 p-5 md:grid-cols-3 md:items-center">
            <div className="rounded-xl border border-amber/30 bg-amber-dim/40 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Shield className="h-4 w-4 text-amber" />
                <span className="text-xs font-semibold uppercase tracking-wider text-amber">
                  Mind · Sheath
                </span>
              </div>
              <p className="text-sm font-semibold text-fg">AI core housing</p>
              <p className="mt-1 text-xs text-fg-muted">
                Power: {sheathPower ? "sovereign" : "OFF"} · Integrity:{" "}
                {coreIntegrity ? "clean" : "compromised"}
              </p>
              <Button asChild size="sm" variant="ghost" className="mt-2 px-0">
                <Link to="/sheath">Open Sheath deck</Link>
              </Button>
            </div>

            <div className="text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-fg-subtle">
                Synaptic gap
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-teal">
                {airGapMm.toFixed(1)} mm
              </p>
              <p className="text-xs text-fg-muted">Material gap · {gapState}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {paths.map((p) => (
                  <span
                    key={p.id}
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                      healthColor(p.health),
                    )}
                  >
                    {p.label.split("·")[0]?.trim()}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex justify-center gap-2">
                <Button size="sm" variant="secondary" onClick={toggleCouple}>
                  {coupled ? (
                    <>
                      <Link2 className="h-3.5 w-3.5" /> Coupled
                    </>
                  ) : (
                    <>
                      <Link2Off className="h-3.5 w-3.5" /> Decoupled
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-violet/30 bg-violet/10 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet" />
                <span className="text-xs font-semibold uppercase tracking-wider text-violet">
                  Body · Chassis
                </span>
              </div>
              <p className="text-sm font-semibold text-fg">
                {chassisProfile === "stardust" ? "Stardust pneumatic" : "Third-party frame"}
              </p>
              <p className="mt-1 text-xs text-fg-muted">
                Power: {chassisPower ? "on" : "KILLED"} · Zones:{" "}
                {Object.values(zoneAlive).filter(Boolean).length}/
                {Object.keys(zoneAlive).length}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                <Button
                  size="sm"
                  variant={chassisProfile === "stardust" ? "accent" : "ghost"}
                  onClick={() => setProfile("stardust")}
                >
                  Stardust
                </Button>
                <Button
                  size="sm"
                  variant={chassisProfile === "third-party" ? "accent" : "ghost"}
                  onClick={() => setProfile("third-party")}
                >
                  3rd-party
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Paths + zones */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-line bg-panel">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Triad path board</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {paths.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-line bg-panel-2/50 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-fg">{p.label}</p>
                    <p className="text-xs text-fg-muted">{p.detail}</p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                      healthColor(p.health),
                    )}
                  >
                    {p.health}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-line bg-panel">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Zone aliveness</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(zoneAlive).map(([id, alive]) => (
                <div
                  key={id}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs font-medium",
                    alive
                      ? "border-green/25 bg-green/10 text-green"
                      : "border-red/25 bg-red/10 text-red",
                  )}
                >
                  {id} · {alive ? "alive" : "offline"}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Scenarios */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-fg">Test scenarios</h2>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={restoreChassisPower}>
                <Zap className="h-3.5 w-3.5" />
                Restore chassis
              </Button>
              <Button size="sm" variant="ghost" onClick={reset}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset couple
              </Button>
              <Button size="sm" variant="secondary" onClick={onExport}>
                <Download className="h-3.5 w-3.5" />
                Export report
              </Button>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {INTEGRATION_SCENARIOS.map((sc) => (
              <div
                key={sc.id}
                className={cn(
                  "flex flex-col rounded-xl border bg-panel p-4",
                  lastScenario === sc.id ? "border-teal/50" : "border-line",
                )}
              >
                <div className="mb-2 flex items-center gap-2">
                  <Badge variant="default">{sc.id}</Badge>
                  <span className="text-[10px] uppercase tracking-wider text-fg-subtle">
                    {sc.focus}
                  </span>
                </div>
                <p className="text-sm font-semibold text-fg">{sc.title}</p>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-fg-muted">{sc.summary}</p>
                <p className="mt-2 font-mono text-[10px] text-teal">{sc.passSignal}</p>
                <Button
                  size="sm"
                  className="mt-3"
                  variant="accent"
                  disabled={!coupled}
                  onClick={() => {
                    run(sc.id);
                    toast.message(`${sc.id} executed`);
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Run test
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* Checklist + logs */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-line bg-panel">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Checklist</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {checklist.length === 0 && (
                <p className="text-xs text-fg-subtle">Run a scenario to populate steps.</p>
              )}
              {checklist.map((c, i) => (
                <div
                  key={`${c.step}-${i}`}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs",
                    c.ok
                      ? "border-green/20 bg-green/5 text-fg-2"
                      : "border-line bg-panel-2/40 text-fg-muted",
                  )}
                >
                  {c.ok ? "✓" : "○"} {c.step}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-line bg-panel">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Event log</CardTitle>
            </CardHeader>
            <CardContent className="max-h-72 space-y-1 overflow-y-auto font-mono text-[11px]">
              {logs.map((l, i) => (
                <div
                  key={`${l.t}-${i}`}
                  className={cn(
                    "rounded px-2 py-1",
                    l.level === "pass" && "text-green",
                    l.level === "fail" && "text-red",
                    l.level === "warn" && "text-amber",
                    l.level === "info" && "text-fg-muted",
                  )}
                >
                  <span className="text-fg-subtle">
                    {new Date(l.t).toLocaleTimeString()} ·{" "}
                  </span>
                  {l.message}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <Link
              to="/research"
              search={{
                q: "Sheath material air-gap failure modes: malware on body bus, kinetic slam compressing dielectric matrix (not maglev), catastrophic chassis power loss with Sheath survival.",
                mode: "team",
              }}
            >
              Consult lab on failure modes
            </Link>
          </Button>
        </div>
      </div>
    </AthanorShell>
  );
}
