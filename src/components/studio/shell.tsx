import { useEffect } from "react";
import { useStudio } from "@/lib/studio/store";
import type { StudioBay } from "@/lib/studio/types";
import { cn } from "@/lib/utils";
import {
  Clapperboard,
  Command,
  FolderOpen,
  Image as ImageIcon,
  Mic2,
  Radio,
  Workflow,
  Film,
  LayoutGrid,
  Shield,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge, StatusDot } from "./ui-bits";
import { ReadAloudDock } from "./read-aloud";
import { toast } from "sonner";

const NAV: { id: StudioBay; label: string; icon: ReactNode; short: string; key: string }[] = [
  { id: "sheath", label: "The Sheath", icon: <Shield className="size-4" />, short: "SHEATH", key: "1" },
  { id: "command", label: "Studio Command", icon: <Command className="size-4" />, short: "CMD", key: "2" },
  { id: "voice", label: "Voice Center", icon: <Mic2 className="size-4" />, short: "VCC", key: "3" },
  { id: "sound", label: "Sound", icon: <Radio className="size-4" />, short: "SND", key: "4" },
  { id: "image", label: "Image Engine", icon: <ImageIcon className="size-4" />, short: "CIE", key: "5" },
  { id: "video", label: "Video Engine", icon: <Clapperboard className="size-4" />, short: "CVE", key: "6" },
  { id: "storyboard", label: "Storyboard", icon: <LayoutGrid className="size-4" />, short: "BOARD", key: "7" },
  { id: "editor", label: "Cut Editor", icon: <Film className="size-4" />, short: "EDIT", key: "8" },
  { id: "pipeline", label: "Pipeline", icon: <Workflow className="size-4" />, short: "PIPE", key: "9" },
  { id: "library", label: "Library", icon: <FolderOpen className="size-4" />, short: "LIB", key: "0" },
];

export function StudioShell({ children }: { children: ReactNode }) {
  const bay = useStudio((s) => s.bay);
  const setBay = useStudio((s) => s.setBay);
  const engines = useStudio((s) => s.engines);
  const project = useStudio((s) => s.project);
  const assets = useStudio((s) => s.assets);
  const meshOnline = useStudio((s) => s.meshOnline);
  const refreshHealth = useStudio((s) => s.refreshHealth);
  const exportPackage = useStudio((s) => s.exportPackage);
  const lastHealthAt = useStudio((s) => s.lastHealthAt);
  const sheathMode = bay === "sheath";

  useEffect(() => {
    void refreshHealth();
    const id = window.setInterval(() => void refreshHealth(), 20000);
    return () => window.clearInterval(id);
  }, [refreshHealth]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "e") {
        e.preventDefault();
        if (!sheathMode) {
          const json = exportPackage();
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `christman-pack-${Date.now()}.json`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success("Export package downloaded");
        }
        return;
      }
      if (e.key === "r" || e.key === "R") return;

      const hit = NAV.find((n) => n.key === e.key);
      if (hit) {
        e.preventDefault();
        setBay(hit.id);
      }
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        setBay("pipeline");
      }
      if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        void refreshHealth().then(() => toast.message("Mesh health refreshed"));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exportPackage, refreshHealth, setBay, sheathMode]);

  return (
    <div className="relative flex min-h-dvh flex-col lg:flex-row">
      <aside
        className="relative z-10 flex w-full shrink-0 flex-col border-b border-line/90 bg-void/70 backdrop-blur-xl lg:w-[260px] lg:border-b-0 lg:border-r"
        data-read-skip
      >
        <div className="relative overflow-hidden border-b border-line/90 px-4 py-5">
          <div className="pointer-events-none absolute -right-8 -top-10 size-32 rounded-full bg-teal/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-0 size-24 rounded-full bg-amber/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl border border-teal/30 bg-teal-dim/50 shadow-[0_0_24px_rgba(31,200,184,0.2)]">
                <span className="font-display text-sm font-bold text-teal">
                  {sheathMode ? "S" : "C"}
                </span>
              </div>
              <div>
                <div className="font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-teal">
                  {sheathMode ? "MODEL A1" : "LUMA COGNIFY"}
                </div>
                <div className="font-display text-lg font-bold leading-tight text-fg">
                  {sheathMode ? "The Sheath" : "Production Studio"}
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] leading-snug text-fg-3">
              {sheathMode
                ? "Isolated product deck · no project mix-in"
                : "Everett deck · READ always on"}
            </p>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible lg:p-3">
          {NAV.map((item) => {
            const active = bay === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setBay(item.id)}
                className={cn(
                  "group flex min-h-12 shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition duration-200",
                  active
                    ? "bg-panel-2/90 text-fg nav-active-glow"
                    : "text-fg-3 hover:bg-panel/80 hover:text-fg-2",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg border transition",
                    active
                      ? "border-teal/30 bg-teal-dim/40 text-teal"
                      : "border-transparent bg-transparent text-fg-3 group-hover:border-line group-hover:bg-panel-2",
                  )}
                >
                  {item.icon}
                </span>
                <span className="hidden flex-1 sm:inline">{item.label}</span>
                <span className="hidden font-mono text-[10px] text-muted lg:inline">
                  {item.key}
                </span>
                <span className="font-mono text-[10px] tracking-wider text-muted sm:hidden">
                  {item.short}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden space-y-2.5 border-t border-line/90 p-3 lg:block">
          <div className="flex items-center justify-between px-0.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-fg-3">
              {sheathMode ? "Product" : "Engine Mesh"}
            </div>
            {!sheathMode ? (
              <Badge tone={meshOnline > 0 ? "green" : "amber"}>
                {meshOnline > 0 ? `${meshOnline} live` : "preview"}
              </Badge>
            ) : (
              <Badge tone="teal">A1</Badge>
            )}
          </div>
          {sheathMode ? (
            <div className="space-y-1.5 rounded-xl border border-teal/25 bg-teal-dim/20 px-2.5 py-2 text-[11px]">
              <div className="font-semibold text-teal">Progressive Compounding</div>
              <div className="font-mono text-[9px] text-fg-3">
                P1 Barrier · P2 Highways · P3 Power · P4 Stardust
              </div>
              <div className="font-mono text-[9px] text-fg-3">
                13–15 in · 0.65 in · 4.5 in flare
              </div>
            </div>
          ) : (
            engines.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between rounded-xl border border-line/80 bg-panel/70 px-2.5 py-2 text-[11px] backdrop-blur-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-fg-2">{e.short}</div>
                  <div className="truncate font-mono text-[9px] text-muted">
                    {e.port ? `:${e.port}` : "sdk"}
                  </div>
                </div>
                <span className="ml-2 flex items-center gap-1.5 text-fg-3">
                  <StatusDot status={e.status} />
                </span>
              </div>
            ))
          )}
          <div className="rounded-xl border border-line/80 bg-gradient-to-br from-panel-2/90 to-panel/60 px-3 py-2.5 text-[11px]">
            <div className="truncate font-semibold text-fg">
              {sheathMode ? "Model A1 · baseline" : (project?.name ?? "No project")}
            </div>
            <div className="mt-0.5 flex items-center justify-between font-mono text-fg-3">
              <span>
                {sheathMode
                  ? "isolated deck"
                  : `${assets.length} assets`}
              </span>
              <span>
                {sheathMode
                  ? "canvas live"
                  : lastHealthAt
                    ? "mesh ok"
                    : "…"}
              </span>
            </div>
          </div>
          <p className="px-0.5 font-mono text-[9px] leading-relaxed text-muted">
            Keys 1–9 · 0 LIB · R read · Space pause
          </p>
        </div>
      </aside>

      <main className="relative min-w-0 flex-1 overflow-x-hidden" data-studio-read-root>
        <div className="mx-auto max-w-[1400px] px-3 py-4 sm:px-5 sm:py-6 lg:px-8">
          {children}
        </div>
      </main>

      <ReadAloudDock />
    </div>
  );
}
