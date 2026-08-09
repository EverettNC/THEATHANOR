import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Flame,
  MessageSquareText,
  Shield,
  FlaskConical,
  BookOpen,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EXPERTS } from "@/lib/research/experts";
import { RESEARCH_STARTERS } from "@/lib/research/knowledge";

const DOORS = [
  {
    to: "/lab" as const,
    label: "Product Lab",
    subtitle: "Real gate · score parts",
    body: "Enter COTS / products. Specialists score fit %. Proceed / caution / hold / reject. This is the working lab.",
    icon: FlaskConical,
    accent: "text-green border-green/30 bg-green/10",
  },
  {
    to: "/robotics" as const,
    label: "Robotics Division",
    subtitle: "Physical · was THESHEATH + body",
    body: "Sheath · Stardust · Integration · micro-pneumatics · kinetic scavenge. Full product deck and media live here.",
    icon: Shield,
    accent: "text-amber border-amber/30 bg-amber-dim/50",
  },
  {
    to: "/research" as const,
    label: "Intelligence Division",
    subtitle: "Mind · was Aether lab",
    body: "Completed mind systems plus 8 specialists. Research briefs on /research; part scoring on /lab.",
    icon: MessageSquareText,
    accent: "text-teal border-teal/30 bg-teal-dim/40",
  },
  {
    to: "/sheath" as const,
    label: "The Sheath",
    subtitle: "House of the brain",
    body: "Physical firewall. Command decoupling. Material is the air-gap. Exclusive product deck + plates.",
    icon: Shield,
    accent: "text-amber border-amber/30 bg-amber-dim/40",
  },
];

export function CompoundHome() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 md:p-10">
        <div className="lab-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-teal/10 blur-3xl" />
        <div className="relative max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warn">THE ATHANOR</Badge>
            <Badge variant="accent">The Tower Furnace</Badge>
          </div>
          <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-fg md:text-4xl">
            Where tech meets the crucible
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-fg-muted md:text-lg">
            <strong className="font-medium text-fg">One compound.</strong> Aether (Intelligence) +
            The Sheath / Stardust (Robotics) live here as THE ATHANOR — not two retired apps.
            Score parts in Product Lab. Protect the mind in the Sheath. Move the body on Stardust.
          </p>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-subtle">
            Intelligence is isolated and protected inside{" "}
            <strong className="font-medium text-fg-muted">The Sheath</strong>. The{" "}
            <strong className="font-medium text-fg-muted">Stardust Chassis</strong> executes without a
            central brain. They marry only across the air-gap — under test, in the real world.
          </p>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-subtle">
            The Sheath is an air-gapped, shock-absorbing, dielectric housing — master command layer
            and physical firewall against destruction, kinetic trauma, and hardware-level malware.
            It sits above the frame as a sovereign umbrella. Not the robot. The housing of the mind.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild size="lg" variant="accent">
              <Link to="/lab">
                Open Product Lab
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link to="/robotics">Robotics Division</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link to="/sheath">The Sheath A1</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link to="/research">Intelligence (research)</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link to="/conductor">Conductor (API)</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {DOORS.map(({ to, label, subtitle, body, icon: Icon, accent }) => (
          <Link
            key={to}
            to={to}
            className="group rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-line-2 hover:bg-panel-2"
          >
            <div
              className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl border ${accent}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <p className="font-display text-lg font-semibold text-fg group-hover:text-teal">
              {label}
            </p>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
              {subtitle}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-fg-muted">{body}</p>
          </Link>
        ))}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: Flame,
            title: "Compound law",
            body: "Mind ⟂ body. Sheath decouples intelligence from chassis. No copper trunks into the core.",
          },
          {
            icon: FlaskConical,
            title: "Reality over theory",
            body: "Integration scenarios instrument the air-gap: command out, tactile return, body-loss survival.",
          },
          {
            icon: BookOpen,
            title: "Grounded lab",
            body: `${EXPERTS.length} specialists · sheath isolation · stardust pneumatics · plastics & controls.`,
          },
        ].map(({ icon: Icon, title, body }) => (
          <Card key={title} className="border-line bg-panel/80">
            <CardContent className="flex gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-2">
                <Icon className="h-4 w-4 text-amber" />
              </div>
              <div>
                <p className="text-sm font-semibold text-fg">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">{body}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">Start a research thread</h2>
            <p className="text-sm text-fg-muted">Curated questions across mind, housing, and body</p>
          </div>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/research">
              All research
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RESEARCH_STARTERS.slice(0, 6).map((s) => (
            <Link
              key={s.title}
              to="/research"
              search={{ q: s.prompt, mode: "team" }}
              className="group rounded-xl border border-line bg-surface/40 p-4 transition-colors hover:border-line-2 hover:bg-panel-2"
            >
              <div className="mb-2 flex items-center gap-2 text-fg-subtle">
                <MessageSquareText className="h-3.5 w-3.5" />
                <span className="text-[11px] font-medium uppercase tracking-wider">Prompt</span>
              </div>
              <p className="text-sm font-semibold text-fg group-hover:text-teal">{s.title}</p>
              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-fg-muted">{s.prompt}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
