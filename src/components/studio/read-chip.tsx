import { speak } from "@/lib/studio/tts";
import { Volume2 } from "lucide-react";
import { toast } from "sonner";

/** Small inline Read chip for section headers — no circular imports */
export function ReadChip({
  getText,
  label = "Read",
}: {
  getText: () => string;
  label?: string;
}) {
  return (
    <button
      type="button"
      data-read-skip
      onClick={() => {
        const t = getText().trim();
        if (!t) {
          toast.message("Nothing to read here");
          return;
        }
        speak(t);
      }}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-teal/30 bg-teal-dim/50 px-3 text-xs font-bold uppercase tracking-wider text-teal transition hover:bg-teal hover:text-void"
      aria-label={label}
    >
      <Volume2 className="size-3.5" />
      {label}
    </button>
  );
}
