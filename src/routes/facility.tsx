import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AthanorShell } from "@/components/athanor/shell";
import { FacilityView } from "@/components/facility/facility-view";
import { Badge } from "@/components/ui/badge";
import { buildCampus } from "@/lib/facility/campus";
import {
  FACILITY_DISCLAIMER,
  FACILITY_DISCLOSURE,
  UNCLAIMED_MESSAGE,
} from "@/lib/facility/contract";
import { WIRED } from "@/lib/facility/wiring";
import { pageHead } from "@/lib/athanor/page-title";
import { FLEET_CAPACITY, NAMED_BEINGS, WING_LABEL } from "@/lib/fleet/roster";

export const Route = createFileRoute("/facility")({
  ...pageHead("Test Facility"),
  component: FacilityPage,
});

function FacilityPage() {
  const campus = useMemo(() => buildCampus(NAMED_BEINGS, FLEET_CAPACITY), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cell = campus.cells.find((c) => c.beingId === selectedId) ?? null;
  const wired = campus.cells.filter((c) => c.state === "wired").length;
  const entry = cell ? WIRED[cell.beingId] : undefined;

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">Harness</Badge>
            <Badge variant="warn">{FACILITY_DISCLOSURE}</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">Test Facility</h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            One building per wing, one cell per recorded being, placed from the fleet yard. A
            test client for the whole family. Not a showroom. Simulated bodies.
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-[60dvh] min-h-[420px] overflow-hidden rounded-2xl border border-line bg-night">
            <FacilityView selectedId={selectedId} onSelect={setSelectedId} />
          </div>

          <aside className="space-y-4">
            <dl className="grid grid-cols-2 gap-2 text-xs text-fg-3">
              <Stat label="Cells" value={campus.cells.length} />
              <Stat label="Wired" value={wired} />
              <Stat label="Not placed" value={campus.notPlaced.length} />
              <Stat label="Reserved berths" value={campus.reservedBerths} />
            </dl>

            <section className="rounded-xl border border-line bg-panel p-4">
              {cell ? (
                <>
                  <p className="text-sm font-semibold text-fg">{cell.name}</p>
                  <p className="mt-1 text-xs text-fg-3">
                    Berth {cell.berth} · {WING_LABEL[cell.wing]} ·{" "}
                    {cell.state === "wired" ? "Wired" : "Unwired"}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-fg-3">{cell.role}</p>
                  {entry ? (
                    <p className="mt-2 text-xs leading-relaxed text-amber">
                      {entry.label}. {entry.note}{" "}
                      {entry.route ? (
                        <Link to={entry.route} className="underline">
                          Open
                        </Link>
                      ) : entry.repo ? (
                        <a href={entry.repo} className="underline" target="_blank" rel="noreferrer">
                          Repo
                        </a>
                      ) : null}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed text-muted">{UNCLAIMED_MESSAGE}</p>
                  )}
                  <Link
                    to="/fleet"
                    search={{ b: cell.beingId }}
                    className="mt-3 inline-block text-xs text-teal underline"
                  >
                    Fleet yard entry
                  </Link>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-fg-3">
                  Select a cell. Drag to orbit, scroll to zoom.
                </p>
              )}
            </section>

            {campus.notPlaced.length > 0 ? (
              <section>
                <h2 className="text-xs font-semibold tracking-wide text-fg-3 uppercase">
                  Not placed
                </h2>
                <ul className="mt-2 space-y-1 text-xs text-fg-3">
                  {campus.notPlaced.map((n) => (
                    <li key={n.beingId}>
                      <span className="text-fg">{n.name}</span> — {n.reason}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <p className="text-[11px] leading-relaxed text-muted">{FACILITY_DISCLAIMER}</p>
          </aside>
        </div>
      </div>
    </AthanorShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-panel px-3 py-2">
      <dt>{label}</dt>
      <dd className="text-sm text-fg tabular-nums">{value}</dd>
    </div>
  );
}
