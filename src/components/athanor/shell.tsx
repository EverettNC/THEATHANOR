import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Bot,
  Cable,
  Clapperboard,
  Cpu,
  Flame,
  FlaskConical,
  GitBranch,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Shield,
  Sparkles,
  Users,
  Volume2,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SpeechDock } from "@/components/research/read-aloud";

/** Top-level compound doors */
const PRIMARY = [
  { to: "/", label: "Compound", icon: LayoutDashboard, exact: true },
  { to: "/robotics", label: "Robotics", icon: Bot, exact: false },
  { to: "/research", label: "Intelligence", icon: MessageSquareText, exact: false },
] as const;

/** Robotics Division — physical infrastructure */
const ROBOTICS = [
  { to: "/lab", label: "Product Lab", icon: FlaskConical },
  { to: "/trail", label: "Test trail", icon: GitBranch },
  { to: "/sheath", label: "The Sheath", icon: Shield },
  { to: "/stardust", label: "Stardust", icon: Sparkles },
  { to: "/integration", label: "Integration", icon: Workflow },
] as const;

/** Intelligence Division — research only (not Robotics staff) */
const INTEL = [
  { to: "/team", label: "Specialists", icon: Users },
  { to: "/library", label: "Library", icon: BookOpen },
  { to: "/notebook", label: "Notebook", icon: FlaskConical },
  { to: "/voices", label: "Voices", icon: Volume2 },
] as const;

const SECONDARY = [
  { to: "/conductor", label: "Conductor", icon: Cable },
  { to: "/foundry", label: "Foundry", icon: Clapperboard },
] as const;

function NavLink({
  to,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors",
        active
          ? "border border-line-2 bg-panel-2 text-fg"
          : "text-fg-3 hover:bg-panel/80 hover:text-fg",
      )}
    >
      <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
      {label}
    </Link>
  );
}

export function AthanorShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

  const roboticsActive =
    isActive("/robotics") ||
    isActive("/lab") ||
    isActive("/trail") ||
    isActive("/sheath") ||
    isActive("/stardust") ||
    isActive("/integration");

  const nav = (
    <>
      <Link to="/" className="mb-5 block px-2" onClick={() => setOpen(false)}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber/30 bg-amber-dim/60 shadow-[0_0_20px_rgba(232,168,56,0.2)]">
            <Flame className="h-4 w-4 text-amber" />
          </div>
          <div>
            <div className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-amber">
              The Tower Furnace
            </div>
            <div className="font-display text-base font-bold leading-tight text-fg">
              THE ATHANOR
            </div>
          </div>
        </div>
      </Link>

      <p className="mb-3 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Compound
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Compound">
        {PRIMARY.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={
              item.to === "/robotics"
                ? roboticsActive
                : isActive(item.to, "exact" in item && item.exact)
            }
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Robotics Division
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Robotics Division">
        {ROBOTICS.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Intelligence Division
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Intelligence Division">
        {INTEL.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Production
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Foundry">
        {SECONDARY.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      <div className="mt-auto space-y-2 border-t border-line pt-4">
        <p className="px-2 text-[11px] leading-relaxed text-fg-subtle">
          Robotics = physical. Intelligence = research. Do not mix.
        </p>
        <div className="flex items-center gap-2 px-2 text-[11px] text-fg-subtle">
          <Cpu className="h-3.5 w-3.5 text-teal" />
          <span>Reality over theory</span>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-night text-fg-2">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-teal focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-void"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex min-h-dvh max-w-[1520px]">
        <aside
          className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-void/80 p-4 backdrop-blur-xl md:flex"
          aria-label="Athanor navigation"
        >
          {nav}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-line bg-void/70 px-4 py-3 backdrop-blur-xl md:hidden">
            <Link to="/" className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber" />
              <span className="font-display text-sm font-bold text-fg">THE ATHANOR</span>
            </Link>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-panel"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </header>

          {open ? (
            <div className="border-b border-line bg-void p-4 md:hidden">{nav}</div>
          ) : null}

          <main id="main-content" className="flex-1 px-4 py-6 md:px-8 md:py-8">
            {children}
          </main>
        </div>
      </div>

      <SpeechDock />
    </div>
  );
}
