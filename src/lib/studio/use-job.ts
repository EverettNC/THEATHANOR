import { useCallback, useRef, useState } from "react";
import {
  remoteLogsToLines,
  startJob,
  waitForJob,
  type RemoteJob,
} from "./bridge";
import type { LogLine } from "./types";
import { useStudio } from "./store";

export function useStudioJob() {
  const connection = useStudio((s) => s.connection);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [mode, setMode] = useState<"online" | "preview" | "offline" | null>(null);
  const abortRef = useRef(false);

  const reset = useCallback(() => {
    setLogs([]);
    setProgress(0);
    setMode(null);
    abortRef.current = false;
  }, []);

  const run = useCallback(
    async (
      kind: "image" | "video" | "voice" | "sound",
      payload: Record<string, unknown>,
    ): Promise<RemoteJob> => {
      setBusy(true);
      reset();
      try {
        const { jobId } = await startJob(kind, payload, connection);
        setLogs([{ t: Date.now(), k: "sys", s: `Job ${jobId} queued` }]);
        const job = await waitForJob(jobId, (j) => {
          setProgress(j.progress);
          setMode(j.mode);
          setLogs(remoteLogsToLines(j.logs));
        });
        setProgress(100);
        setMode(job.mode);
        setLogs(remoteLogsToLines(job.logs));
        return job;
      } finally {
        setBusy(false);
      }
    },
    [connection, reset],
  );

  return { busy, progress, logs, mode, run, reset, setLogs };
}
