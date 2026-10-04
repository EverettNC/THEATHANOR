import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EXPERTS, LAB_NARRATOR_VOICE, type ExpertId } from "./experts";

/** One-time migrate Aether voice prefs → Athanor */
function migrateAetherVoiceKey(from: string, to: string) {
  if (typeof localStorage === "undefined") return;
  try {
    const legacy = localStorage.getItem(from);
    if (legacy && !localStorage.getItem(to)) {
      localStorage.setItem(to, legacy);
    }
  } catch {
    /* ignore */
  }
}
migrateAetherVoiceKey("aether-lab-voices-v1", "athanor-voices-v1");

export type VoiceEnginePref = "auto" | "christman" | "browser";

export interface ExpertVoiceConfig {
  voiceId: string;
  /** BCP-47 language code */
  language: string;
  /** Optional custom voice id overrides voiceId when set */
  customVoiceId?: string;
}

export interface VoiceSettingsState {
  engine: VoiceEnginePref;
  defaultLanguage: string;
  narrator: ExpertVoiceConfig;
  experts: Record<ExpertId, ExpertVoiceConfig>;
  setEngine: (engine: VoiceEnginePref) => void;
  setDefaultLanguage: (language: string) => void;
  setNarrator: (patch: Partial<ExpertVoiceConfig>) => void;
  setExpertVoice: (id: ExpertId, patch: Partial<ExpertVoiceConfig>) => void;
  applyLanguageToAll: (language: string) => void;
  resetVoices: () => void;
}

function defaultExpertVoices(): Record<ExpertId, ExpertVoiceConfig> {
  const out = {} as Record<ExpertId, ExpertVoiceConfig>;
  for (const e of EXPERTS) {
    out[e.id] = {
      voiceId: e.voiceId,
      language: "en",
      customVoiceId: "",
    };
  }
  return out;
}

export function resolvedVoiceId(cfg: ExpertVoiceConfig): string {
  const custom = cfg.customVoiceId?.trim();
  if (custom) return custom;
  return cfg.voiceId || "eve";
}

export const useVoiceSettings = create<VoiceSettingsState>()(
  persist(
    (set) => ({
      // Christman-Sound is the mouth. Apple say is not.
      engine: "christman",
      defaultLanguage: "en",
      narrator: {
        voiceId: "being:brockston",
        language: "en",
        customVoiceId: "",
      },
      experts: defaultExpertVoices(),

      setEngine: (engine) => set({ engine }),
      setDefaultLanguage: (language) => set({ defaultLanguage: language }),
      setNarrator: (patch) =>
        set((s) => ({ narrator: { ...s.narrator, ...patch } })),
      setExpertVoice: (id, patch) =>
        set((s) => ({
          experts: {
            ...s.experts,
            [id]: { ...s.experts[id], ...patch },
          },
        })),
      applyLanguageToAll: (language) =>
        set((s) => {
          const experts = { ...s.experts };
          for (const id of Object.keys(experts) as ExpertId[]) {
            experts[id] = { ...experts[id]!, language };
          }
          return {
            defaultLanguage: language,
            narrator: { ...s.narrator, language },
            experts,
          };
        }),
      resetVoices: () =>
        set({
          engine: "auto",
          defaultLanguage: "en",
          narrator: {
            voiceId: LAB_NARRATOR_VOICE,
            language: "en",
            customVoiceId: "",
          },
          experts: defaultExpertVoices(),
        }),
    }),
    {
      name: "athanor-voices-v1",
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<VoiceSettingsState>) };
        // A browser that saved the retired "neural" engine falls back to auto.
        if (!["auto", "christman", "browser"].includes(merged.engine)) merged.engine = "auto";
        return merged;
      },
    },
  ),
);

/** Non-react read for speech controller */
export function getVoiceSettingsSnapshot(): Pick<
  VoiceSettingsState,
  "engine" | "defaultLanguage" | "narrator" | "experts"
> {
  const s = useVoiceSettings.getState();
  return {
    engine: s.engine,
    defaultLanguage: s.defaultLanguage,
    narrator: s.narrator,
    experts: s.experts,
  };
}
