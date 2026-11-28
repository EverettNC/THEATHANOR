import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Bot,
  Building2,
  Cable,
  Clapperboard,
  Cpu,
  FileText,
  Flame,
  FlaskConical,
  GitBranch,
  GraduationCap,
  HeartHandshake,
  TestTubes,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  Mic,
  NotebookPen,
  Scale,
  Shield,
  Sparkles,
  Swords,
  Users,
  ListChecks,
  X,
  type LucideIcon, HeartPulse } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SpeechDock } from "@/components/research/read-aloud";
import { CrewDuty } from "@/components/athanor/crew-duty";
import { COMPOUND_LAW, HONESTY_LAW } from "@/lib/athanor/law";

/** One conductor. Three doors. Order is law. */
const PRIMARY = [
  { to: "/", label: "Central Lab", icon: LayoutDashboard, exact: true },
  { to: "/without-regret", label: "Without Regret", icon: Flame, exact: true },
  { to: "/floor", label: "The Floor", icon: HeartHandshake, exact: true },
] as const;

/** Robotics first. Intelligence Fleet sits at the bottom of the Intelligence rack. */
const ROBOTICS = [
  { to: "/results", label: "Test results", icon: ListChecks },
  { to: "/robotics", label: "Robotics overview", icon: Bot },
  { to: "/sheath", label: "The Sheath", icon: Shield },
  { to: "/stardust", label: "Stardust", icon: Sparkles },
  { to: "/lab", label: "Product Lab", icon: FlaskConical },
  { to: "/team", label: "Test crew", icon: Users },
  { to: "/trail", label: "Test trail", icon: GitBranch },
] as const;

/** Intelligence — all of them, then specialties, then fleet, then training. */
const INTEL = [
  { to: "/intelligence", label: "All racks", icon: LayoutGrid },
  { to: "/research", label: "Research", icon: BookOpen },
  { to: "/fleet", label: "Intelligence Fleet", icon: Users },
  { to: "/train", label: "Training ground", icon: GraduationCap },
  { to: "/library", label: "Library", icon: BookOpen },
  { to: "/papers", label: "Papers", icon: FileText },
  { to: "/notebook", label: "Notebook", icon: NotebookPen },
] as const;

/** Saddle — its own rack. The arena, the mandates, and the paper stay together. */
const HARNESS = [
  { to: "/arena", label: "The Arena", icon: Swords },
  { to: "/facility", label: "Test Facility", icon: Building2 },
  { to: "/pulse", label: "The Pulse", icon: HeartPulse },
  { to: "/saddle", label: "Mandates", icon: Scale },
] as const;

/** Hands-free parks with the Foundry — always there, for Everett. */
const FOUNDRY_RACK = [
  { to: "/voices", label: "Hands-free", icon: Mic },
  { to: "/foundry", label: "Foundry", icon: Clapperboard },
  { to: "/conductor", label: "Conductor", icon: Cable },
] as const;

/** Own wing. Not the sheath. Not Foundry. */
const BIO = [{ to: "/bio", label: "Biological Testing", icon: TestTubes }] as const;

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

  const primary = PRIMARY;
  const showRobotics = true;
  const showIntel = true;
  const foundry = FOUNDRY_RACK;

  const nav = (
    <>
      <a href="/" className="mb-4 block px-2" onClick={() => setOpen(false)}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber/30 bg-amber-dim/60 shadow-[0_0_20px_rgba(232,168,56,0.2)]">
            <Flame className="h-4 w-4 text-amber" aria-hidden />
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
      </a>

      <p className="mb-2 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Workspaces & Doors
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="This door">
        {primary.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to, "exact" in item && item.exact)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      {showRobotics ? (
        <>
      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Robotics
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Robotics">
        {ROBOTICS.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>
        </>
      ) : null}

      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Biological Testing
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Biological Testing">
        {BIO.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      {showIntel ? (
        <>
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
        </>
      ) : null}

      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Saddle
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Saddle">
        {HARNESS.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      <p className="mb-2 mt-5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-fg-subtle">
        Conductor
      </p>
      <nav className="flex flex-col gap-0.5" aria-label="Conductor">
        {foundry.map((item) => (
          <NavLink
            key={item.to}
            {...item}
            active={isActive(item.to)}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>

      <div className="mt-6 space-y-2 border-t border-line pt-4">
        <p className="px-2 text-xs font-medium leading-relaxed text-amber">{HONESTY_LAW}</p>
        <p className="px-2 text-[11px] leading-relaxed text-fg-subtle">{COMPOUND_LAW}</p>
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
          className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto overscroll-contain border-r border-line bg-void/80 p-4 backdrop-blur-xl md:flex"
          aria-label="Athanor navigation"
        >
          {nav}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-line bg-void/70 px-4 py-3 backdrop-blur-xl md:hidden">
            <a href="/" className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber" aria-hidden />
              <span className="font-display text-sm font-bold text-fg">THE ATHANOR</span>
            </a>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-panel"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="athanor-mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
            </button>
          </header>

          {open ? (
            <div
              id="athanor-mobile-nav"
              className="max-h-[70dvh] overflow-y-auto overscroll-contain border-b border-line bg-void p-4 md:hidden"
            >
              {nav}
            </div>
          ) : null}

          <p
            className="border-b border-amber/25 bg-amber-dim/30 px-4 py-2 font-display text-xs font-semibold tracking-wide text-amber md:px-8"
            role="note"
          >
            {HONESTY_LAW}
          </p>
          <CrewDuty />

          <main id="main-content" className="flex-1 px-4 py-6 pb-36 md:px-8 md:py-8 md:pb-40">
            {children}
          </main>
        </div>
      </div>

      <SpeechDock alwaysShow />
    </div>
  );
}
