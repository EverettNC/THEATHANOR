import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { ExpertCard } from "@/components/research/expert-card";
import { EXPERTS } from "@/lib/research/experts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/team")({
  ...pageHead("Specialists"),
  component: TeamPage,
});

function TeamPage() {
  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="warn">Central Lab · test crew</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Who runs the test
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            These eight score every Central Lab / Product Lab run. Hit{" "}
            <strong className="text-fg">Run test</strong> and they write the percent, the
            findings, and the notes. They stay here. Without Regret has its own office team.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm" variant="accent">
              <Link to="/lab">Open Product Lab</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/research">Research briefs</Link>
            </Button>
          </div>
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
