import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { GripHorizontal, Loader2, Pause, Play, Square, Volume2 } from "lucide-react";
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
  actionLabel?: "Speak" | "Read" | "Read back";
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

const DOCK_POS_KEY = "athanor-speech-dock-pos";
const DOCK_PAD = 8;

type DockPos = { x: number; y: number };

function readDockPos(): DockPos | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DOCK_POS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as DockPos;
    if (typeof p.x === "number" && typeof p.y === "number") return p;
  } catch {
    /* ignore */
  }
  return null;
}

function writeDockPos(pos: DockPos) {
  try {
    localStorage.setItem(DOCK_POS_KEY, JSON.stringify(pos));
  } catch {
    /* ignore */
  }
}

function clampDockPos(x: number, y: number, w: number, h: number): DockPos {
  const maxX = Math.max(DOCK_PAD, window.innerWidth - w - DOCK_PAD);
  const maxY = Math.max(DOCK_PAD, window.innerHeight - h - DOCK_PAD);
  return {
    x: Math.min(maxX, Math.max(DOCK_PAD, x)),
    y: Math.min(maxY, Math.max(DOCK_PAD, y)),
  };
}

function defaultDockPos(w: number, h: number): DockPos {
  return {
    x: Math.max(DOCK_PAD, (window.innerWidth - w) / 2),
    y: Math.max(DOCK_PAD, window.innerHeight - h - 16),
  };
}

export function SpeechDock({ alwaysShow = false }: { alwaysShow?: boolean }) {
  const state = useSpeechState();
  const [supported, setSupported] = useState(true);
  const [pos, setPos] = useState<DockPos | null>(null);
  const [dragging, setDragging] = useState(false);
  const liveId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const visible = alwaysShow || state.status !== "idle";

  useEffect(() => {
    setSupported(speech.isSupported());
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      const onVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", onVoices);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const el = boxRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const saved = readDockPos();
    setPos(saved ? clampDockPos(saved.x, saved.y, w, h) : defaultDockPos(w, h));
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onResize = () => {
      const el = boxRef.current;
      if (!el) return;
      setPos((p) => {
        const next = clampDockPos(
          p?.x ?? defaultDockPos(el.offsetWidth, el.offsetHeight).x,
          p?.y ?? defaultDockPos(el.offsetWidth, el.offsetHeight).y,
          el.offsetWidth,
          el.offsetHeight,
        );
        writeDockPos(next);
        return next;
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [visible]);

  const onHandlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const current = pos ?? { x: rect.left, y: rect.top };
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const onHandlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const el = boxRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !el) return;
    const next = clampDockPos(
      drag.origX + (e.clientX - drag.startX),
      drag.origY + (e.clientY - drag.startY),
      el.offsetWidth,
      el.offsetHeight,
    );
    setPos(next);
  };

  const endDrag = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const el = boxRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const next = el
      ? clampDockPos(
          drag.origX + (e.clientX - drag.startX),
          drag.origY + (e.clientY - drag.startY),
          el.offsetWidth,
          el.offsetHeight,
        )
      : null;
    dragRef.current = null;
    setDragging(false);
    if (next) {
      setPos(next);
      writeDockPos(next);
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  const resetPos = () => {
    const el = boxRef.current;
    if (!el) return;
    const next = defaultDockPos(el.offsetWidth, el.offsetHeight);
    setPos(next);
    writeDockPos(next);
  };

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
      : state.engine === "christman-sound"
        ? "Christman-Sound"
        : state.engine === "browser"
          ? "Browser voice"
          : null;

  return (
    <div
      ref={boxRef}
      role="region"
      aria-label="Voice controls"
      style={
        pos
          ? { left: pos.x, top: pos.y }
          : { left: "50%", bottom: 16, transform: "translateX(-50%)" }
      }
      className={cn(
        "fixed z-50 w-[min(100%-1.5rem,28rem)] rounded-[var(--radius-xl)] border border-border bg-surface/95 p-3 shadow-[var(--shadow-soft)] backdrop-blur-md",
        dragging && "cursor-grabbing select-none",
      )}
    >
      <button
        type="button"
        aria-label="Move speaking box. Double-click to return it to the bottom."
        className="mb-2 flex h-6 w-full cursor-grab items-center justify-center rounded-md text-fg-subtle hover:bg-panel-2 hover:text-fg active:cursor-grabbing"
        onPointerDown={onHandlePointerDown}
        onPointerMove={onHandlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={resetPos}
      >
        <GripHorizontal className="h-4 w-4" aria-hidden />
        <span className="sr-only">Drag to move</span>
      </button>
      <div className="flex items-center gap-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-bg-elevated">
          <Volume2 className="h-4 w-4 text-accent" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg" id={liveId} aria-live="polite">
            {statusLabel}
            {state.voiceName ? ` — ${state.voiceName}` : state.label ? ` — ${state.label}` : ""}
          </p>
          {!supported && (
            <p className="text-xs text-danger">Voice not available in this browser</p>
          )}
          {supported && state.status === "idle" && (
            <p className="text-xs text-fg-subtle">
              Speak · set voices & languages under Voices
            </p>
          )}
          {state.status !== "idle" && (
            <p className="text-xs text-fg-subtle">
              {[engineHint, state.language ? `lang ${state.language}` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {state.status === "speaking" && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Pause speech"
              onClick={() => speech.pause()}
            >
              <Pause className="h-4 w-4" />
            </Button>
          )}
          {state.status === "paused" && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Resume speech"
              onClick={() => speech.resume()}
            >
              <Play className="h-4 w-4" />
            </Button>
          )}
          {state.status !== "idle" && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Stop speech"
              onClick={() => speech.stop()}
            >
              <Square className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-3 px-1">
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
    </div>
  );
}

export function formatSpeechStatus(status: SpeechStatus): string {
  if (status === "loading") return "Loading";
  if (status === "speaking") return "Speaking";
  if (status === "paused") return "Paused";
  return "Idle";
}
