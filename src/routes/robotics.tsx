import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bot,
  FlaskConical,
  Shield,
  Sparkles,
  Workflow,
  Wind,
  Zap,
  Cpu,
} from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/robotics")({ component: RoboticsDivisionPage });

/** Physical workstreams — not Intelligence research personas */
const WORKSTREAMS = [
  {
    id: "lab",
    title: "Product Lab",
    owns: "Enter parts · specialists score · fit % + verdict",
    to: "/lab" as const,
    icon: FlaskConical,
  },
  {
    id: "sheath",
    title: "Connective Sheath",
    owns: "House of the brain · material stack · air-gap · sovereign core",
    to: "/sheath" as const,
    icon: Shield,
  },
  {
    id: "stardust",
    title: "Stardust Matrix",
    owns: "Energy web · readiness · no central heart · re-route on damage",
    to: "/stardust" as const,
    icon: Sparkles,
  },
  {
    id: "muscle",
    title: "Micro-pneumatics",
    owns: "Muscle at the joints · proximity · trauma-aware compliance",
    to: "/stardust" as const,
    icon: Wind,
  },
  {
    id: "scavenge",
    title: "Kinetic scavenging",
    owns: "PVDF harvest · Stardust routes charge home to Sheath core",
    to: "/sheath" as const,
    icon: Zap,
  },
  {
    id: "integration",
    title: "Integration",
    owns: "Mind + body under test · T1–T7 · cognitive-physical bridge",
    to: "/integration" as const,
    icon: Workflow,
  },
  {
    id: "edge",
    title: "Sensory edge",
    owns: "Silicon Cochlea · Christman_Sound · OpenSmell (at the edge)",
    to: "/integration" as const,
    icon: Cpu,
  },
];

function RoboticsDivisionPage() {
  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Robotics Division</Badge>
            <Badge variant="accent">Physical infrastructure & mechanics</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">
            Robotics Division
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            This is the physical division — not the research lab. House of the brain (Sheath),
            energy web (Stardust), muscle (micro-pneumatics), motion that recharges the core,
            integration under test. Proximity principle. No single head or heart to sever.
          </p>
          <p className="max-w-3xl text-sm text-fg-subtle">
            <strong className="text-fg-muted">Intelligence</strong> is separate: completed mind
            systems (CHRISTMAN_MIND, AlphaVox, AlphaWolf, Inferno, …) plus research specialists.
            Do not treat{" "}
            <Link to="/team" className="text-teal underline-offset-2 hover:underline">
              /team
            </Link>{" "}
            as Robotics staff.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm" variant="accent">
              <Link to="/lab">
                Open Product Lab
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/sheath">The Sheath</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/stardust">Stardust</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/integration">Integration</Link>
            </Button>
            <p className="w-full text-[11px] text-fg-subtle">
              Full canon in repo:{" "}
              <code className="text-teal">docs/architecture/ROBOTICS_DIVISION.md</code>
            </p>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          {(
            [
              {
                to: "/sheath" as const,
                label: "The Sheath",
                sub: "House of the brain",
                body: "Firewall. Command decoupling. Material is the air-gap.",
                icon: Shield,
              },
              {
                to: "/stardust" as const,
                label: "Stardust",
                sub: "Energy web · muscle path",
                body: "Readiness, apportionment, micro-pneumatics at the joints.",
                icon: Sparkles,
              },
              {
                to: "/integration" as const,
                label: "Integration",
                sub: "Marriage under test",
                body: "Cognitive-physical bridge. Scenarios. Prove the gap holds.",
                icon: Workflow,
              },
            ] as const
          ).map(({ to, label, sub, body, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-amber/40 hover:bg-panel-2"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-amber/30 bg-amber-dim/40">
                <Icon className="h-4 w-4 text-amber" />
              </div>
              <p className="font-display text-lg font-semibold text-fg group-hover:text-amber">
                {label}
              </p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                {sub}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted">{body}</p>
            </Link>
          ))}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-amber" />
            <h2 className="font-display text-lg font-semibold text-fg">
              Workstreams — what Robotics owns
            </h2>
          </div>
          <p className="text-sm text-fg-muted">
            Use this so the team knows what they are building. Not the Intelligence specialist
            cards.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {WORKSTREAMS.map((w) => {
              const Icon = w.icon;
              return (
                <Link
                  key={w.id}
                  to={w.to}
                  className="flex gap-3 rounded-xl border border-line bg-panel/80 p-4 transition-colors hover:border-line-2 hover:bg-panel-2"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-void">
                    <Icon className="h-4 w-4 text-teal" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-fg">{w.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">{w.owns}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <Card className="border-line bg-panel/60">
          <CardContent className="space-y-2 p-5 text-sm leading-relaxed text-fg-muted">
            <p className="font-semibold text-fg">Stack (COTS + software)</p>
            <p>
              Isaac Sim · Isaac ROS · Ollama on edge · Festo/Clippard valves · Parker/Nitto
              micro-compressors · platinum-cure silicone · PVDF piezo · LTO-class core. Full
              write-up:{" "}
              <code className="text-teal">docs/architecture/ROBOTICS_DIVISION.md</code>
            </p>
          </CardContent>
        </Card>
      </div>
    </AthanorShell>
  );
}
