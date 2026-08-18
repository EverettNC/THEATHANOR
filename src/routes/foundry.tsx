import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { StudioShell } from "@/components/studio/shell";
import { BayCommand } from "@/components/studio/bay-command";
import { BayVoice } from "@/components/studio/bay-voice";
import { BaySound } from "@/components/studio/bay-sound";
import { BayImage } from "@/components/studio/bay-image";
import { BayVideo } from "@/components/studio/bay-video";
import { BayPipeline } from "@/components/studio/bay-pipeline";
import { BayLibrary } from "@/components/studio/bay-library";
import { BayEditor } from "@/components/studio/bay-editor";
import { BayStoryboard } from "@/components/studio/bay-storyboard";
import { BayCoach } from "@/components/studio/coach";
import { useStudio } from "@/lib/studio/store";
import { useEffect } from "react";

export const Route = createFileRoute("/foundry")({
  ...pageHead("Foundry"),
  component: FoundryPage,
});

function FoundryPage() {
  const bay = useStudio((s) => s.bay);
  const setBay = useStudio((s) => s.setBay);

  // Foundry is production tooling — keep sheath exclusive deck on /sheath
  useEffect(() => {
    if (bay === "sheath") setBay("command");
  }, [bay, setBay]);

  return (
    <div className="min-h-dvh">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-teal/25 bg-teal-dim/30 px-4 py-2 text-center text-[11px] text-fg-2">
        <span>
          <strong className="text-teal">Foundry</strong> · Athanor door into production · tied to{" "}
          <strong className="text-teal">CHRISTMAN_STUDIO_PRO</strong>
        </span>
        <a
          href="http://127.0.0.1:8090/"
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-teal/40 bg-void/50 px-2.5 py-0.5 font-semibold text-teal hover:border-teal hover:bg-teal-dim/50"
        >
          Open Studio Pro :8090 →
        </a>
        <span className="text-fg-subtle">Sheath product deck stays exclusive on /sheath</span>
      </div>
      <StudioShell>
        <BayCoach />
        {bay === "command" && <BayCommand />}
        {bay === "voice" && <BayVoice />}
        {bay === "sound" && <BaySound />}
        {bay === "image" && <BayImage />}
        {bay === "video" && <BayVideo />}
        {bay === "storyboard" && <BayStoryboard />}
        {bay === "editor" && <BayEditor />}
        {bay === "pipeline" && <BayPipeline />}
        {bay === "library" && <BayLibrary />}
      </StudioShell>
    </div>
  );
}
