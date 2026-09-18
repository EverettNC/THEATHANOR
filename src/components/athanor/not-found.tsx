import { Link } from "@tanstack/react-router";

/**
 * A door that isn't there says so plainly, and points back to the ones that are.
 */
export function NotFound() {
  return (
    <main className="lab-grid flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-xl border border-border bg-surface/95 p-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
          THE ATHANOR
        </p>
        <h1 className="mt-2 text-xl">No door here</h1>
        <p className="mt-2 text-sm text-fg-muted">
          That address is not a room in this lab. Nothing was moved or hidden — it was never
          here, or it was pulled. The doors below are the real ones.
        </p>
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Doors">
          {[
            { to: "/", label: "Central Lab" },
            { to: "/without-regret", label: "Without Regret" },
            { to: "/floor", label: "The Floor" },
            { to: "/robotics", label: "Robotics" },
            { to: "/intelligence", label: "Intelligence" },
            { to: "/fleet", label: "Fleet" },
            { to: "/train", label: "Training ground" },
            { to: "/library", label: "Library" },
            { to: "/bio", label: "Biological Testing" },
            { to: "/foundry", label: "Foundry" },
          ].map((d) => (
            <Link
              key={d.to}
              to={d.to}
              className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-surface"
            >
              {d.label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
