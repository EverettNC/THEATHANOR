import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Cable,
  ClipboardCheck,
  Factory,
  FileText,
  FlaskConical,
  Hammer,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Package,
  Play,
  Radio,
  ScanLine,
  Shield,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { useState } from "react";
import { SpeechDock } from "@/components/read-aloud";
import { ProbeRunner } from "@/components/probe-runner";
import { PollenField } from "@/components/pollen-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Without Regret",
    items: [
      { to: "/", label: "QEJC", icon: LayoutDashboard, end: true as const },
      { to: "/tests", label: "Results", icon: ClipboardCheck },
      { to: "/build", label: "Build", icon: Hammer },
      { to: "/brief", label: "Brief", icon: FileText },
      { to: "/blueprint", label: "Blueprint", icon: ScanLine },
      { to: "/shop", label: "Shop", icon: Factory },
      { to: "/play", label: "Joint", icon: Play },
      { to: "/ledger", label: "Ledger", icon: ClipboardCheck },
      { to: "/anchor", label: "Anchor", icon: Shield },
      { to: "/conductor", label: "Conductor", icon: Radio },
      { to: "/groks", label: "Private office", icon: Users },
    ],
  },
  {
    label: "Work",
    items: [
      { to: "/sheath", label: "Sheath", icon: Cable },
      { to: "/drawing", label: "Drawing 001", icon: ScanLine },
      { to: "/products", label: "Products", icon: Package },
      { to: "/handoff", label: "MFG Handoff", icon: Factory },
    ],
  },
  {
    label: "Crew",
    items: [
      { to: "/research", label: "Assign brief", icon: MessageSquareText },
      { to: "/team", label: "Roster", icon: Users },
      { to: "/library", label: "Library", icon: BookOpen },
      { to: "/notebook", label: "Notebook", icon: FlaskConical },
    ],
  },
  {
    label: "Settings",
    items: [{ to: "/voices", label: "Voices", icon: Volume2 }],
  },
] as const;

function isActive(pathname: string, to: string, end?: boolean) {
  if (end || to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  return (
    <div className="lab-grain min-h-[calc(100dvh-var(--grok-banner-h,0px))] overflow-x-hidden bg-bg text-fg">
      <PollenField />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-[calc(var(--grok-banner-h,0px)+0.75rem)] focus:z-[100] focus:rounded-[var(--radius-sm)] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-fg"
      >
        Skip to main content
      </a>

      <div className="relative z-[1] mx-auto flex min-h-[calc(100dvh-var(--grok-banner-h,0px))] w-full max-w-[1520px]">
        <aside
          className="sticky top-[var(--grok-banner-h,0px)] hidden h-[calc(100dvh-var(--grok-banner-h,0px))] w-[15.5rem] shrink-0 flex-col border-r border-border bg-bg-elevated/90 px-3 py-5 backdrop-blur-sm md:flex"
          aria-label="Primary"
        >
          <Link
            to="/"
            className="mb-6 block rounded-[var(--radius-md)] px-2 py-1.5 transition-colors hover:bg-surface/60"
          >
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-accent/25 bg-accent-dim"
                aria-hidden
              >
                <LayoutDashboard className="h-4 w-4 text-accent" />
              </span>
              <div>
                <div className="font-display text-[15px] font-semibold leading-none tracking-tight text-fg">
                  Without Regret
                </div>
                <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
                  Private
                </div>
              </div>
            </div>
          </Link>

          <nav className="flex flex-1 flex-col gap-5 overflow-y-auto pr-0.5" aria-label="Without Regret">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                  {group.label}
                </div>
                <div className="flex flex-col gap-0.5">
                  {group.items.map(({ to, label, icon: Icon, ...rest }) => {
                    const end = "end" in rest ? rest.end : false;
                    const active = isActive(pathname, to, end);
                    return (
                      <Link
                        key={to}
                        to={to}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-10 items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150",
                          active
                            ? "nav-active"
                            : "text-fg-muted hover:bg-surface/70 hover:text-fg",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0 opacity-85" aria-hidden />
                        {label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-auto space-y-2 border-t border-border px-2 pt-4">
            <p className="text-[11px] leading-relaxed text-fg-subtle">
              This desk tests QEJC. The pair is the product.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-[var(--grok-banner-h,0px)] z-30 flex h-14 items-center justify-between border-b border-border bg-bg/85 px-3 backdrop-blur-md md:px-7">
            <div className="flex min-w-0 items-center gap-2.5 md:hidden">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
              </Button>
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold leading-none">Without Regret</div>
                <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
                  Private
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-3 md:flex">
              <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[11px] text-fg-muted">
                WITHOUT REGRET
              </span>
              <span className="text-sm text-fg-muted">QEJC until it repeats</span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-dim px-2.5 py-1 text-[11px] font-medium text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
                Private
              </span>
            </div>
          </header>

          {open && (
            <div className="max-h-[70dvh] overflow-y-auto border-b border-border bg-bg-elevated px-3 py-3 md:hidden">
              <nav className="flex flex-col gap-4" aria-label="Mobile">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                      {group.label}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {group.items.map(({ to, label, icon: Icon, ...rest }) => {
                        const end = "end" in rest ? rest.end : false;
                        const active = isActive(pathname, to, end);
                        return (
                          <Link
                            key={to}
                            to={to}
                            onClick={() => setOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex h-11 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-sm font-medium",
                              active ? "nav-active" : "text-fg-muted",
                            )}
                          >
                            <Icon className="h-4 w-4" aria-hidden />
                            {label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>
          )}

          <main
            id="main-content"
            tabIndex={-1}
            className="min-w-0 flex-1 overflow-x-hidden px-4 py-5 pb-16 outline-none md:px-8 md:py-8 md:pb-16"
          >
            {children}
          </main>
        </div>
      </div>
      <ProbeRunner />
      <SpeechDock alwaysShow />
    </div>
  );
}
