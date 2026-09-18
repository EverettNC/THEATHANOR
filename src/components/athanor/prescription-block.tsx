import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { LabEvaluation } from "@/lib/lab/types";
import { Button } from "@/components/ui/button";

export function PrescriptionBlock({
  result,
  compact = false,
}: {
  result: LabEvaluation;
  compact?: boolean;
}) {
  const panel = result.panelPrescription ?? [];
  const roles = result.specialistScores.filter((s) => s.workingPath);
  if (panel.length === 0 && roles.length === 0) return null;

  return (
    <div
      className={
        compact
          ? "rounded-lg border border-amber/25 bg-amber/5 px-3 py-2"
          : "rounded-xl border border-amber/25 bg-amber/5 p-4"
      }
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber">
          Three options · under 95%
        </p>
        {!compact ? (
          <Button asChild size="sm" variant="accent">
            <Link
              to="/research"
              search={{
                mode: "full",
                q: `Under 95%. Return three options to test for each weak role. Brand-new duty has no vendor. Library offerings stay separate. Do not invent MPNs.`,
              }}
            >
              Load Intelligence
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : null}
      </div>
      {panel.length > 0 ? (
        <ul className="space-y-1.5 text-sm text-fg-2">
          {(compact ? panel.slice(0, 4) : panel).map((p) => (
            <li key={p} className="leading-snug">
              · {p}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-muted">Every role cleared 95%.</p>
      )}
      {!compact && roles.length > 0 ? (
        <div className="mt-3 space-y-3">
          {roles.map((s) => (
            <div key={s.expertId} className="rounded-lg border border-line bg-panel/80 px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                {s.shortTitle} · {s.score}%
              </p>
              {s.workingPath ? (
                <p className="mt-1 text-sm leading-snug text-fg-2">{s.workingPath}</p>
              ) : null}
              {s.alternate ? (
                <p className="mt-1 text-xs leading-snug text-fg-muted">{s.alternate}</p>
              ) : null}
              {s.third ? (
                <p className="mt-1 text-xs leading-snug text-fg-muted">{s.third}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
