import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  INTEL_SPECIALTIES,
  blueprintsInSpecialty,
} from "@/lib/intel/specialties";
import { COMPOUND_BLUEPRINTS } from "@/lib/fleet/compound-roster";
import { COMPOUND_GITHUB } from "@/lib/fleet/roster";

export const Route = createFileRoute("/intelligence")({
  ...pageHead("Intelligence"),
  component: IntelligenceHubPage,
});

function IntelligenceHubPage() {
  return (
    <AthanorShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">Intelligence Division</Badge>
            <Badge variant="default">From the live stack · :3000</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
            Intelligence Division
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            Breakdown of all of them — the same racks as THE CHRISTMAN AI PROJECT
            stack. Then they split into specialty rooms. Then the fleet. Then the
            training ground. Library clips to whatever they research.
          </p>
          <p className="font-mono text-xs text-fg-subtle">
            {COMPOUND_BLUEPRINTS.length} recorded blueprints ·{" "}
            <a
              href={COMPOUND_GITHUB}
              target="_blank"
              rel="noreferrer"
              className="text-teal underline-offset-2 hover:underline"
            >
              THE-CHRISTMAN-AI-COMPOUND
            </a>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="accent">
              <Link to="/fleet">Intelligence Fleet</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/train">Training ground</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/library">Library clips</Link>
            </Button>
          </div>
        </header>

        <div className="space-y-3">
          {INTEL_SPECIALTIES.map((spec) => {
            const members = blueprintsInSpecialty(spec.id);
            return (
              <Link
                key={spec.id}
                to="/intelligence/$specialty"
                params={{ specialty: spec.id }}
                className="block rounded-2xl border border-line bg-panel px-5 py-4 transition-colors hover:border-teal/40 hover:bg-panel-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-fg">
                    {spec.label}
                  </h2>
                  <span className="font-mono text-xs text-fg-subtle">
                    {members.length} recorded
                  </span>
                </div>
                <p className="mt-1 text-sm text-fg-muted">{spec.short}</p>
                {members.length > 0 ? (
                  <p className="mt-2 line-clamp-2 text-xs text-fg-3">
                    {members.map((m) => m.name).join(" · ")}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-fg-subtle">
                    No blueprint in this rack yet. Stays empty until Everett records
                    one.
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </AthanorShell>
  );
}
