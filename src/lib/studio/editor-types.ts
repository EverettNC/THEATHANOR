export type TrackKind = "video" | "audio" | "text" | "fx";

export type TransitionId =
  | "none"
  | "fade"
  | "dissolve"
  | "slide_left"
  | "slide_up"
  | "zoom"
  | "whip";

export type FxId =
  | "none"
  | "grain"
  | "vignette"
  | "teal_amber"
  | "high_contrast"
  | "hope_glow"
  | "clinical_clean"
  | "blur_soft";

export interface EditorClip {
  id: string;
  track: TrackKind;
  /** source media url (image/video/audio data url or blob) */
  src: string;
  /** display label */
  label: string;
  /** start on timeline in seconds */
  start: number;
  /** duration in seconds */
  duration: number;
  /** trim in from source */
  inPoint: number;
  /** playback rate */
  speed: number;
  /** 0–1 */
  volume: number;
  /** opacity 0–1 for video/image/text */
  opacity: number;
  transitionIn: TransitionId;
  transitionOut: TransitionId;
  fx: FxId;
  /** text content for text track */
  text?: string;
  /** caption style key */
  captionStyle?: string;
  /** source asset id from vault if any */
  assetId?: string;
  /** media kind for rendering */
  media: "image" | "video" | "audio" | "text";
  color: string;
}

export interface EditorProject {
  id: string;
  name: string;
  fps: number;
  width: number;
  height: number;
  /** playhead seconds */
  playhead: number;
  clips: EditorClip[];
  selectedClipId: string | null;
  updatedAt: number;
}

export const TRANSITIONS: { id: TransitionId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "fade", label: "Fade" },
  { id: "dissolve", label: "Dissolve" },
  { id: "slide_left", label: "Slide L" },
  { id: "slide_up", label: "Slide Up" },
  { id: "zoom", label: "Zoom" },
  { id: "whip", label: "Whip" },
];

export const FX_LIST: { id: FxId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "grain", label: "Film grain" },
  { id: "vignette", label: "Vignette" },
  { id: "teal_amber", label: "Teal / Amber" },
  { id: "high_contrast", label: "High contrast" },
  { id: "hope_glow", label: "Hope glow" },
  { id: "clinical_clean", label: "Clinical" },
  { id: "blur_soft", label: "Soft blur" },
];

export const TRACK_COLORS: Record<TrackKind, string> = {
  video: "#1FC8B8",
  audio: "#E8A838",
  text: "#4DA3FF",
  fx: "#C9A0FF",
};

export function uid(prefix = "clip") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

export function projectDuration(clips: EditorClip[]) {
  if (!clips.length) return 8;
  return Math.max(8, ...clips.map((c) => c.start + c.duration / c.speed));
}
