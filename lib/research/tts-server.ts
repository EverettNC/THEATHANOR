import { createServerFn } from "@tanstack/react-start";

/** Cap TTS payload — keep spend bounded; client chunks longer text. */
const MAX_TTS_CHARS = 2500;

export type TtsResult =
  | {
      ok: true;
      audioBase64: string;
      contentType: string;
      engine: "xai";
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
    (input: { text: string; voiceId?: string; language?: string; speed?: number }) => {
      const text = (input?.text ?? "").trim().slice(0, MAX_TTS_CHARS);
      const voiceId = (input?.voiceId ?? "eve").toLowerCase().replace(/[^a-z0-9_-]/g, "");
      // allow BCP-47-ish codes: en, en-GB, zh, auto
      const language = (input?.language ?? "en")
        .trim()
        .slice(0, 16)
        .replace(/[^a-zA-Z0-9_-]/g, "") || "en";
      const speed = Math.min(1.5, Math.max(0.7, Number(input?.speed ?? 1) || 1));
      if (!text) throw new Error("Text required");
      return { text, voiceId, language, speed };
    },
  )
  .handler(async ({ data }): Promise<TtsResult> => {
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
