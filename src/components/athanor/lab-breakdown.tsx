import { Link } from "@tanstack/react-router";
import { LAB_DOORS, type LabDoorId } from "@/lib/athanor/labs";
import { cn } from "@/lib/utils";

export function LabBreakdown({ here }: { here?: LabDoorId }) {
  return (
    <section aria-label="Lab breakdown" className="space-y-2">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
        One conductor · three doors
      </p>
      <ol className="grid gap-2 md:grid-cols-3">
        {LAB_DOORS.map((lab, i) => {
          const active = lab.id === here;
          return (
            <li key={lab.id}>
              <Link
                to={lab.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block h-full rounded-xl border px-3 py-3 transition-colors",
                  active
                    ? "border-amber/40 bg-amber-dim/40"
                    : "border-line bg-panel hover:border-line-2 hover:bg-panel-2",
                )}
              >
                <p className="font-mono text-[10px] text-fg-subtle">
                  {i + 1} · {lab.role}
                </p>
                <p className="font-display text-base font-semibold text-fg">{lab.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-3">{lab.body}</p>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
