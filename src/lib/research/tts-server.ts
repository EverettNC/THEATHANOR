import { createServerFn } from "@tanstack/react-start";
import { speakChristmanSound } from "@/lib/sound/speak.server";

/** Cap TTS payload — keep spend bounded; client chunks longer text. */
const MAX_TTS_CHARS = 2500;

export type TtsResult =
  | {
      ok: true;
      audioBase64: string;
      contentType: string;
      engine: "xai" | "christman-sound";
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
      prefer?: "auto" | "christman" | "neural";
    }) => {
      const text = (input?.text ?? "").trim().slice(0, MAX_TTS_CHARS);
      const voiceId = (input?.voiceId ?? "eve").toLowerCase().replace(/[^a-z0-9_:-]/g, "");
      // allow BCP-47-ish codes: en, en-GB, zh, auto
      const language = (input?.language ?? "en")
        .trim()
        .slice(0, 16)
        .replace(/[^a-zA-Z0-9_-]/g, "") || "en";
      const speed = Math.min(1.5, Math.max(0.7, Number(input?.speed ?? 1) || 1));
      const prefer = input?.prefer === "christman" || input?.prefer === "neural" ? input.prefer : "auto";
      if (!text) throw new Error("Text required");
      return { text, voiceId, language, speed, prefer };
    },
  )
  .handler(async ({ data }): Promise<TtsResult> => {
    if (data.prefer !== "neural") {
      const being = data.voiceId.startsWith("being:")
        ? data.voiceId.slice(6)
        : data.voiceId.startsWith("say:")
          ? "brockston"
          : /^[a-z][a-z0-9_-]{1,24}$/.test(data.voiceId) &&
              !["eve", "ara", "leo", "rex", "sal", "rigel", "luna", "atlas", "orion"].includes(
                data.voiceId,
              )
            ? data.voiceId
            : "brockston";
      const voice = data.voiceId.startsWith("say:") ? data.voiceId.slice(4) : "";
      const house = await speakChristmanSound({
        data: { text: data.text, being, voice, emotion: "warm" },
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
      if (data.prefer === "christman") {
        return { ok: false, error: house.error, fallback: true };
      }
    }

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "Neural voice unavailable", fallback: true };
    }

    try {
      const res = await fetch("https://api.x.ai/v1/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          text: data.text,
          voice_id: data.voiceId,
          language: data.language,
          speed: data.speed,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[tts] xAI error", res.status, errText.slice(0, 200));
        return { ok: false, error: `Voice API ${res.status}`, fallback: true };
      }

      const buf = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get("content-type") || "audio/mpeg";
      return {
        ok: true,
        audioBase64: buf.toString("base64"),
        contentType,
        engine: "xai",
        voiceId: data.voiceId,
        language: data.language,
      };
    } catch (err) {
      console.error("[tts] fetch failed", err);
      return { ok: false, error: "Voice request failed", fallback: true };
    }
  });
