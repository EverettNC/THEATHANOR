import { createServerFn } from "@tanstack/react-start";
import { runPythonJson } from "./run-python";
import type { SoundDiscovery, SoundEngine, SoundVoiceOption } from "./types";

export type { SoundDiscovery, SoundEngine, SoundVoiceOption };

function asDiscovery(data: Record<string, unknown> | null, fallback: string): SoundDiscovery {
  if (!data) {
    return {
      ok: false,
      root: null,
      scannedAt: Date.now(),
      durationMs: 0,
      engines: [],
      voices: [],
      wavs: [],
      beings: [],
      counts: { enginesReady: 0, engines: 0, macosVoices: 0, wavs: 0, beings: 0 },
      speakWorks: false,
      error: fallback,
    };
  }
  return {
    ok: Boolean(data.ok),
    root: typeof data.root === "string" ? data.root : null,
    scannedAt: Number(data.scannedAt) || Date.now(),
    durationMs: Number(data.durationMs) || 0,
    engines: (data.engines as SoundEngine[]) ?? [],
    voices: (data.voices as SoundVoiceOption[]) ?? [],
    wavs: (data.wavs as SoundVoiceOption[]) ?? [],
    beings: (data.beings as string[]) ?? [],
    counts: (data.counts as SoundDiscovery["counts"]) ?? {
      enginesReady: 0,
      engines: 0,
      macosVoices: 0,
      wavs: 0,
      beings: 0,
    },
    speakWorks: Boolean(data.speakWorks),
    error: data.error ? String(data.error) : undefined,
  };
}

export async function runSoundDiscovery(): Promise<SoundDiscovery> {
  const { data, stderr } = await runPythonJson("christman-sound-discover.py", [], 20_000);
  return asDiscovery(data, stderr.trim() || "Discover produced no JSON");
}

export const discoverSoundOptions = createServerFn({ method: "GET" }).handler(
  async (): Promise<SoundDiscovery> => runSoundDiscovery(),
);
