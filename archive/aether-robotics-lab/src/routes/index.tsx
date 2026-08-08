import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  FlaskConical,
  Layers,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ExpertCard } from "@/components/expert-card";
import { EXPERTS } from "@/lib/research/experts";
import { RESEARCH_STARTERS } from "@/lib/research/knowledge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const leads = EXPERTS.slice(0, 4);

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-border bg-bg-elevated p-6 md:p-10">
          <div className="lab-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative max-w-2xl space-y-4">
            <Badge variant="accent">Robotics lab · 8 specialists</Badge>
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-fg md:text-4xl">
              Ultimate research team for AI robotics & plastics
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-fg-muted md:text-lg">
              From polymer grades and soft grippers to control under compliance and sim-to-real
              autonomy — consult the full lab or a single expert. Built for your robotics lab
              bench, not a generic chatbot.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg">
                <Link to="/research">
                  Open research console
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link to="/team">Meet the team</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Capability strip */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Layers,
              title: "Plastics & polymers",
              body: "POM, PA66-GF, TPU, PEEK, housings, wear, creep, DFM",
            },
            {
              icon: Cpu,
              title: "Full robotics stack",
              body: "Mechanics, controls, perception, embedded, manufacturing",
            },
            {
              icon: Sparkles,
              title: "AI systems",
              body: "Policies, multi-agent research, sim-to-real with material gaps",
            },
            {
              icon: FlaskConical,
              title: "Lab workflow",
              body: "Team briefs, experiments, notebook, grounded library",
            },
          ].map(({ icon: Icon, title, body }) => (
            <Card key={title} className="bg-surface/80">
              <CardContent className="flex gap-3 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-bg-elevated">
                  <Icon className="h-4 w-4 text-accent" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">{body}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* Starters */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Start a research thread</h2>
              <p className="text-sm text-fg-muted">Curated questions the lab is built to answer</p>
            </div>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/research">
                All research
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {RESEARCH_STARTERS.map((s) => (
              <Link
                key={s.title}
                to="/research"
                search={{ q: s.prompt, mode: "team" }}
                className="group rounded-[var(--radius-lg)] border border-border bg-surface p-4 transition-[border-color,background-color] hover:border-border-strong hover:bg-surface-hover"
              >
                <div className="mb-2 flex items-center gap-2 text-fg-subtle">
                  <MessageSquareText className="h-3.5 w-3.5" />
                  <span className="text-[11px] font-medium uppercase tracking-wider">Prompt</span>
                </div>
                <p className="text-sm font-semibold text-fg group-hover:text-accent">{s.title}</p>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-fg-muted">{s.prompt}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Team preview */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Core specialists</h2>
              <p className="text-sm text-fg-muted">Eight experts cover robotics top to bottom</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/team">
                Full roster
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {leads.map((e) => (
              <ExpertCard key={e.id} expert={e} compact />
            ))}
          </div>
        </section>

        {/* Library CTA */}
        <Card className="border-accent/20 bg-accent-dim/30">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpen className="h-4 w-4 text-accent" />
                Knowledge library
              </CardTitle>
              <CardDescription>
                Grounded cards on POM gears, soft skins, compliance control, EMI in plastic
                shells, and more — used to brief every research run.
              </CardDescription>
            </div>
            <Button asChild variant="accent">
              <Link to="/library">Browse library</Link>
            </Button>
          </CardHeader>
        </Card>
      </div>
    </AppShell>
  );
}
