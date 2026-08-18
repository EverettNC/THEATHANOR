import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { LabBreakdown } from "@/components/athanor/lab-breakdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { allPresenters, useSponsoredStartups } from "@/lib/inception/startups";

export const Route = createFileRoute("/floor")({
  ...pageHead("The Floor"),
  component: TheFloorPage,
});

function TheFloorPage() {
  const recorded = useSponsoredStartups((s) => s.startups);
  const roster = allPresenters(recorded);

  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">The Floor</Badge>
            <Badge variant="default">Sponsored startups</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">The Floor</h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            Sponsored startups only. This is the street. It is not Without Regret. It is not
            the private office. No invented companies on this floor.
          </p>
        </header>
        <LabBreakdown here="floor" />
        <ul className="space-y-2">
          {roster.map((s) => (
            <li key={s.id} className="rounded-xl border border-line bg-panel px-4 py-3">
              <p className="text-sm font-semibold text-fg">{s.name}</p>
              <p className="text-xs text-fg-3">{s.oneLiner}</p>
            </li>
          ))}
        </ul>
        {recorded.length === 0 ? (
          <p className="text-sm text-fg-muted">
            No outside shop recorded. A name lands here when Everett writes it.
          </p>
        ) : null}
        <Button asChild size="sm" variant="secondary">
          <Link to="/">Back to Central Lab</Link>
        </Button>
      </div>
    </AthanorShell>
  );
}
