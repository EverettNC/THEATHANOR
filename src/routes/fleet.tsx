import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { useMemo, useState } from "react";
import {
  GraduationCap,
  HeartHandshake,
  Home,
  Search,
  Shield,
} from "lucide-react";
import { z } from "zod";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildYard,
  COMPOUND_GITHUB,
  COMPOUND_PATH,
  FLEET_CAPACITY,
  namedCount,
  reservedCount,
  WING_LABEL,
  type FleetWing,
  type FleetBerth,
} from "@/lib/fleet/roster";
import { useFleetStore } from "@/lib/fleet/store";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  b: z.string().optional(),
});

export const Route = createFileRoute("/fleet")({
  ...pageHead("Intelligence Fleet"),
  validateSearch: searchSchema,
  component: FleetYardPage,
});

const WING_FILTERS: { id: "all" | "named" | "reserved" | "porch" | FleetWing; label: string }[] =
  [
    { id: "all", label: "All 112" },
    { id: "named", label: "Named" },
    { id: "reserved", label: "Reserved" },
    { id: "porch", label: "Porch" },
    { id: "clinical", label: "Clinical" },
    { id: "guardians", label: "Guardians" },
    { id: "kids-teach", label: "Kids / teach" },
    { id: "media", label: "Media" },
    { id: "family", label: "Family" },
  ];

function FleetYardPage() {
  const { b } = Route.useSearch();
  const navigate = useNavigate({ from: "/fleet" });
  const porchIds = useFleetStore((s) => s.porchIds);
  const sessions = useFleetStore((s) => s.sessions);
  const retireToPorch = useFleetStore((s) => s.retireToPorch);
  const restoreFromPorch = useFleetStore((s) => s.restoreFromPorch);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof WING_FILTERS)[number]["id"]>("all");

  const yard = useMemo(() => buildYard(porchIds), [porchIds]);
  const named = namedCount();
  const reserved = reservedCount();
  const porchN = porchIds.length;

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return yard.filter((slot) => {
      if (filter === "named" && slot.status !== "named") return false;
      if (filter === "reserved" && slot.status !== "reserved") return false;
      if (filter === "porch" && slot.status !== "porch") return false;
      if (
        filter !== "all" &&
        filter !== "named" &&
        filter !== "reserved" &&
        filter !== "porch" &&
        slot.being?.wing !== filter
      ) {
        return false;
      }
      if (!needle) return true;
      if (String(slot.berth).padStart(3, "0").includes(needle)) return true;
      if (!slot.being) return false;
      return (
        slot.being.name.toLowerCase().includes(needle) ||
        slot.being.role.toLowerCase().includes(needle) ||
        slot.being.id.includes(needle)
      );
    });
  }, [yard, filter, q]);

  const selected: FleetBerth | undefined = b
    ? yard.find((s) => s.being?.id === b)
    : yard.find((s) => s.berth === 1);

  const selectedSessions = selected?.being
    ? sessions.filter((s) => s.beingId === selected.being!.id)
    : [];

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6 md:p-8">
          <div className="lab-grid pointer-events-none absolute inset-0 opacity-20" />
          <div className="relative space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="accent">Intelligence Division</Badge>
              <Badge variant="default">Intelligence Fleet · 112 berths</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
              Intelligence Fleet
            </h1>
            <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
              Top rack of the compound. Shared inference — a whole clinical
              division trains together. Robotics lives below this.{" "}
              <strong className="font-medium text-fg">{named} named</strong> from{" "}
              <span className="font-mono text-fg-2">THE-CHRISTMAN-AI-COMPOUND</span>
              — the recorded clinical stack.{" "}
              <strong className="font-medium text-fg">{reserved} reserved</strong>{" "}
              berths wait for names you record next. No invented identities. Day-to-day
              care stays on the Stack. This yard is where they train.
            </p>
            <div className="grid max-w-xl grid-cols-3 gap-2 pt-1">
              <Meter label="Capacity" value={FLEET_CAPACITY} />
              <Meter label="Named" value={named} />
              <Meter label="Porch" value={porchN} />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild variant="accent">
                <Link
                  to="/train"
                  search={selected?.being ? { b: selected.being.id } : {}}
                >
                  <GraduationCap className="h-4 w-4" />
                  Open training floor
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/robotics">Robotics (hardware)</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/research">Intelligence (research)</Link>
              </Button>
            </div>
          </div>
        </header>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a name or berth number"
              className="pl-9"
              aria-label="Search the yard"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {WING_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  filter === f.id
                    ? "border-teal/50 bg-teal/15 text-fg"
                    : "border-line bg-panel text-fg-3 hover:border-line-2 hover:text-fg",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <section>
            <p className="mb-2 text-xs text-fg-subtle">
              Showing {visible.length} of {FLEET_CAPACITY}
            </p>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
              {visible.map((slot) => {
                const active = selected?.berth === slot.berth;
                return (
                  <button
                    key={slot.berth}
                    type="button"
                    onClick={() =>
                      navigate({
                        search: slot.being ? { b: slot.being.id } : { b: undefined },
                      })
                    }
                    className={cn(
                      "flex min-h-14 flex-col items-start justify-between rounded-lg border px-2 py-1.5 text-left transition-colors",
                      slot.status === "reserved" &&
                        "border-line bg-panel-2/40 text-fg-subtle",
                      slot.status === "named" &&
                        "border-line bg-panel hover:border-teal/40",
                      slot.status === "porch" &&
                        "border-amber/30 bg-amber-dim/30",
                      active && "ring-1 ring-teal/50",
                    )}
                  >
                    <span className="font-mono text-[10px] text-fg-subtle">
                      {String(slot.berth).padStart(3, "0")}
                    </span>
                    <span className="line-clamp-2 text-[11px] font-medium leading-tight text-fg">
                      {slot.being?.name ?? "Reserved"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="space-y-3 xl:sticky xl:top-6 xl:self-start">
            {selected?.being ? (
              <div className="space-y-3 rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] text-fg-subtle">
                      Berth {String(selected.berth).padStart(3, "0")}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-fg">
                      {selected.being.name}
                    </h2>
                  </div>
                  {selected.status === "porch" ? (
                    <Badge variant="warn">Porch</Badge>
                  ) : (
                    <Badge variant="accent">{WING_LABEL[selected.being.wing]}</Badge>
                  )}
                </div>
                {selected.being.division ? (
                  <p className="text-xs text-fg-subtle">{selected.being.division}</p>
                ) : null}
                {selected.being.division ? (
                  <p className="text-xs text-fg-subtle">{selected.being.division}</p>
                ) : null}
                <p className="text-sm leading-relaxed text-fg-muted">
                  {selected.being.role}
                </p>
                <ul className="space-y-1 text-xs text-fg-3">
                  <li>
                    Client:{" "}
                    <span className="text-fg-muted">
                      {selected.being.clientFacing === "never"
                        ? "never client-side"
                        : selected.being.clientFacing === "capped"
                          ? "capped · tested hard"
                          : "family home"}
                    </span>
                  </li>
                  {selected.being.protectedResident ? (
                    <li className="flex items-center gap-1.5 text-amber">
                      <Shield className="h-3 w-3" />
                      Protected resident — never park, never delete
                    </li>
                  ) : null}
                  {selected.being.notPublic ? (
                    <li>Not public. Everett restores only.</li>
                  ) : null}
                  <li>{selectedSessions.length} session(s) on this yard</li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button asChild size="sm" variant="accent">
                    <Link to="/train" search={{ b: selected.being.id }}>
                      <GraduationCap className="h-3.5 w-3.5" />
                      Train
                    </Link>
                  </Button>
                  {selected.status === "porch" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => restoreFromPorch(selected.being!.id)}
                    >
                      Restore from porch
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => retireToPorch(selected.being!.id)}
                    >
                      <Home className="h-3.5 w-3.5" />
                      Front porch
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-panel-2/40 p-4">
                <HeartHandshake className="mb-2 h-4 w-4 text-teal" />
                <p className="text-sm font-semibold text-fg">Reserved berth</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                  Empty on purpose. A name goes here only when Everett records it.
                  Do not fill this stall with a guessed being.
                </p>
              </div>
            )}
            <p className="px-1 text-[11px] leading-relaxed text-fg-subtle">
              Source: {COMPOUND_PATH}. Robotics scores parts. Fleet trains
              beings. Intelligence writes research. Stack :3000 is still home.{" "}
              <a
                href={COMPOUND_GITHUB}
                target="_blank"
                rel="noreferrer"
                className="text-teal underline-offset-2 hover:underline"
              >
                Compound on GitHub
              </a>
            </p>
          </aside>
        </div>
      </div>
    </AthanorShell>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-panel-2/70 px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wider text-fg-subtle">
        {label}
      </p>
      <p className="font-display text-xl font-semibold text-fg">{value}</p>
    </div>
  );
}
