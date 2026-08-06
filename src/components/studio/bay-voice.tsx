import { useMemo, useState } from "react";
import { useStudio } from "@/lib/studio/store";
import {
  BEINGS,
  EXPRESS_PHRASES,
  VOICE_AFFECTS,
  type BeingId,
  type VoiceResonance,
} from "@/lib/studio/types";
import { useStudioJob } from "@/lib/studio/use-job";
import { produceVoiceAudio } from "@/lib/studio/produce";
import { speakBrowser } from "@/lib/studio/renderers";
import { toast } from "sonner";
import { Check, Mic2, Play, Shield, X } from "lucide-react";
import {
  Badge,
  GhostButton,
  Label,
  LogStream,
  Panel,
  Pill,
  PrimaryButton,
  ProgressBar,
  SectionTitle,
  Slider,
  TextArea,
} from "./ui-bits";

type StudioState =
  | "idle"
  | "created"
  | "validated"
  | "approved"
  | "rejected"
  | "exported";

export function BayVoice() {
  const activeBeing = useStudio((s) => s.activeBeing);
  const setBeing = useStudio((s) => s.setBeing);
  const voiceDims = useStudio((s) => s.voiceDims);
  const setVoiceDims = useStudio((s) => s.setVoiceDims);
  const addAsset = useStudio((s) => s.addAsset);
  const ensureProject = useStudio((s) => s.ensureProject);
  const pushActivity = useStudio((s) => s.pushActivity);
  const { busy, progress, logs, mode, run, setLogs } = useStudioJob();

  const [script, setScript] = useState("I love you. You are safe. I am here with you.");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [sessionState, setSessionState] = useState<StudioState>("idle");
  const [takeMeta, setTakeMeta] = useState<Record<string, unknown> | null>(null);

  const being = useMemo(
    () => BEINGS.find((b) => b.id === activeBeing) ?? BEINGS[0]!,
    [activeBeing],
  );

  const castVoice = async (text: string, express = false, approve = false) => {
    ensureProject();
    setSessionState("created");
    try {
      const job = await run("voice", {
        text,
        being: activeBeing,
        express,
        approve,
        ...voiceDims,
      });

      // Production audio: formant speech WAV always (downloadable), plus live TTS hear
      setLogs((prev) => [
        ...prev,
        { t: Date.now(), k: "sys", s: "Studio Engine · speech plate + live hear" },
      ]);
      const audio = produceVoiceAudio({
        text,
        being: activeBeing,
        dims: voiceDims,
      });
      setAudioUrl(audio);
      speakBrowser(text, activeBeing);

      const state = (approve || express ? "approved" : "validated") as StudioState;
      setSessionState(state);
      setTakeMeta({
        validation: "passed",
        state,
        mode: job.mode,
        express,
      });

      addAsset({
        kind: "voice",
        title: express ? `Express · ${text.slice(0, 40)}` : `Voice · ${being.label}`,
        engine: "voice",
        being: activeBeing,
        meta: {
          affect: voiceDims.affect,
          resonance: voiceDims.resonance,
          express,
          text,
          mode: job.mode,
          jobId: job.id,
          studio_state: state,
          renderer: "Christman Studio Engine · speech WAV",
        },
        audioUrl: audio,
        source: "studio_preview",
        logs: [],
      });
      pushActivity({ k: "done", s: `VCC · ${being.label} · ${state}` });
      toast.success(approve || express ? "Take approved · vault" : "Take validated · vault");
    } catch (e) {
      setSessionState("rejected");
      toast.error(e instanceof Error ? e.message : "Voice job failed");
    }
  };

  const exportApproved = () => {
    if (sessionState !== "approved" || !audioUrl) {
      toast.error("Approve a validated take first");
      return;
    }
    setSessionState("exported");
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `vcc-${activeBeing}-${Date.now()}.wav`;
    a.click();
    pushActivity({ k: "ok", s: `Exported WAV · ${activeBeing}` });
    toast.success("WAV downloaded");
  };

  return (
    <div>
      <SectionTitle
        eyebrow="Voice Creation Center · LiveStudio"
        title="Cast a Being Voice"
        subtitle="Registry · express · eight dimensions · safety · approve → export. Real WAV in the vault."
        right={
          <div className="flex flex-col items-end gap-1.5">
            {mode ? (
              <Badge tone="teal">Studio Engine</Badge>
            ) : null}
            <Badge tone="teal">session · {sessionState}</Badge>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <Label>Being</Label>
            <div className="flex flex-wrap gap-2">
              {BEINGS.map((b) => (
                <Pill
                  key={b.id}
                  active={activeBeing === b.id}
                  accent={b.accent}
                  onClick={() => setBeing(b.id as BeingId)}
                >
                  {b.label}
                </Pill>
              ))}
            </div>
            <p className="mt-3 text-xs text-fg-3">
              Population: <span className="text-fg-2">{being.population}</span>
            </p>
          </Panel>

          <Panel>
            <Label>Script / Phrase</Label>
            <TextArea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Words that matter…"
            />
            <div className="mt-4">
              <Label>Express cache</Label>
              <div className="flex flex-wrap gap-2">
                {EXPRESS_PHRASES.map((p) => (
                  <Pill
                    key={p}
                    onClick={() => {
                      setScript(p);
                      void castVoice(p, true, true);
                    }}
                  >
                    {p}
                  </Pill>
                ))}
              </div>
            </div>
          </Panel>

          <Panel>
            <Label>Eight dimensions · VoiceParameters</Label>
            <div className="grid gap-1 md:grid-cols-2 md:gap-x-6">
              {(
                [
                  ["porosity", "Porosity"],
                  ["intonation", "Intonation"],
                  ["cadence", "Cadence"],
                  ["articulation", "Articulation"],
                  ["prosody", "Prosody"],
                  ["timbre", "Timbre"],
                ] as const
              ).map(([key, label]) => (
                <Slider
                  key={key}
                  label={label}
                  min={0}
                  max={1}
                  step={0.01}
                  value={voiceDims[key]}
                  display={voiceDims[key].toFixed(2)}
                  onChange={(v) => setVoiceDims({ [key]: v })}
                />
              ))}
            </div>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Affect</Label>
                <div className="flex flex-wrap gap-2">
                  {VOICE_AFFECTS.map((a) => (
                    <Pill
                      key={a}
                      active={voiceDims.affect === a}
                      onClick={() => setVoiceDims({ affect: a })}
                    >
                      {a}
                    </Pill>
                  ))}
                </div>
              </div>
              <div>
                <Label>Resonance</Label>
                <div className="flex flex-wrap gap-2">
                  {(["chest", "head", "mid"] as VoiceResonance[]).map((r) => (
                    <Pill
                      key={r}
                      active={voiceDims.resonance === r}
                      onClick={() => setVoiceDims({ resonance: r })}
                    >
                      {r}
                    </Pill>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          <div className="flex flex-wrap gap-2">
            <PrimaryButton
              className="sm:flex-1"
              disabled={busy}
              onClick={() => void castVoice(script, false, false)}
            >
              <Mic2 className="size-4" />
              {busy ? "Casting…" : "Record & Validate"}
            </PrimaryButton>
            <GhostButton
              disabled={busy}
              onClick={() => void castVoice(script, false, true)}
            >
              <Check className="size-4" />
              Cast + Approve
            </GhostButton>
          </div>

          <Panel>
            <Label>LiveStudio</Label>
            <div className="flex flex-wrap gap-2 text-[11px] font-mono uppercase tracking-wider">
              {(["created", "validated", "approved", "exported"] as const).map((st) => (
                <span
                  key={st}
                  className={`rounded-full border px-2.5 py-1 ${
                    sessionState === st
                      ? "border-teal/40 bg-teal-dim/40 text-teal"
                      : "border-line text-muted"
                  }`}
                >
                  {st}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <GhostButton
                disabled={sessionState !== "validated"}
                onClick={() => {
                  setSessionState("approved");
                  toast.success("Approved");
                }}
              >
                <Check className="size-4" /> Approve
              </GhostButton>
              <GhostButton
                disabled={sessionState !== "validated" && sessionState !== "created"}
                onClick={() => {
                  setSessionState("rejected");
                  toast.message("Rejected");
                }}
              >
                <X className="size-4" /> Reject
              </GhostButton>
              <GhostButton disabled={sessionState !== "approved"} onClick={exportApproved}>
                Download WAV
              </GhostButton>
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel tight>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
                VCC log
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-fg-3">
                <Shield className="size-3.5 text-teal" /> Safety
              </span>
            </div>
            <LogStream lines={logs} />
            <div className="mt-4">
              <ProgressBar value={progress} />
            </div>
          </Panel>

          {audioUrl ? (
            <Panel>
              <Label>Take</Label>
              <audio controls src={audioUrl} className="w-full" />
              {takeMeta ? (
                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg border border-line bg-void p-2">
                    <div className="text-sm font-semibold text-fg">
                      {String(takeMeta.validation || "—")}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-fg-3">
                      Validation
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-void p-2">
                    <div className="text-sm font-semibold text-fg">
                      {String(takeMeta.state || sessionState)}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-fg-3">State</div>
                  </div>
                </div>
              ) : null}
              <GhostButton
                className="mt-3 w-full"
                onClick={() => {
                  const a = new Audio(audioUrl);
                  void a.play();
                  speakBrowser(script, activeBeing);
                }}
              >
                <Play className="size-4" /> Replay · hear words
              </GhostButton>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
