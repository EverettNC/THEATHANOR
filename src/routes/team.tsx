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
          <Badge variant="default">Intelligence Division only</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Research specialists
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Intelligence owns two things:{" "}
            <strong className="text-fg">completed mind systems</strong> (CHRISTMAN_MIND, AlphaVox,
            AlphaWolf, Inferno, shared cognition — already built in the family stack) and this{" "}
            <strong className="text-fg">research consult roster</strong>. These eight are research
            personas only — not Robotics staff. Physical chassis work lives under{" "}
            <a href="/robotics" className="text-teal underline-offset-2 hover:underline">
              Robotics
            </a>
            .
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
