import { createServerFn } from "@tanstack/react-start";
import { readFile } from "node:fs/promises";
import { runPythonJson } from "./run-python";

export type ChristmanSpeakResult =
  | {
      ok: true;
      audioBase64: string;
      contentType: string;
      engine: string;
      being: string;
      root?: string;
    }
  | { ok: false; error: string; fallback: true };

export const speakChristmanSound = createServerFn({ method: "POST" })
  .validator(
    (input: { text: string; being?: string; voice?: string; emotion?: string }) => {
      const text = (input?.text ?? "").trim().slice(0, 2500);
      if (!text) throw new Error("Text required");
      return {
        text,
        being: (input.being ?? "brockston").replace(/[^a-z0-9_-]/gi, "") || "brockston",
        voice: (input.voice ?? "").replace(/[^a-zA-Z0-9 _:-]/g, "").slice(0, 40),
        emotion: (input.emotion ?? "warm").replace(/[^a-z_-]/gi, "") || "warm",
      };
    },
  )
  .handler(async ({ data }): Promise<ChristmanSpeakResult> => {
    const args = [data.text, "--being", data.being, "--emotion", data.emotion, "--no-fallback"];
    if (data.voice) args.push("--voice", data.voice);
    const { data: raw, stderr } = await runPythonJson(
      "christman-sound-speak.py",
      args,
      45_000,
    );
    const engine = String(raw?.engine ?? "");
    if (
      !raw ||
      !raw.ok ||
      typeof raw.wav !== "string" ||
      engine === "macos_say_fallback" ||
      engine === "macos_say" ||
      engine === "christman_dsp"
    ) {
      return {
        ok: false,
        error: String(
          raw?.error ??
            (engine.startsWith("macos")
              ? "Apple say is not the house mouth. Christman-Sound did not speak."
              : stderr.trim() || "Christman-Sound did not speak"),
        ),
        fallback: true,
      };
    }
    try {
      const buf = await readFile(raw.wav);
      const wav = String(raw.wav);
      const contentType = wav.endsWith(".mp3")
        ? "audio/mpeg"
        : wav.endsWith(".aiff")
          ? "audio/aiff"
          : "audio/wav";
      return {
        ok: true,
        audioBase64: buf.toString("base64"),
        contentType,
        engine: String(raw.engine ?? "christman-sound"),
        being: String(raw.being ?? data.being),
        root: typeof raw.root === "string" ? raw.root : undefined,
      };
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "Could not read spoken file",
        fallback: true,
      };
    }
  });
