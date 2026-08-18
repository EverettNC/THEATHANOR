import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  blueprintsInSpecialty,
  clipSpecialties,
  getSpecialty,
} from "@/lib/intel/specialties";
import { KNOWLEDGE } from "@/lib/research/knowledge";

export const Route = createFileRoute("/intelligence/$specialty")({
  ...pageHead("Specialty rack"),
  component: SpecialtyRoomPage,
});

function SpecialtyRoomPage() {
  const { specialty } = Route.useParams();
  const spec = getSpecialty(specialty);
  const members = spec ? blueprintsInSpecialty(spec.id) : [];
  const clips = KNOWLEDGE.filter((k) =>
    clipSpecialties(`${k.title} ${k.summary} ${k.detail} ${k.tags.join(" ")}`).some(
      (s) => s.id === specialty,
    ),
  );

  if (!spec) {
    return (
      <AthanorShell>
        <p className="text-fg-muted">No such specialty rack.</p>
        <Link to="/intelligence" className="text-teal underline-offset-2 hover:underline">
          Back to Intelligence
        </Link>
      </AthanorShell>
    );
  }

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Intelligence Division</Badge>
          <h1 className="font-display text-3xl font-bold text-fg">{spec.label}</h1>
          <p className="max-w-3xl text-sm text-fg-muted">{spec.short}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to="/intelligence">All racks</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/train">Train this rack</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/library">Library clip</Link>
            </Button>
          </div>
        </header>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-fg">
            Recorded in this specialty
          </h2>
          {members.length === 0 ? (
            <p className="text-sm text-fg-muted">
              Empty on purpose. No invented residents.
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {members.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-line bg-panel px-4 py-3"
                >
                  <p className="text-sm font-semibold text-fg">{m.name}</p>
                  <p className="text-xs text-fg-subtle">{m.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                    {m.mandate || m.focus}
                  </p>
                  <Link
                    to="/fleet"
                    search={{ b: m.id }}
                    className="mt-2 inline-block text-xs text-teal underline-offset-2 hover:underline"
                  >
                    Open on the fleet
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-fg">
            Library clip — what they research
          </h2>
          {clips.length === 0 ? (
            <p className="text-sm text-fg-muted">
              No library card clips to this rack yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {clips.map((c) => (
                <li key={c.id} className="rounded-xl border border-line bg-panel-2/60 px-4 py-3">
                  <p className="text-sm font-semibold text-fg">{c.title}</p>
                  <p className="text-xs leading-relaxed text-fg-muted">{c.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AthanorShell>
  );
}
