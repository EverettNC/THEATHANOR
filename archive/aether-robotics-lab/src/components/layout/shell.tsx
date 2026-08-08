import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  FlaskConical,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { useState } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { UserButton } from "@/lib/auth/gates";
import { SpeechDock } from "@/components/read-aloud";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Lab", icon: LayoutDashboard },
  { to: "/research", label: "Research", icon: MessageSquareText },
  { to: "/team", label: "Team", icon: Users },
  { to: "/library", label: "Library", icon: BookOpen },
  { to: "/notebook", label: "Notebook", icon: FlaskConical },
  { to: "/voices", label: "Voices", icon: Volume2 },
] as const;

function AuthSlot() {
  const { user, isPending } = useCurrentUserState();
  if (isPending) {
    return (
      <div
        className="h-8 w-8 animate-pulse rounded-full bg-surface-hover"
        aria-hidden
      />
    );
  }
  if (user) return <UserButton />;
  return (
    <Button asChild variant="secondary" size="sm">
      <Link to="/login">Sign in</Link>
    </Button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-[calc(100dvh-var(--grok-banner-h,0px))] bg-bg text-fg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-[calc(var(--grok-banner-h,0px)+0.75rem)] focus:z-[100] focus:rounded-[var(--radius-sm)] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-fg"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex min-h-[calc(100dvh-var(--grok-banner-h,0px))] max-w-[1440px]">
        <aside
          className="sticky top-[var(--grok-banner-h,0px)] hidden h-[calc(100dvh-var(--grok-banner-h,0px))] w-56 shrink-0 flex-col border-r border-border bg-bg-elevated p-4 md:flex"
          aria-label="Primary"
        >
          <Link to="/" className="mb-6 block px-2">
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
              Aether Lab
            </div>
            <div className="mt-0.5 text-sm font-semibold tracking-tight text-fg">
              Robotics Research
            </div>
          </Link>
          <nav className="flex flex-1 flex-col gap-1" aria-label="Lab sections">
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-surface text-fg border border-border"
                      : "text-fg-muted hover:bg-surface/70 hover:text-fg",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto space-y-3 border-t border-border pt-4">
            <p className="px-2 text-xs leading-relaxed text-fg-subtle">
              AI · Robotics · Plastics
            </p>
            <p className="px-2 text-xs leading-relaxed text-fg-subtle">
              Assign voices & languages under Voices.
            </p>
            <div className="flex items-center justify-between px-1">
              <AuthSlot />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-[var(--grok-banner-h,0px)] z-30 flex h-14 items-center justify-between border-b border-border bg-bg/90 px-4 backdrop-blur-md md:px-6">
            <div className="flex items-center gap-3 md:hidden">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
              </Button>
              <div>
                <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
                  Aether Lab
                </div>
                <div className="text-sm font-semibold leading-none">Robotics Research</div>
              </div>
            </div>
            <div className="hidden text-sm text-fg-muted md:block">
              Expert team for full-stack robotics — materials to autonomy
            </div>
            <div className="md:hidden">
              <AuthSlot />
            </div>
            <div className="hidden md:block" />
          </header>

          {open && (
            <div className="border-b border-border bg-bg-elevated px-3 py-2 md:hidden">
              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {NAV.map(({ to, label, icon: Icon }) => {
                  const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
                  return (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-sm font-medium",
                        active ? "bg-surface text-fg" : "text-fg-muted",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 px-4 py-5 pb-28 outline-none md:px-8 md:py-7 md:pb-28"
          >
            {children}
          </main>
        </div>
      </div>
      <SpeechDock alwaysShow />
    </div>
  );
}
