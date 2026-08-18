/**
 * Browser speech-to-text (Chrome / Edge webkitSpeechRecognition).
 * This is the talk lane so Everett does not have to type.
 */

export type ListenState = "idle" | "listening" | "unsupported";

type Recog = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: RecogEvent) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecogEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

function getCtor(): (new () => Recog) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recog;
    webkitSpeechRecognition?: new () => Recog;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function listenSupported(): boolean {
  return Boolean(getCtor());
}

export function startListening(opts: {
  lang?: string;
  onPartial: (text: string) => void;
  onFinal: (text: string) => void;
  onEnd: () => void;
  onError: (msg: string) => void;
}): () => void {
  const Ctor = getCtor();
  if (!Ctor) {
    opts.onError("This browser has no speech recognition. Use Chrome.");
    opts.onEnd();
    return () => undefined;
  }

  const rec = new Ctor();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = opts.lang ?? "en-US";

  rec.onresult = (ev) => {
    let interim = "";
    let finals = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const row = ev.results[i];
      if (!row) continue;
      const piece = row[0]?.transcript ?? "";
      if (row.isFinal) finals += piece;
      else interim += piece;
    }
    if (interim.trim()) opts.onPartial(interim.trim());
    if (finals.trim()) opts.onFinal(finals.trim());
  };

  rec.onerror = (ev) => {
    if (ev.error === "aborted" || ev.error === "no-speech") {
      opts.onEnd();
      return;
    }
    opts.onError(ev.error === "not-allowed" ? "Microphone blocked" : ev.error);
    opts.onEnd();
  };

  rec.onend = () => opts.onEnd();

  try {
    rec.start();
  } catch (e) {
    opts.onError(e instanceof Error ? e.message : "Could not start listening");
    opts.onEnd();
  }

  return () => {
    try {
      rec.onend = null;
      rec.stop();
    } catch {
      /* already stopped */
    }
  };
}
