import { useEffect, useRef, useState } from "react";
import { Radio, RefreshCw } from "lucide-react";
import type { SoundDiscovery } from "@/lib/sound/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const LAST_KEY = "athanor-sound-options-fp";

function fingerprint(d: SoundDiscovery): string {
  return [
    d.root ?? "",
    d.engines.filter((e) => e.ready).map((e) => e.id).join(","),
    d.beings.join(","),
    String(d.counts.macosVoices),
    String(d.counts.wavs),
  ].join("|");
}

export function useSoundDiscovery(autoMs = 90_000) {
  const [scan, setScan] = useState<SoundDiscovery | null>(null);
  const [busy, setBusy] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const lastFp = useRef<string | null>(
    typeof window === "undefined" ? null : localStorage.getItem(LAST_KEY),
  );

  const search = async (silent = false) => {
    setBusy(true);
    try {
      const res = await fetch("/api/studio/sound-discover");
      if (!res.ok) throw new Error(`Search failed (${res.status})`);
      const next = (await res.json()) as SoundDiscovery;
      const fp = fingerprint(next);
      if (lastFp.current && lastFp.current !== fp) {
        const added =
          next.counts.macosVoices +
          next.counts.wavs +
          next.counts.enginesReady -
          (lastFp.current.split("|")[3] ? Number(lastFp.current.split("|")[3]) : 0);
        setNewCount((n) => n + Math.max(1, added));
        if (!silent) toast.message("Christman-Sound found new options.");
      }
      lastFp.current = fp;
      try {
        localStorage.setItem(LAST_KEY, fp);
      } catch {
        /* ignore */
      }
      setScan(next);
    } catch (e) {
      if (!silent) toast.error(e instanceof Error ? e.message : "Search failed");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void search(true);
    const id = window.setInterval(() => void search(true), autoMs);
    return () => window.clearInterval(id);
  }, [autoMs]);

  return { scan, busy, newCount, search };
}

export function SoundOptionsPanel({
  onScan,
}: {
  onScan?: (scan: SoundDiscovery) => void;
}) {
  const { scan, busy, newCount, search } = useSoundDiscovery();
  useEffect(() => {
    if (scan) onScan?.(scan);
  }, [scan, onScan]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-fg">Christman-Sound</p>
          <p className="text-xs text-fg-subtle">
            {scan?.root ? `Mounted · ${scan.root}` : "Searching the house clone…"}
            {scan ? ` · ${scan.durationMs}ms` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {newCount > 0 ? (
            <Badge variant="accent">{newCount} new</Badge>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void search(false)}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            {busy ? "Searching…" : "Search again"}
          </Button>
        </div>
      </div>
      {scan ? (
        <>
          <p className="text-xs text-fg-muted">
            SPEAK {scan.speakWorks ? "can talk" : "is dark"} · {scan.counts.enginesReady}/
            {scan.counts.engines} engines · {scan.counts.beings} house plates ·{" "}
            {scan.counts.wavs} wavs. Apple say is not listed as a house voice.
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {scan.engines.map((e) => (
              <li
                key={e.id}
                className={`rounded-full border px-2 py-0.5 text-[11px] ${
                  e.ready
                    ? "border-teal/40 text-teal"
                    : "border-line text-fg-subtle"
                }`}
                title={e.detail}
              >
                {e.label}
                {e.ready ? "" : " · dark"}
              </li>
            ))}
          </ul>
          {scan.beings.length ? (
            <p className="text-xs text-fg-2">
              <Radio className="mr-1 inline h-3 w-3" />
              Beings on disk: {scan.beings.join(" · ")}
            </p>
          ) : (
            <p className="text-xs text-fg-subtle">
              No being plates found yet. Drop a reference WAV into ~/.christman_ai/voice_profiles.
            </p>
          )}
        </>
      ) : (
        <p className="text-xs text-fg-subtle">Searching for engines and new voices…</p>
      )}
    </div>
  );
}

const MALE_BEINGS = new Set(["brockston", "daniel", "cletus", "derek"]);
const FEMALE_BEINGS = new Set(["eve", "ara", "luna", "sal", "seraphina", "penny"]);

export function discoveredVoiceChoices(scan: SoundDiscovery | null): { id: string; label: string }[] {
  if (!scan) return [];
  const out: { id: string; label: string }[] = [];
  const males = scan.beings.filter((b) => MALE_BEINGS.has(b.toLowerCase()));
  const females = scan.beings.filter((b) => FEMALE_BEINGS.has(b.toLowerCase()));
  const rest = scan.beings.filter(
    (b) => !MALE_BEINGS.has(b.toLowerCase()) && !FEMALE_BEINGS.has(b.toLowerCase()),
  );
  for (const b of males) out.push({ id: `being:${b}`, label: `Male · ${b}` });
  for (const b of females) out.push({ id: `being:${b}`, label: `Female · ${b}` });
  for (const b of rest) out.push({ id: `being:${b}`, label: `Christman · ${b}` });
  return out;
}
