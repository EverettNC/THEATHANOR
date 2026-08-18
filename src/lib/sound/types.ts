export type SoundEngine = {
  id: string;
  label: string;
  ready: boolean;
  detail: string;
};

export type SoundVoiceOption = {
  id: string;
  name: string;
  source: string;
  ready: boolean;
  lang?: string;
  path?: string;
  sample?: string;
};

export type SoundDiscovery = {
  ok: boolean;
  root: string | null;
  scannedAt: number;
  durationMs: number;
  engines: SoundEngine[];
  voices: SoundVoiceOption[];
  wavs: SoundVoiceOption[];
  beings: string[];
  counts: {
    enginesReady: number;
    engines: number;
    macosVoices: number;
    wavs: number;
    beings: number;
  };
  speakWorks: boolean;
  error?: string;
};
