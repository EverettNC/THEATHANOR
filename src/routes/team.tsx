import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { ExpertCard } from "@/components/research/expert-card";
import { EXPERTS } from "@/lib/research/experts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/team")({
  ...pageHead("Inspectors"),
  component: TeamPage,
});

function TeamPage() {
  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="warn">Central Lab · inspectors</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Central Lab inspectors
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Mara, Kai, Elena, Amir, Sophia, Leo, Rina, Felix. They inspect Central Lab
            products only. Without Regret is a different lab — Vesper, Warden, Canon, Forge
            (and Quill on the record). Those names do not work this desk.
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
