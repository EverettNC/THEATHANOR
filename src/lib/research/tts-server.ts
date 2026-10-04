import { createServerFn } from "@tanstack/react-start";
import { speakChristmanSound } from "@/lib/sound/speak";

/** Cap TTS payload — keep spend bounded; client chunks longer text. */
const MAX_TTS_CHARS = 2500;

const HOUSE_MALE = new Set([
  "brockston",
  "daniel",
  "cletus",
  "derek",
  "rex",
  "leo",
  "atlas",
  "orion",
  "rigel",
]);
const HOUSE_FEMALE = new Set(["eve", "ara", "luna", "sal"]);

function houseBeing(voiceId: string): string {
  const raw = (voiceId || "").trim();
  if (raw.startsWith("being:")) return raw.slice(6) || "brockston";
  if (raw.startsWith("say:")) return "brockston";
  const id = raw.toLowerCase();
  if (HOUSE_FEMALE.has(id)) return "eve";
  if (HOUSE_MALE.has(id)) return id === "daniel" || id === "cletus" ? id : "brockston";
  if (/^[a-z][a-z0-9_-]{1,24}$/.test(id)) return id;
  return "brockston";
}

export type TtsResult =
  | {
      ok: true;
      audioBase64: string;
      contentType: string;
      engine: "christman-sound";
      voiceId: string;
      language: string;
    }
  | {
      ok: false;
      error: string;
      fallback: true;
    };

export const synthesizeSpeech = createServerFn({ method: "POST" })
  .validator(
    (input: {
      text: string;
      voiceId?: string;
      language?: string;
      speed?: number;
      prefer?: "auto" | "christman";
    }) => {
      const text = (input?.text ?? "").trim().slice(0, MAX_TTS_CHARS);
      const voiceId = (input?.voiceId ?? "eve").toLowerCase().replace(/[^a-z0-9_:-]/g, "");
      // allow BCP-47-ish codes: en, en-GB, zh, auto
      const language = (input?.language ?? "en")
        .trim()
        .slice(0, 16)
        .replace(/[^a-zA-Z0-9_-]/g, "") || "en";
      const speed = Math.min(1.5, Math.max(0.7, Number(input?.speed ?? 1) || 1));
      const prefer = input?.prefer === "christman" ? "christman" : "auto";
      if (!text) throw new Error("Text required");
      return { text, voiceId, language, speed, prefer };
    },
  )
  .handler(async ({ data }): Promise<TtsResult> => {
    const being = houseBeing(data.voiceId);
    const house = await speakChristmanSound({
      data: { text: data.text, being, voice: "", emotion: "warm" },
    });
    if (house.ok) {
      return {
        ok: true,
        audioBase64: house.audioBase64,
        contentType: house.contentType,
        engine: "christman-sound",
        voiceId: data.voiceId,
        language: data.language,
      };
    }
    return { ok: false, error: house.error, fallback: true };
  });
