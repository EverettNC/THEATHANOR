/**
 * Studio text-to-speech — for Everett when reading is hard.
 * Browser SpeechSynthesis, queued, controllable rate/pause/stop/voice.
 */

export type TtsStatus = "idle" | "speaking" | "paused";

type Listener = (s: {
  status: TtsStatus;
  text: string;
  rate: number;
  progress: number;
  voiceURI: string | null;
  voiceName: string | null;
}) => void;

const listeners = new Set<Listener>();
const VOICE_KEY = "christman-tts-voice-uri";
const RATE_KEY = "christman-tts-rate";

let status: TtsStatus = "idle";
let currentText = "";
let rate = 0.92;
let progress = 0;
let chunks: string[] = [];
let preferredVoiceURI: string | null = null;
let preferredVoiceName: string | null = null;

function loadPrefs() {
  if (typeof window === "undefined") return;
  try {
    preferredVoiceURI = localStorage.getItem(VOICE_KEY);
    const r = localStorage.getItem(RATE_KEY);
    if (r) rate = Math.min(1.4, Math.max(0.55, Number(r) || 0.92));
  } catch {
    /* ignore */
  }
}

if (typeof window !== "undefined") loadPrefs();

function emit() {
  const snap = {
    status,
    text: currentText,
    rate,
    progress,
    voiceURI: preferredVoiceURI,
    voiceName: preferredVoiceName,
  };
  for (const fn of listeners) fn(snap);
}

export function subscribeTts(fn: Listener): () => void {
  listeners.add(fn);
  fn({
    status,
    text: currentText,
    rate,
    progress,
    voiceURI: preferredVoiceURI,
    voiceName: preferredVoiceName,
  });
  return () => {
    listeners.delete(fn);
  };
}

export function getTtsRate() {
  return rate;
}

export function setTtsRate(r: number) {
  rate = Math.min(1.4, Math.max(0.55, r));
  try {
    localStorage.setItem(RATE_KEY, String(rate));
  } catch {
    /* ignore */
  }
  emit();
}

export function listVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const all = window.speechSynthesis.getVoices();
  // Prefer English first, then rest
  const en = all.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const rest = all.filter((v) => !v.lang.toLowerCase().startsWith("en"));
  return [...en, ...rest];
}

export function getSelectedVoice(): SpeechSynthesisVoice | null {
  const voices = listVoices();
  if (!voices.length) return null;
  if (preferredVoiceURI) {
    const hit = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (hit) {
      preferredVoiceName = hit.name;
      return hit;
    }
  }
  return pickDefaultVoice(voices);
}

export function setSelectedVoiceURI(uri: string | null) {
  preferredVoiceURI = uri;
  const v = listVoices().find((x) => x.voiceURI === uri);
  preferredVoiceName = v?.name ?? null;
  try {
    if (uri) localStorage.setItem(VOICE_KEY, uri);
    else localStorage.removeItem(VOICE_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

function pickDefaultVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  // Prefer calm, clear English voices — skip novelty / novelty-high pitch when possible
  const preferred = [
    "Google UK English Male",
    "Google UK English Female",
    "Google US English",
    "Microsoft Guy",
    "Microsoft Aria",
    "Microsoft Ryan",
    "Microsoft Sonia",
    "Daniel",
    "Samantha",
    "Alex",
    "Karen",
    "Moira",
    "Rishi",
    "Fred",
  ];
  for (const name of preferred) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) {
      preferredVoiceURI = v.voiceURI;
      preferredVoiceName = v.name;
      return v;
    }
  }
  const en = voices.find((v) => v.lang.startsWith("en"));
  const pick = en ?? voices[0] ?? null;
  if (pick) {
    preferredVoiceURI = pick.voiceURI;
    preferredVoiceName = pick.name;
  }
  return pick;
}

function toChunks(text: string): string[] {
  const cleaned = text
    .replace(/\s+/g, " ")
    .replace(/[·•]+/g, ". ")
    .trim();
  if (!cleaned) return [];
  const parts: string[] = [];
  const sentences = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [cleaned];
  let buf = "";
  for (const s of sentences) {
    const t = s.trim();
    if (!t) continue;
    if ((buf + " " + t).length > 220) {
      if (buf) parts.push(buf.trim());
      buf = t;
    } else {
      buf = buf ? `${buf} ${t}` : t;
    }
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function speakChunk(i: number) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  if (i >= chunks.length) {
    status = "idle";
    progress = 1;
    currentText = "";
    chunks = [];
    emit();
    return;
  }
  const utter = new SpeechSynthesisUtterance(chunks[i]);
  const voice = getSelectedVoice();
  if (voice) utter.voice = voice;
  utter.rate = rate;
  utter.pitch = 1;
  utter.volume = 1;
  currentText = chunks[i]!;
  progress = chunks.length ? i / chunks.length : 0;
  status = "speaking";
  emit();

  utter.onend = () => {
    if (status === "paused") return;
    speakChunk(i + 1);
  };
  utter.onerror = () => {
    if (status !== "idle") speakChunk(i + 1);
  };

  window.speechSynthesis.speak(utter);
}

export function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  stop();
  chunks = toChunks(text);
  if (!chunks.length) return false;
  window.speechSynthesis.getVoices();
  speakChunk(0);
  return true;
}

/** Short sample of the currently selected voice */
export function speakSample() {
  return speak(
    "This is your reader voice. You can change it anytime on the Read bar.",
  );
}

export function pause() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  if (status === "speaking") {
    window.speechSynthesis.pause();
    status = "paused";
    emit();
  }
}

export function resume() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  if (status === "paused") {
    window.speechSynthesis.resume();
    status = "speaking";
    emit();
  }
}

export function stop() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  status = "idle";
  currentText = "";
  progress = 0;
  chunks = [];
  emit();
}

export function togglePause() {
  if (status === "speaking") pause();
  else if (status === "paused") resume();
}

export function collectPageText(root?: HTMLElement | null): string {
  const el =
    root ??
    (typeof document !== "undefined"
      ? document.querySelector<HTMLElement>("[data-studio-read-root]")
      : null);
  if (!el) return "";

  const regions = el.querySelectorAll<HTMLElement>("[data-read-region]");
  if (regions.length) {
    return Array.from(regions)
      .map((r) => cleanNodeText(r))
      .filter(Boolean)
      .join(". ");
  }
  return cleanNodeText(el);
}

function cleanNodeText(node: HTMLElement): string {
  const clone = node.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll(
      "button, input, textarea, select, audio, video, script, style, [data-read-skip], nav, footer",
    )
    .forEach((n) => n.remove());
  const raw = clone.innerText || clone.textContent || "";
  return raw
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .trim();
}

export function bayIntro(bay: string): string {
  const map: Record<string, string> = {
    sheath:
      "Holding point. The Connective Sheath, Model A1. Exclusive product deck. Dimension lock: thirteen to fifteen inches, zero point six five inch matrix, four and a half inch flare, plus about three inches front drop over the breastplate only. No shoulder wrap. Pliable platinum-cure silicone. Market plates and vision plates both live here. Gloves and peripherals are out of scope. Resume from HOLDING_POINT when we return.",
    command:
      "Command deck. Production tools only — separate from The Sheath. Open engines or jump to The Sheath for Model A1.",
    voice:
      "Voice Creation Center. Pick a being, write or choose a phrase, set the eight voice dimensions, then cast. When your eyes are tired, hit Read to hear this bay.",
    sound:
      "Christman Sound bay. Enter narration text, pick a music theme, run the sound pipeline for ToneScore, voice layer, and music plate.",
    image:
      "Christman Image Engine. Write a prompt, choose style, being, and platform, then render.",
    video:
      "Christman Video Engine. Set title, theme, captions, and being. Assemble the cut.",
    storyboard:
      "Storyboard. Build the production board card by card.",
    editor:
      "Cut Editor. Multi-track timeline — transitions, effects, captions, WebM export.",
    pipeline:
      "Full pipeline. One brief runs Voice, Sound, Image, and Video in order.",
    library:
      "Production vault. Review every take. Download media or export the full package.",
  };
  return map[bay] ?? "Christman Production Studio.";
}
