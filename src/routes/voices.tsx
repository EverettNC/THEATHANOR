import { useState } from "react";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { RotateCcw, Volume2 } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { ReadButton } from "@/components/research/read-aloud";
import { EXPERTS, type ExpertId } from "@/lib/research/experts";
import {
  useVoiceSettings,
  type VoiceEnginePref,
} from "@/lib/research/voice-settings";
import { LANGUAGES, TTS_VOICES } from "@/lib/research/voices";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  discoveredVoiceChoices,
  SoundOptionsPanel,
} from "@/components/research/sound-options";
import {
  discoveredVoiceChoices,
  SoundOptionsPanel,
} from "@/components/research/sound-options";
import type { SoundDiscovery } from "@/lib/sound/types";

export const Route = createFileRoute("/voices")({
  ...pageHead("Hands-free"),
  component: VoicesPage,
});

const ENGINE_OPTIONS: { id: VoiceEnginePref; label: string; hint: string }[] = [
  { id: "auto", label: "Auto", hint: "Christman-Sound first, then neural, then browser" },
  { id: "christman", label: "Christman-Sound", hint: "SPEAK · house vocals" },
  { id: "neural", label: "Neural only", hint: "xAI voices" },
  { id: "browser", label: "Browser only", hint: "System speech, no API" },
];

function SelectField({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-fg-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex h-11 w-full rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35"
      >
        {children}
      </select>
    </div>
  );
}

function VoicesPage() {
  const engine = useVoiceSettings((s) => s.engine);
  const defaultLanguage = useVoiceSettings((s) => s.defaultLanguage);
  const narrator = useVoiceSettings((s) => s.narrator);
  const experts = useVoiceSettings((s) => s.experts);
  const setEngine = useVoiceSettings((s) => s.setEngine);
  const setDefaultLanguage = useVoiceSettings((s) => s.setDefaultLanguage);
  const setNarrator = useVoiceSettings((s) => s.setNarrator);
  const setExpertVoice = useVoiceSettings((s) => s.setExpertVoice);
  const applyLanguageToAll = useVoiceSettings((s) => s.applyLanguageToAll);
  const resetVoices = useVoiceSettings((s) => s.resetVoices);
  const [scan, setScan] = useState<SoundDiscovery | null>(null);
  const houseVoices = discoveredVoiceChoices(scan);

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Voice lab</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Voices & languages
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Christman-Sound speaks first. The house keeps searching for new engines and
            voice plates. Assign one to each specialist. Settings stay in this browser.
          </p>
        </header>

        <Card>
          <CardContent className="pt-6">
            <SoundOptionsPanel onScan={setScan} />
          </CardContent>
        </Card>

        {/* Global controls */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lab defaults</CardTitle>
            <CardDescription>
              Engine preference, default language, and lab narrator (full briefs, library, notes).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Voice engine">
              {ENGINE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEngine(opt.id)}
                  aria-pressed={engine === opt.id}
                  className={`min-h-11 rounded-[var(--radius-sm)] border px-3 py-2 text-left transition-colors ${
                    engine === opt.id
                      ? "border-accent/40 bg-accent-dim text-accent"
                      : "border-border bg-bg-elevated text-fg-muted hover:text-fg"
                  }`}
                >
                  <span className="block text-sm font-medium">{opt.label}</span>
                  <span className="block text-[11px] opacity-80">{opt.hint}</span>
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SelectField
                id="default-lang"
                label="Default language"
                value={defaultLanguage}
                onChange={setDefaultLanguage}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.code})
                  </option>
                ))}
              </SelectField>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-11 w-full"
                  onClick={() => {
                    applyLanguageToAll(defaultLanguage);
                    toast.success(`Language set to ${defaultLanguage} for all specialists`);
                  }}
                >
                  Apply language to everyone
                </Button>
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  onClick={() => {
                    resetVoices();
                    toast.success("Voices reset to lab defaults");
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Reset all
                </Button>
              </div>
            </div>

            <div className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">Lab narrator</p>
                  <p className="text-xs text-fg-subtle">Full briefs, questions, library, notes</p>
                </div>
                <ReadButton
                  text="This is the Athanor Intelligence narrator. Voice and language settings are ready for your team."
                  label="Narrator sample"
                  voiceId={narrator.customVoiceId?.trim() || narrator.voiceId}
                  language={narrator.language}
                  actionLabel="Speak"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <SelectField
                  id="narrator-voice"
                  label="Voice"
                  value={narrator.voiceId}
                  onChange={(v) => setNarrator({ voiceId: v })}
                >
                  {houseVoices.length ? (
                    <optgroup label="Christman-Sound">
                      {houseVoices.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  <optgroup label="xAI">
                    {TTS_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} — {v.tone}
                      </option>
                    ))}
                  </optgroup>
                </SelectField>
                <SelectField
                  id="narrator-lang"
                  label="Language"
                  value={narrator.language}
                  onChange={(v) => setNarrator({ language: v })}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </SelectField>
                <div className="space-y-1.5">
                  <label htmlFor="narrator-custom" className="text-xs font-medium text-fg-muted">
                    Custom voice ID (optional)
                  </label>
                  <Input
                    id="narrator-custom"
                    value={narrator.customVoiceId ?? ""}
                    onChange={(e) => setNarrator({ customVoiceId: e.target.value })}
                    placeholder="paste your voice id"
                    className="min-h-11"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Per specialist */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-accent" aria-hidden />
            <h2 className="text-lg font-semibold tracking-tight">Specialist voices</h2>
          </div>
          <p className="text-sm text-fg-muted">
            Each person speaks with their assigned voice and language when you press Speak on their
            section or team card.
          </p>

          <div className="grid gap-4 lg:grid-cols-2">
            {EXPERTS.map((expert) => {
              const cfg = experts[expert.id as ExpertId] ?? {
                voiceId: expert.voiceId,
                language: "en",
                customVoiceId: "",
              };
              const sample = `${expert.name}, ${expert.title}. ${expert.summary}`;
              return (
                <Card key={expert.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-bg-elevated text-xs font-semibold"
                          aria-hidden
                        >
                          {expert.initials}
                        </div>
                        <div>
                          <CardTitle className="text-sm">{expert.name}</CardTitle>
                          <CardDescription className="text-xs">{expert.shortTitle}</CardDescription>
                        </div>
                      </div>
                      <ReadButton
                        text={sample}
                        label={expert.name}
                        expertId={expert.id}
                        actionLabel="Speak"
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-3">
                    <SelectField
                      id={`${expert.id}-voice`}
                      label="Voice"
                      value={cfg.voiceId}
                      onChange={(v) => setExpertVoice(expert.id, { voiceId: v })}
                    >
                      {houseVoices.length ? (
                        <optgroup label="Christman-Sound">
                          {houseVoices.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </optgroup>
                      ) : null}
                      <optgroup label="xAI">
                        {TTS_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} — {v.tone}
                          </option>
                        ))}
                      </optgroup>
                    </SelectField>
                    <SelectField
                      id={`${expert.id}-lang`}
                      label="Language"
                      value={cfg.language}
                      onChange={(v) => setExpertVoice(expert.id, { language: v })}
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </SelectField>
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`${expert.id}-custom`}
                        className="text-xs font-medium text-fg-muted"
                      >
                        Custom voice ID
                      </label>
                      <Input
                        id={`${expert.id}-custom`}
                        value={cfg.customVoiceId ?? ""}
                        onChange={(e) =>
                          setExpertVoice(expert.id, { customVoiceId: e.target.value })
                        }
                        placeholder="your TTS voice id"
                        className="min-h-11"
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </AthanorShell>
  );
}
