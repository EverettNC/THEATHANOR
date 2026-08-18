/** Lab voice: neural TTS when available, browser speech fallback; respects user voice/language settings. */

import type { ExpertId, LabVoiceId } from "@/lib/research/experts";
import { getExpert, LAB_NARRATOR_VOICE } from "@/lib/research/experts";
import {
  getVoiceSettingsSnapshot,
  resolvedVoiceId,
  type ExpertVoiceConfig,
} from "@/lib/research/voice-settings";
import { browserLangFor, voiceMeta } from "@/lib/research/voices";
import { synthesizeSpeech } from "@/lib/research/tts-server";

export type SpeechStatus = "idle" | "loading" | "speaking" | "paused";
export type SpeechEngine = "xai" | "christman-sound" | "browser" | null;

export type SpeechListener = (state: {
  status: SpeechStatus;
  label: string | null;
  rate: number;
  engine: SpeechEngine;
  voiceName: string | null;
  language: string | null;
}) => void;

export type SpeakOptions = {
  label?: string;
  voiceId?: LabVoiceId | string;
  language?: string;
  expertId?: ExpertId | string;
};

const MAX_CHUNK = 1800;
const MAX_NEURAL_CHUNK = 2200;

function stripForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[|]+/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function chunkText(text: string, max = MAX_CHUNK): string[] {
  if (text.length <= max) return text ? [text] : [];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= max) {
      chunks.push(remaining);
      break;
    }
    let cut = remaining.lastIndexOf(". ", max);
    if (cut < max * 0.4) cut = remaining.lastIndexOf(" ", max);
    if (cut < max * 0.4) cut = max;
    chunks.push(remaining.slice(0, cut + 1).trim());
    remaining = remaining.slice(cut + 1).trim();
  }
  return chunks.filter(Boolean);
}

type ResolvedProfile = {
  voiceId: string;
  language: string;
  browserLang: string;
  pitch: number;
  rateBias: number;
  preferGender?: "female" | "male";
  voiceName: string;
  forceBrowser: boolean;
  forceNeural: boolean;
};

function ttsPrefer(): "auto" | "christman" | "neural" {
  const engine = getVoiceSettingsSnapshot().engine;
  if (engine === "christman") return "christman";
  if (engine === "neural") return "neural";
  return "auto";
}

function ttsPrefer(): "auto" | "christman" | "neural" {
  const engine = getVoiceSettingsSnapshot().engine;
  if (engine === "christman") return "christman";
  if (engine === "neural") return "neural";
  return "auto";
}

function resolveVoice(opts?: SpeakOptions): ResolvedProfile {
  const settings = getVoiceSettingsSnapshot();
  let cfg: ExpertVoiceConfig = settings.narrator;
  let pitch = 1;
  let rateBias = 1;
  let preferGender: "female" | "male" | undefined;
  let displayName = "Lab narrator";

  if (opts?.expertId) {
    const e = getExpert(opts.expertId);
    const expertCfg = settings.experts[opts.expertId as ExpertId];
    if (expertCfg) cfg = expertCfg;
    if (e) {
      pitch = e.speechProfile.pitch;
      rateBias = e.speechProfile.rate;
      preferGender = e.speechProfile.preferGender;
      displayName = e.name;
    }
  }

  const voiceId =
    opts?.voiceId?.trim() ||
    resolvedVoiceId(cfg) ||
    LAB_NARRATOR_VOICE;
  const language = opts?.language?.trim() || cfg.language || settings.defaultLanguage || "en";
  const meta = voiceMeta(voiceId);

  return {
    voiceId,
    language,
    browserLang: browserLangFor(language),
    pitch,
    rateBias,
    preferGender,
    voiceName: `${displayName} · ${meta.name}`,
    forceBrowser: settings.engine === "browser",
    forceNeural: settings.engine === "neural" || settings.engine === "christman",
  };
}

/** Keep user-gesture unlock so speech works after async TTS. */
function unlockSpeechGesture() {
  if (typeof window === "undefined") return;
  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      // Chrome needs getVoices kicked; some engines need a noop speak inside the gesture
      void window.speechSynthesis.getVoices();
    }
  } catch {
    /* ignore */
  }
}

class SpeechController {
  private status: SpeechStatus = "idle";
  private label: string | null = null;
  private rate = 1;
  private engine: SpeechEngine = null;
  private voiceName: string | null = null;
  private language: string | null = null;
  private queue: string[] = [];
  private index = 0;
  private listeners = new Set<SpeechListener>();
  private utterance: SpeechSynthesisUtterance | null = null;
  private audio: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private profile = resolveVoice();
  private generation = 0;
  /** Cache: skip neural after first hard failure this session */
  private neuralAvailable: boolean | null = null;

  isSupported(): boolean {
    return (
      typeof window !== "undefined" &&
      ("speechSynthesis" in window || typeof Audio !== "undefined")
    );
  }

  getState() {
    return {
      status: this.status,
      label: this.label,
      rate: this.rate,
      engine: this.engine,
      voiceName: this.voiceName,
      language: this.language,
    };
  }

  subscribe(fn: SpeechListener): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => this.listeners.delete(fn);
  }

  private emit() {
    const state = this.getState();
    for (const fn of this.listeners) fn(state);
  }

  setRate(rate: number) {
    this.rate = Math.min(1.8, Math.max(0.6, rate));
    if (this.audio) this.audio.playbackRate = this.rate;
    this.emit();
    if (this.engine === "browser" && this.status === "speaking" && this.queue.length) {
      const from = this.index;
      const gen = this.generation;
      this.stopInternal(false);
      this.generation = gen;
      this.index = from;
      this.status = "speaking";
      this.engine = "browser";
      this.speakBrowserNext();
      this.emit();
    }
  }

  async speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
    if (!this.isSupported()) return false;
    const cleaned = stripForSpeech(text);
    if (!cleaned) return false;

    // Must run in the same turn as the user click
    unlockSpeechGesture();

    const gen = ++this.generation;
    this.stopInternal(false);
    this.generation = gen;
    this.profile = resolveVoice(opts);
    this.label = opts.label ?? "Speaking";
    this.voiceName = this.profile.voiceName;
    this.language = this.profile.language;
    this.queue = chunkText(cleaned, MAX_CHUNK);
    this.index = 0;

    // Browser-first for reliability (preview iframe + accessibility).
    // Neural only when forced, or when auto and we still believe neural works.
    const tryNeuralNow =
      this.profile.forceNeural ||
      (!this.profile.forceBrowser && this.neuralAvailable !== false);

    if (this.profile.forceBrowser || !tryNeuralNow) {
      return this.startBrowser(gen);
    }

    // Brief loading state while neural prepares — keep under ~2s timeout
    this.status = "loading";
    this.engine = null;
    this.emit();

    const neuralChunks = chunkText(cleaned, MAX_NEURAL_CHUNK);
    const usedNeural = await this.tryNeural(neuralChunks, gen);
    if (gen !== this.generation) return false;

    if (usedNeural) {
      this.neuralAvailable = true;
      return true;
    }

    this.neuralAvailable = false;

    if (this.profile.forceNeural) {
      this.status = "idle";
      this.label = null;
      this.voiceName = null;
      this.language = null;
      this.emit();
      return false;
    }

    // Fallback: browser speech (gesture already unlocked at click)
    return this.startBrowser(gen);
  }

  private startBrowser(gen: number): boolean {
    if (gen !== this.generation) return false;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      this.status = "idle";
      this.emit();
      return false;
    }
    this.queue = this.queue.length
      ? this.queue
      : [];
    if (!this.queue.length) {
      this.status = "idle";
      this.emit();
      return false;
    }
    this.index = 0;
    this.engine = "browser";
    this.status = "speaking";
    this.emit();
    this.speakBrowserNext();
    return true;
  }

  private async tryNeural(chunks: string[], gen: number): Promise<boolean> {
    if (typeof window === "undefined" || typeof Audio === "undefined") return false;
    if (this.neuralAvailable === false) return false;

    try {
      const first = chunks[0];
      if (!first) return false;

      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        ttsPrefer() === "neural" ? 4000 : 25000,
      );

      let result: Awaited<ReturnType<typeof synthesizeSpeech>>;
      try {
        result = await Promise.race([
          synthesizeSpeech({
            data: {
              text: first,
              voiceId: this.profile.voiceId,
              language: this.profile.language,
              speed: Math.min(1.5, Math.max(0.7, this.rate * this.profile.rateBias)),
              prefer: ttsPrefer(),
            },
          }),
          new Promise<never>((_, reject) => {
            controller.signal.addEventListener("abort", () =>
              reject(new Error("tts-timeout")),
            );
          }),
        ]);
      } finally {
        clearTimeout(timeout);
      }

      if (gen !== this.generation) return false;
      if (!result.ok) return false;

      this.queue = chunks;
      this.index = 0;
      this.engine = result.engine === "christman-sound" ? "christman-sound" : "xai";
      await this.playNeuralChunk(result.audioBase64, result.contentType, gen);
      return true;
    } catch {
      return false;
    }
  }

  private async playNeuralChunk(b64: string, contentType: string, gen: number) {
    if (gen !== this.generation) return;
    this.clearAudio();

    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: contentType || "audio/mpeg" });
    const url = URL.createObjectURL(blob);
    this.objectUrl = url;

    const audio = new Audio(url);
    audio.playbackRate = this.rate;
    this.audio = audio;
    this.status = "speaking";
    this.emit();

    audio.onended = () => {
      void this.onNeuralEnded(gen);
    };
    audio.onerror = () => {
      if (gen !== this.generation) return;
      this.clearAudio();
      if (this.profile.forceNeural) {
        this.status = "idle";
        this.emit();
        return;
      }
      this.engine = "browser";
      this.queue = this.queue.slice(this.index);
      this.index = 0;
      this.status = "speaking";
      this.emit();
      this.speakBrowserNext();
    };

    try {
      await audio.play();
    } catch {
      if (gen !== this.generation) return;
      this.clearAudio();
      if (this.profile.forceNeural) {
        this.status = "idle";
        this.emit();
        return;
      }
      this.engine = "browser";
      this.status = "speaking";
      this.emit();
      this.speakBrowserNext();
    }
  }

  private async onNeuralEnded(gen: number) {
    if (gen !== this.generation) return;
    this.index += 1;
    if (this.index >= this.queue.length) {
      this.status = "idle";
      this.label = null;
      this.voiceName = null;
      this.language = null;
      this.engine = null;
      this.clearAudio();
      this.emit();
      return;
    }

    this.status = "loading";
    this.emit();
    try {
      const result = await synthesizeSpeech({
        data: {
          text: this.queue[this.index]!,
          voiceId: this.profile.voiceId,
          language: this.profile.language,
          speed: Math.min(1.5, Math.max(0.7, this.rate * this.profile.rateBias)),
          prefer: ttsPrefer(),
        },
      });
      if (gen !== this.generation) return;
      if (!result.ok) {
        if (this.profile.forceNeural) {
          this.status = "idle";
          this.emit();
          return;
        }
        this.engine = "browser";
        this.queue = this.queue.slice(this.index);
        this.index = 0;
        this.status = "speaking";
        this.emit();
        this.speakBrowserNext();
        return;
      }
      await this.playNeuralChunk(result.audioBase64, result.contentType, gen);
    } catch {
      if (gen !== this.generation) return;
      if (this.profile.forceNeural) {
        this.status = "idle";
        this.emit();
        return;
      }
      this.engine = "browser";
      this.queue = this.queue.slice(this.index);
      this.index = 0;
      this.status = "speaking";
      this.emit();
      this.speakBrowserNext();
    }
  }

  private speakBrowserNext() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      this.status = "idle";
      this.emit();
      return;
    }
    const synth = window.speechSynthesis;
    if (this.index >= this.queue.length) {
      this.status = "idle";
      this.label = null;
      this.voiceName = null;
      this.language = null;
      this.engine = null;
      this.utterance = null;
      this.emit();
      return;
    }

    // Chrome bug: sometimes stuck paused — resume before speak
    try {
      synth.resume();
    } catch {
      /* ignore */
    }

    const utt = new SpeechSynthesisUtterance(this.queue[this.index]!);
    utt.rate = this.rate * this.profile.rateBias;
    utt.pitch = this.profile.pitch;
    utt.volume = 1;
    utt.lang = this.profile.browserLang;

    const voices = synth.getVoices();
    const preferred = pickBrowserVoice(
      voices,
      this.profile.browserLang,
      this.profile.preferGender,
    );
    if (preferred) {
      utt.voice = preferred;
      utt.lang = preferred.lang || this.profile.browserLang;
    }

    utt.onend = () => {
      this.index += 1;
      if (this.status === "speaking") this.speakBrowserNext();
    };
    utt.onerror = (ev) => {
      // interrupted / canceled are normal on stop
      if (ev.error === "interrupted" || ev.error === "canceled") return;
      this.index += 1;
      if (this.status === "speaking") this.speakBrowserNext();
    };

    this.utterance = utt;
    synth.speak(utt);
  }

  pause() {
    if (this.status !== "speaking") return;
    if (this.engine === "xai" && this.audio) {
      this.audio.pause();
      this.status = "paused";
      this.emit();
      return;
    }
    if (this.engine === "browser" && typeof window !== "undefined") {
      window.speechSynthesis.pause();
      this.status = "paused";
      this.emit();
    }
  }

  resume() {
    if (this.status !== "paused") return;
    if (this.engine === "xai" && this.audio) {
      void this.audio.play();
      this.status = "speaking";
      this.emit();
      return;
    }
    if (this.engine === "browser" && typeof window !== "undefined") {
      window.speechSynthesis.resume();
      this.status = "speaking";
      this.emit();
    }
  }

  stop() {
    this.generation += 1;
    this.stopInternal(true);
  }

  private clearAudio() {
    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.pause();
      this.audio.src = "";
      this.audio = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  private stopInternal(emit: boolean) {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.clearAudio();
    this.queue = [];
    this.index = 0;
    this.utterance = null;
    this.status = "idle";
    this.label = null;
    this.voiceName = null;
    this.language = null;
    this.engine = null;
    if (emit) this.emit();
  }
}

function pickBrowserVoice(
  voices: SpeechSynthesisVoice[],
  browserLang: string,
  preferGender?: "female" | "male",
): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;

  const langPrimary = browserLang.split("-")[0]?.toLowerCase() ?? "en";
  const matching = voices.filter((v) => {
    const vl = v.lang.replace("_", "-").toLowerCase();
    return vl === browserLang.toLowerCase() || vl.startsWith(langPrimary);
  });
  const pool = matching.length ? matching : voices;

  const femaleHints =
    /female|samantha|victoria|karen|moira|tessa|fiona|zira|susan|linda|hazel|serena|google us english|samantha/i;
  const maleHints =
    /male|daniel|alex|fred|tom|david|mark|james|google uk english male|microsoft david|microsoft mark/i;

  if (preferGender === "female") {
    return pool.find((v) => femaleHints.test(v.name)) || pool[0];
  }
  if (preferGender === "male") {
    return pool.find((v) => maleHints.test(v.name)) || pool[0];
  }
  return (
    pool.find((v) => /neural|natural|premium|enhanced/i.test(v.name)) || pool[0]
  );
}

export const speech = new SpeechController();

export function researchToSpeechText(result: {
  title: string;
  summary: string;
  sections: { expertName: string; shortTitle: string; content: string }[];
  openQuestions: string[];
  experiments: string[];
}): string {
  const parts = [
    `Research brief: ${result.title}.`,
    `Summary. ${result.summary}`,
    ...result.sections.map((s) => `From ${s.expertName}, ${s.shortTitle}. ${s.content}`),
    result.openQuestions.length ? `Open questions. ${result.openQuestions.join(". ")}` : "",
    result.experiments.length
      ? `Recommended experiments. ${result.experiments.join(". ")}`
      : "",
  ];
  return parts.filter(Boolean).join("\n\n");
}

/** Build a plain markdown brief for download / notebook */
export function researchToMarkdown(result: {
  title: string;
  summary: string;
  sections: { expertName: string; shortTitle: string; content: string }[];
  openQuestions: string[];
  experiments: string[];
}): string {
  return [
    `# ${result.title}`,
    "",
    result.summary,
    "",
    ...result.sections.flatMap((s) => [
      `## ${s.expertName} — ${s.shortTitle}`,
      "",
      s.content,
      "",
    ]),
    "## Open questions",
    ...result.openQuestions.map((q) => `- ${q}`),
    "",
    "## Recommended experiments",
    ...result.experiments.map((e) => `- ${e}`),
    "",
  ].join("\n");
}

/** Trigger a file download in the browser (works in preview when allowed). */
export function downloadTextFile(filename: string, content: string, mime = "text/markdown"): boolean {
  try {
    const safeName = filename.replace(/[^\w.\- ()]+/g, "_").slice(0, 80) || "lab-export.md";
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName.endsWith(".md") ? safeName : `${safeName}.md`;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    // cleanup
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 1000);
    return true;
  } catch {
    return false;
  }
}
