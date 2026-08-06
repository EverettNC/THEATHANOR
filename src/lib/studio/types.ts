export type EngineId = "sound" | "image" | "video" | "voice";
export type StudioBay =
  | "command"
  | EngineId
  | "sheath"
  | "storyboard"
  | "editor"
  | "pipeline"
  | "library";

export type BeingId =
  | "derek"
  | "alphavox"
  | "alphawolf"
  | "inferno"
  | "aegis"
  | "vega"
  | "alphaden"
  | "sierra"
  | "brockston"
  | "giuseppe"
  | "omega"
  | "omegaalpha";

export type ImageStyle = "steampunk" | "cinematic" | "tcap_brand" | "hope" | "clinical";
export type PlatformId = "instagram" | "tiktok" | "linkedin" | "facebook" | "x" | "clapper";
export type VideoTheme = "steampunk" | "cinema" | "high_contrast" | "neutral";
export type CaptionStyle =
  | "kids_large"
  | "dyslexia_friendly"
  | "high_contrast"
  | "default"
  | "minimal"
  | "cinema";
export type AssetKind = "voice" | "sound" | "image" | "video" | "project";

/** Matches Voice_Creation_Center engines/voice_engine.py Affect enum */
export type VoiceAffect =
  | "calm"
  | "warm"
  | "grounding"
  | "urgent"
  | "neutral"
  | "joyful"
  | "confident"
  | "empathetic";

/** Matches Voice_Creation_Center ResonanceMode */
export type VoiceResonance = "chest" | "head" | "mid";

export interface VoiceDimensions {
  porosity: number;
  intonation: number;
  cadence: number;
  affect: VoiceAffect;
  resonance: VoiceResonance;
  articulation: number;
  prosody: number;
  timbre: number;
}

export interface StudioAsset {
  id: string;
  kind: AssetKind;
  title: string;
  createdAt: number;
  engine: EngineId | "pipeline";
  being?: BeingId;
  meta: Record<string, string | number | boolean>;
  previewUrl?: string;
  audioUrl?: string;
  logs: LogLine[];
  source: "studio_preview" | "local_engine";
}

export interface LogLine {
  t: number;
  k: "step" | "ok" | "warn" | "err" | "done" | "sys";
  s: string;
}

export interface StoryboardShot {
  id: string;
  title: string;
  prompt: string;
  duration: number;
  imageUrl?: string;
  audioUrl?: string;
  liked: boolean;
  status: "empty" | "building" | "ready" | "skipped";
  notes: string;
  style: ImageStyle;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  mission: string;
  createdAt: number;
  updatedAt: number;
  assetIds: string[];
  pipeline: PipelineStep[];
  storyboard: StoryboardShot[];
}

export interface PipelineStep {
  id: string;
  engine: EngineId;
  label: string;
  status: "idle" | "running" | "done" | "error";
  assetId?: string;
  note?: string;
}

export interface EngineHealth {
  id: EngineId;
  name: string;
  short: string;
  path: string;
  github: string;
  port: number | null;
  endpoints: string[];
  status: "online" | "offline" | "preview";
  detail: string;
  version?: string;
  stack: string;
  bridge?: string;
}

export const BEINGS: {
  id: BeingId;
  label: string;
  accent: string;
  population: string;
}[] = [
  { id: "derek", label: "Derek", accent: "#1FC8B8", population: "founders" },
  { id: "alphavox", label: "AlphaVox", accent: "#4DA3FF", population: "voice" },
  { id: "alphawolf", label: "AlphaWolf", accent: "#E8A838", population: "protection" },
  { id: "inferno", label: "Inferno", accent: "#FF6B4A", population: "intensity" },
  { id: "aegis", label: "Aegis", accent: "#8FD9FF", population: "safety" },
  { id: "vega", label: "Vega", accent: "#C9A0FF", population: "marketing" },
  { id: "alphaden", label: "AlphaDen", accent: "#5BE881", population: "community" },
  { id: "sierra", label: "Sierra", accent: "#F5A623", population: "care" },
  { id: "brockston", label: "Brockston", accent: "#A8B0C0", population: "ops" },
  { id: "giuseppe", label: "Giuseppe", accent: "#E8D5A3", population: "craft" },
  { id: "omega", label: "Omega", accent: "#9AA3B5", population: "systems" },
  { id: "omegaalpha", label: "OmegaAlpha", accent: "#1FC8B8", population: "command" },
];

export const IMAGE_STYLES: ImageStyle[] = [
  "steampunk",
  "cinematic",
  "tcap_brand",
  "hope",
  "clinical",
];

export const PLATFORMS: Record<PlatformId, { res: string; orient: string }> = {
  instagram: { res: "1080×1350", orient: "portrait" },
  tiktok: { res: "1080×1920", orient: "vertical" },
  linkedin: { res: "1200×628", orient: "landscape" },
  facebook: { res: "1200×628", orient: "landscape" },
  x: { res: "1200×628", orient: "landscape" },
  clapper: { res: "1080×1920", orient: "vertical" },
};

export const VIDEO_THEMES: VideoTheme[] = [
  "steampunk",
  "cinema",
  "high_contrast",
  "neutral",
];

export const CAPTION_STYLES: CaptionStyle[] = [
  "kids_large",
  "dyslexia_friendly",
  "high_contrast",
  "default",
  "minimal",
  "cinema",
];

export const VOICE_AFFECTS: VoiceAffect[] = [
  "calm",
  "warm",
  "grounding",
  "urgent",
  "neutral",
  "joyful",
  "confident",
  "empathetic",
];

export const EXPRESS_PHRASES = [
  "I love you.",
  "You are safe.",
  "I am here with you.",
  "Take one breath.",
  "We can do this together.",
];

export const DEFAULT_VOICE_DIMS: VoiceDimensions = {
  porosity: 0.3,
  intonation: 0.55,
  cadence: 0.5,
  affect: "warm",
  resonance: "chest",
  articulation: 0.6,
  prosody: 0.55,
  timbre: 0.5,
};

export const ENGINE_CATALOG: EngineHealth[] = [
  {
    id: "voice",
    name: "Voice Creation Center",
    short: "VCC",
    path: "Voice_Creation_Center",
    github: "https://github.com/The-ChristmanAI-Project/Voice_Creation_Center",
    port: null,
    endpoints: ["cast", "express", "validate", "approve"],
    status: "preview",
    detail: "SDK · 8 dimensions · LiveStudio",
    stack: "Python",
  },
  {
    id: "sound",
    name: "Christman-Sound",
    short: "SND",
    path: "Christman-Sound",
    github: "https://github.com/EverettNC/Christman-Sound",
    port: null,
    endpoints: ["tonescore", "speak", "music"],
    status: "preview",
    detail: "GitHub EverettNC · 73 py + DSP · ToneScore · SPEAK",
    stack: "Python",
  },
  {
    id: "image",
    name: "ChristmanImageEngine",
    short: "CIE",
    path: "ChristmanImageEngine",
    github: "https://github.com/EverettNC/ChristmanImageEngine",
    port: 8619,
    endpoints: ["POST /api/render", "SSE stream", "export-to-cve"],
    status: "preview",
    detail: "LIFE2 · :8619",
    stack: "FastAPI",
  },
  {
    id: "video",
    name: "ChristmanVideoEngine",
    short: "CVE",
    path: "ChristmanVideoEngine",
    github: "https://github.com/EverettNC/ChristmanVideoEngine",
    port: 8618,
    endpoints: ["POST /api/render", "SSE stream", "timeline"],
    status: "preview",
    detail: "LIFE2 · :8618",
    stack: "FastAPI",
  },
];
