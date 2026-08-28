import { LabRecoveryBoot } from "@/components/athanor/lab-recovery-boot";
import { useAutoCrew } from "@/lib/lab/use-auto-crew";
import { useCrewStatus } from "@/lib/lab/crew-status";

function deskLabel(desk: "central" | "without-regret") {
  return desk === "central" ? "Central Lab" : "Without Regret";
}

export function CrewDuty() {
  useAutoCrew();
  const last = useCrewStatus((s) => s.last);
  const error = useCrewStatus((s) => s.error);

  return (
    <>
      <LabRecoveryBoot />
      <p
        className="border-b border-teal/25 bg-teal/10 px-4 py-2 text-xs leading-relaxed text-teal md:px-8"
        role="status"
      >
        {error ? (
          <span className="text-amber">Duty error · {error}</span>
        ) : last ? (
          <>
            On duty · {deskLabel(last.desk)} · {last.label} · {last.percent}%{" "}
            {last.underBar ? "· under 95" : "· at bar"} · {last.options} options
          </>
        ) : (
          "On duty · testers picking the next product"
        )}
      </p>
    </>
  );
}