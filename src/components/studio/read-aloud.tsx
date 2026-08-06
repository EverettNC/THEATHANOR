import { useEffect, useState } from "react";
import {
  collectPageText,
  getTtsRate,
  setTtsRate,
  speak,
  stop,
  subscribeTts,
  togglePause,
  listVoices,
  getSelectedVoice,
  setSelectedVoiceURI,
  speakSample,
  type TtsStatus,
  bayIntro,
} from "@/lib/studio/tts";
import { useStudio } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { Gauge, Pause, Play, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";

/**
 * Always-on Read bar for Everett — large targets, voice picker,
 * slow-friendly rate, reads current bay when staring makes text hard.
 */
export function ReadAloudDock() {
  const bay = useStudio((s) => s.bay);
  const [status, setStatus] = useState<TtsStatus>("idle");
  const [rate, setRate] = useState(getTtsRate());
  const [line, setLine] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState<string | null>(null);

  useEffect(() => {
    return subscribeTts((s) => {
      setStatus(s.status);
      setRate(s.rate);
      setLine(s.text);
      setVoiceURI(s.voiceURI);
      setVoiceName(s.voiceName);
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const refresh = () => {
      const list = listVoices();
      setVoices(list);
      const sel = getSelectedVoice();
      if (sel) {
        setVoiceURI(sel.voiceURI);
        setVoiceName(sel.name);
      }
    };
    refresh();
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
    // Chromium often loads voices async
    const t = window.setTimeout(refresh, 400);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refresh);
      window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable ||
          t.tagName === "SELECT")
      ) {
        return;
      }
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        readNow();
      }
      if (e.key === " " && status !== "idle") {
        e.preventDefault();
        togglePause();
      }
      if (e.key === "Escape" && status !== "idle") {
        e.preventDefault();
        stop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, bay]);

  const readNow = (mode: "page" | "intro" = "page") => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      toast.error("Speech not available in this browser");
      return;
    }
    let text = "";
    if (mode === "intro") {
      text = bayIntro(bay);
    } else {
      const page = collectPageText();
      text = page ? `${bayIntro(bay)}. ${page}` : bayIntro(bay);
    }
    if (text.length > 4500) text = text.slice(0, 4500) + ". End of section.";
    const ok = speak(text);
    if (!ok) toast.message("Nothing to read on this screen");
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex justify-center p-3 sm:p-4"
      data-read-skip
    >
      <div
        className={cn(
          "pointer-events-auto w-full max-w-2xl rounded-2xl border border-teal/35 bg-void/95 shadow-[0_-8px_48px_rgba(0,0,0,0.55),0_0_40px_rgba(31,200,184,0.12)] backdrop-blur-xl",
          "ring-1 ring-teal/20",
        )}
        role="region"
        aria-label="Read aloud controls"
      >
        {status !== "idle" && line ? (
          <div className="border-b border-line/80 px-4 py-2.5">
            <p className="line-clamp-2 text-sm leading-relaxed text-fg-2">
              <span className="mr-2 font-mono text-[10px] font-bold uppercase tracking-wider text-teal">
                Reading
              </span>
              {line}
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-b border-line/60 px-3 py-2.5 sm:px-4">
          <label
            htmlFor="tts-voice"
            className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted"
          >
            Voice
          </label>
          <select
            id="tts-voice"
            value={voiceURI ?? ""}
            onChange={(e) => {
              const uri = e.target.value || null;
              setSelectedVoiceURI(uri);
              toast.message(uri ? "Voice saved" : "Default voice");
            }}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-panel-2 px-3 text-sm text-fg outline-none focus:border-teal/50"
          >
            {!voices.length ? (
              <option value="">Loading voices…</option>
            ) : (
              voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                  {v.lang ? ` · ${v.lang}` : ""}
                  {v.default ? " · default" : ""}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!speakSample()) toast.message("Pick a voice first");
            }}
            className="min-h-11 shrink-0 rounded-xl border border-line bg-panel-2 px-3 text-xs font-semibold text-fg-2 transition hover:border-teal/40 hover:text-fg"
          >
            Try voice
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-3 sm:gap-3 sm:p-3.5">
          <button
            type="button"
            onClick={() => readNow("page")}
            className={cn(
              "flex min-h-14 min-w-[8.5rem] flex-1 items-center justify-center gap-2.5 rounded-xl px-5 text-base font-bold tracking-wide transition sm:flex-none sm:min-w-[10rem]",
              status === "speaking"
                ? "bg-amber text-void shadow-[0_0_28px_rgba(232,168,56,0.35)]"
                : "bg-teal text-void shadow-[0_0_28px_rgba(31,200,184,0.35)] hover:brightness-110",
            )}
            aria-label="Read this page aloud"
          >
            <Volume2 className="size-6 shrink-0" strokeWidth={2.5} />
            {status === "speaking" ? "Reading…" : status === "paused" ? "Paused" : "READ"}
          </button>

          {status !== "idle" ? (
            <>
              <button
                type="button"
                onClick={() => togglePause()}
                className="flex size-14 items-center justify-center rounded-xl border border-line bg-panel-2 text-fg transition hover:border-teal/40"
                aria-label={status === "paused" ? "Resume" : "Pause"}
              >
                {status === "paused" ? (
                  <Play className="size-6" />
                ) : (
                  <Pause className="size-6" />
                )}
              </button>
              <button
                type="button"
                onClick={() => stop()}
                className="flex size-14 items-center justify-center rounded-xl border border-line bg-panel-2 text-fg transition hover:border-red/40"
                aria-label="Stop reading"
              >
                <Square className="size-5 fill-current" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => readNow("intro")}
              className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-line bg-panel-2 px-4 text-sm font-semibold text-fg-2 transition hover:border-teal/35 hover:text-fg"
              aria-label="Read short bay intro"
            >
              <VolumeX className="size-4 opacity-60" />
              Short intro
            </button>
          )}

          <div className="ml-auto flex min-w-[140px] flex-1 items-center gap-2 sm:flex-none sm:min-w-[180px]">
            <Gauge className="size-4 shrink-0 text-fg-3" />
            <label className="sr-only" htmlFor="tts-rate">
              Reading speed
            </label>
            <input
              id="tts-rate"
              type="range"
              min={0.55}
              max={1.25}
              step={0.05}
              value={rate}
              onChange={(e) => setTtsRate(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[var(--color-teal)]"
              aria-valuetext={`Speed ${rate.toFixed(2)}`}
            />
            <span className="w-10 shrink-0 font-mono text-[11px] text-fg-3">
              {rate.toFixed(2)}×
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line/70 px-3 py-2 text-[10px] text-muted sm:px-4">
          <span className="font-mono tracking-wide">
            R = read · Space = pause · Esc = stop
            {voiceName ? ` · ${voiceName}` : ""}
          </span>
          <span className="font-semibold text-teal">Everett mode · always on</span>
        </div>
      </div>
    </div>
  );
}
