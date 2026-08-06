import { createFileRoute } from "@tanstack/react-router";
import { AthanorShell } from "@/components/athanor/shell";
import { ExpertCard } from "@/components/research/expert-card";
import { EXPERTS } from "@/lib/research/experts";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/team")({ component: TeamPage });

function TeamPage() {
  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="default">Research roster</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Expert team</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Eight specialists spanning materials (plastics & polymers), soft robotics, mechanical
            design, controls, perception, electronics, manufacturing, and AI systems. Consult one
            expert or run a full team brief from Research.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {EXPERTS.map((expert) => (
            <ExpertCard key={expert.id} expert={expert} />
          ))}
        </div>
      </div>
    </AthanorShell>
  );
}
