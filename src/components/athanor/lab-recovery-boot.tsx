import { useEffect, useRef } from "react";
import { bootstrapLabRecovery } from "@/lib/lab/bootstrap-recovery";
import { toast } from "sonner";

/**
 * Client-only: merge shipped recovery JSON + IndexedDB vault after stores hydrate.
 * Never shrinks trail/notebook.
 */
export function LabRecoveryBoot() {
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const t = window.setTimeout(() => {
      void bootstrapLabRecovery()
        .then((r) => {
          if (!r.ran) return;
          // Only toast when we actually grew data
          if (r.runs > 0 || r.notes > 0) {
            console.info("[recovery]", r);
          }
        })
        .catch((e) => {
          console.warn("[recovery] bootstrap failed", e);
          toast.message("Lab recovery bootstrap skipped");
        });
    }, 400); // after zustand persist rehydrate
    return () => window.clearTimeout(t);
  }, []);

  return null;
}
