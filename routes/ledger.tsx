import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/shell";
import { LEDGER, MOTTO } from "@/lib/lab/ledger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ledger")({ component: LedgerPage });

const STATE: Record<(typeof LEDGER)[number]["state"], { label: string; variant: "success" | "accent" | "warn" | "default" }> = {
  locked: { label: "Locked", variant: "success" },
  filed: { label: "Filed", variant: "accent" },
  open: { label: "Open", variant: "warn" },
  empty: { label: "Empty on purpose", variant: "default" },
};

function LedgerPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Every step</Badge>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            Ledger
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">{MOTTO}</p>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">
            Silicon writes this. If it is not in this file, it is not in the ledger.
            Trademarks are yours. Numbers we have not measured are empty.
          </p>
          <Button asChild className="min-h-11">
            <Link to="/tests">Open QEJC gates</Link>
          </Button>
        </header>

        <ol className="space-y-3">
          {LEDGER.map((s, i) => {
            const st = STATE[s.state];
            return (
              <li
                key={s.id}
                className={cn(
                  "rounded-[var(--radius-md)] border px-4 py-3",
                  s.state === "open"
                    ? "border-warn/40 bg-bg-elevated"
                    : "border-border bg-bg-elevated",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-fg-subtle">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Badge variant={st.variant}>{st.label}</Badge>
                  <span className="text-[11px] text-fg-subtle">{s.when}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">{s.step}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">{s.lock}</p>
                <p className="mt-1 font-mono text-[11px] text-fg-subtle">{s.who}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </AppShell>
  );
}
