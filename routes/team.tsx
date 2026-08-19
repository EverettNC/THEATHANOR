import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/shell";
import { ExpertCard } from "@/components/expert-card";
import { EXPERTS } from "@/lib/research/experts";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/team")({ component: TeamPage });

function TeamPage() {
  return (
    <AppShell>
      <div className="fade-rise space-y-6 md:space-y-8">
        <header className="space-y-3">
          <Badge variant="accent">Crew roster</Badge>
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Who reports to you
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Eight research specialists. Consults. The private Grok team is a different
            office — <span className="text-fg">Private office</span> in the sidebar.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {EXPERTS.map((expert) => (
            <ExpertCard key={expert.id} expert={expert} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
