import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { listenSupported, startListening } from "@/lib/speech/listen";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function TalkMic({
  onHeard,
  language = "en-US",
  label = "Talk",
  size = "lg",
  className,
}: {
  onHeard: (text: string) => void;
  language?: string;
  label?: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const [live, setLive] = useState(false);
  const stopRef = useRef<null | (() => void)>(null);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const toggle = () => {
    if (live) {
      stopRef.current?.();
      stopRef.current = null;
      setLive(false);
      return;
    }
    if (!listenSupported()) {
      toast.error("Talk needs Chrome speech recognition.");
      return;
    }
    setLive(true);
    stopRef.current = startListening({
      lang: language,
      onPartial: () => undefined,
      onFinal: (text) => {
        onHeard(text);
      },
      onEnd: () => {
        setLive(false);
        stopRef.current = null;
      },
      onError: (msg) => {
        toast.error(msg);
      },
    });
  };

  return (
    <Button
      type="button"
      size={size}
      variant={live ? "accent" : "secondary"}
      className={className}
      aria-pressed={live}
      aria-label={live ? "Stop talking" : "Talk — speech to text"}
      onClick={toggle}
    >
      {live ? (
        <>
          <Square className="h-4 w-4" />
          Listening
        </>
      ) : listenSupported() ? (
        <>
          <Mic className="h-4 w-4" />
          {label}
        </>
      ) : (
        <>
          <Loader2 className="h-4 w-4" />
          No mic
        </>
      )}
    </Button>
  );
}
