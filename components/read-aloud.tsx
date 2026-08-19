import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { GripHorizontal, Loader2, Minus, Pause, Play, Square, Volume2 } from "lucide-react";
import type { ExpertId, LabVoiceId } from "@/lib/research/experts";
import { speech, type SpeechStatus } from "@/lib/speech";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function useSpeechState() {
  const [state, setState] = useState(speech.getState());
  useEffect(() => speech.subscribe(setState), []);
  return state;
}

type ReadButtonProps = {
  text: string;
  label?: string;
  expertId?: ExpertId | string;
  voiceId?: LabVoiceId | string;
  language?: string;
  size?: "sm" | "default" | "lg";
  variant?: "secondary" | "outline" | "ghost" | "accent" | "default";
  className?: string;
  prominent?: boolean;
  actionLabel?: "Speak" | "Read";
};

export function ReadButton({
  text,
  label = "Speaking",
  expertId,
  voiceId,
  language,
  size = "sm",
  variant = "secondary",
  className,
  prominent = false,
  actionLabel = "Speak",
}: ReadButtonProps) {
  const state = useSpeechState();
  const active = state.status !== "idle" && state.label === label;
  const loading = active && state.status === "loading";
  const speaking = active && state.status === "speaking";
  const paused = active && state.status === "paused";
  const [pending, setPending] = useState(false);

  const onClick = async () => {
    if (!speech.isSupported()) {
      toast.error("Voice is not supported in this browser. Try Chrome, Edge, or Safari.");
      return;
    }
    if (!text.trim()) {
      toast.error("Nothing to speak yet.");
      return;
    }
    if (speaking) {
      speech.pause();
      return;
    }
    if (paused) {
      speech.resume();
      return;
    }
    if (loading || pending) return;

    setPending(true);
    try {
      const ok = await speech.speak(text, { label, expertId, voiceId, language });
      if (!ok) {
        toast.error(
          "Could not start voice. Check Voices settings (neural may need API access), or switch engine to Browser.",
        );
      }
    } finally {
      setPending(false);
    }
  };

  const busy = loading || pending;

  return (
    <Button
      type="button"
      variant={active ? "accent" : variant}
      size={prominent ? "default" : size}
      className={cn(prominent && "min-h-11 px-4", className)}
      onClick={() => void onClick()}
      disabled={busy && !active}
      aria-label={
        busy
          ? `Loading voice: ${label}`
          : speaking
            ? `Pause: ${label}`
            : paused
              ? `Resume: ${label}`
              : `${actionLabel}: ${label}`
      }
      aria-pressed={active}
      aria-busy={busy}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : speaking ? (
        <Pause className="h-4 w-4" aria-hidden />
      ) : paused ? (
        <Play className="h-4 w-4" aria-hidden />
      ) : (
        <Volume2 className="h-4 w-4" aria-hidden />
      )}
      {busy ? "Loading" : speaking ? "Pause" : paused ? "Resume" : actionLabel}
    </Button>
  );
}

const DOCK_KEY = "wr-speech-dock-v1";

type DockPos = { x: number; y: number; collapsed: boolean };

function loadDock(): DockPos {
  try {
    const raw = localStorage.getItem(DOCK_KEY);
    if (!raw) return { x: -1, y: -1, collapsed: true };
    const p = JSON.parse(raw) as DockPos;
    return {
      x: Number(p.x) || -1,
      y: Number(p.y) || -1,
      collapsed: p.collapsed !== false,
    };
  } catch {
    return { x: -1, y: -1, collapsed: true };
  }
}

function saveDock(p: DockPos) {
  try {
    localStorage.setItem(DOCK_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function SpeechDock({ alwaysShow = false }: { alwaysShow?: boolean }) {
  const state = useSpeechState();
  const [supported, setSupported] = useState(true);
  const [pos, setPos] = useState<DockPos>({ x: -1, y: -1, collapsed: true });
  const drag = useRef<{ dx: number; dy: number; w: number; h: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const liveId = useId();

  useEffect(() => {
    setPos(loadDock());
    setSupported(speech.isSupported());
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      const onVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", onVoices);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
    }
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const x = clamp(e.clientX - d.dx, 8, window.innerWidth - d.w - 8);
      const y = clamp(e.clientY - d.dy, 8, window.innerHeight - d.h - 8);
      setPos((p) => ({ ...p, x, y }));
    };
    const onUp = () => {
      if (!drag.current) return;
      drag.current = null;
      setPos((p) => {
        saveDock(p);
        return p;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const visible = alwaysShow || state.status !== "idle" || !pos.collapsed;
  if (!visible) return null;

  const statusLabel =
    state.status === "loading"
      ? "Preparing voice"
      : state.status === "speaking"
        ? "Speaking"
        : state.status === "paused"
          ? "Paused"
          : "Voice ready";

  const engineHint =
    state.engine === "xai"
      ? "Neural voice"
      : state.engine === "browser"
        ? "Browser voice"
        : null;

  const parked = pos.x < 0 || pos.y < 0;
  const style: CSSProperties = parked
    ? { right: 16, bottom: 16, left: "auto", top: "auto" }
    : { left: pos.x, top: pos.y, right: "auto", bottom: "auto" };

  function startDrag(e: ReactPointerEvent) {
    if ((e.target as HTMLElement).closest("button, input, a")) return;
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
    if (parked) setPos((p) => ({ ...p, x: r.left, y: r.top }));
    e.preventDefault();
  }

  function setCollapsed(collapsed: boolean) {
    setPos((p) => {
      const next = { ...p, collapsed };
      saveDock(next);
      return next;
    });
  }

  return (
    <div
      ref={box}
      role="region"
      aria-label="Voice controls. Drag to move."
      onPointerDown={startDrag}
      style={style}
      className={cn(
        "fixed z-50 touch-none select-none rounded-[var(--radius-xl)] border border-border bg-surface/95 shadow-[var(--shadow-soft)] backdrop-blur-md",
        pos.collapsed ? "p-1.5" : "w-[min(100%-1.5rem,20rem)] p-3",
      )}
    >
      {pos.collapsed ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-[var(--radius-sm)] px-2 text-sm text-fg"
            onClick={() => setCollapsed(false)}
            aria-label="Open voice controls"
          >
            <GripHorizontal className="h-4 w-4 text-fg-subtle" aria-hidden />
            <Volume2 className="h-4 w-4 text-accent" aria-hidden />
            <span className="pr-1">{state.status === "idle" ? "Voice" : statusLabel}</span>
          </button>
          {state.status === "speaking" && (
            <Button type="button" variant="secondary" size="icon-sm" aria-label="Pause speech" onClick={() => speech.pause()}>
              <Pause className="h-4 w-4" />
            </Button>
          )}
          {state.status === "paused" && (
            <Button type="button" variant="secondary" size="icon-sm" aria-label="Resume speech" onClick={() => speech.resume()}>
              <Play className="h-4 w-4" />
            </Button>
          )}
          {state.status !== "idle" && (
            <Button type="button" variant="secondary" size="icon-sm" aria-label="Stop speech" onClick={() => speech.stop()}>
              <Square className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="mb-2 flex cursor-grab items-center gap-2 active:cursor-grabbing">
            <GripHorizontal className="h-4 w-4 text-fg-subtle" aria-hidden />
            <p className="min-w-0 flex-1 truncate text-sm font-medium" id={liveId} aria-live="polite">
              {statusLabel}
              {state.voiceName ? ` — ${state.voiceName}` : state.label ? ` — ${state.label}` : ""}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Minimize voice controls"
              onClick={() => setCollapsed(true)}
            >
              <Minus className="h-4 w-4" />
            </Button>
          </div>
          {!supported && <p className="text-xs text-danger">Voice not available in this browser</p>}
          {supported && state.status === "idle" && (
            <p className="text-xs text-fg-subtle">Drag this box anywhere. Voices under Voices.</p>
          )}
          {state.status !== "idle" && (
            <p className="text-xs text-fg-subtle">
              {[engineHint, state.language ? `lang ${state.language}` : null].filter(Boolean).join(" · ")}
            </p>
          )}
          <div className="mt-2 flex items-center gap-1">
            {state.status === "speaking" && (
              <Button type="button" variant="secondary" size="icon-sm" aria-label="Pause speech" onClick={() => speech.pause()}>
                <Pause className="h-4 w-4" />
              </Button>
            )}
            {state.status === "paused" && (
              <Button type="button" variant="secondary" size="icon-sm" aria-label="Resume speech" onClick={() => speech.resume()}>
                <Play className="h-4 w-4" />
              </Button>
            )}
            {state.status !== "idle" && (
              <Button type="button" variant="secondary" size="icon-sm" aria-label="Stop speech" onClick={() => speech.stop()}>
                <Square className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <label htmlFor="speech-rate" className="shrink-0 text-xs text-fg-muted">
              Speed
            </label>
            <input
              id="speech-rate"
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={state.rate}
              onChange={(e) => speech.setRate(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[var(--color-accent)]"
              aria-valuemin={0.6}
              aria-valuemax={1.8}
              aria-valuenow={state.rate}
              aria-label="Speech speed"
            />
            <span className="w-10 shrink-0 text-right text-xs tabular-nums text-fg-muted">
              {state.rate.toFixed(1)}x
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export function formatSpeechStatus(status: SpeechStatus): string {
  if (status === "loading") return "Loading";
  if (status === "speaking") return "Speaking";
  if (status === "paused") return "Paused";
  return "Idle";
}
