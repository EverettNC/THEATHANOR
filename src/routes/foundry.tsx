import { createFileRoute } from "@tanstack/react-router";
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

export const Route = createFileRoute("/foundry")({ component: FoundryPage });

function FoundryPage() {
  const bay = useStudio((s) => s.bay);
  const setBay = useStudio((s) => s.setBay);

  // Foundry is production tooling — keep sheath exclusive deck on /sheath
  useEffect(() => {
    if (bay === "sheath") setBay("command");
  }, [bay, setBay]);

  return (
    <div className="min-h-dvh">
      <div className="border-b border-line bg-void/90 px-4 py-2 text-center text-[11px] text-fg-subtle">
        Foundry · secondary production engines · primary product is THE ATHANOR compound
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
