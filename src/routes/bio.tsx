import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { BioFloor } from "@/components/bio/bio-floor";

export const Route = createFileRoute("/bio")({
  ...pageHead("Biological Testing"),
  component: BioPage,
});

function BioPage() {
  return (
    <AthanorShell>
      <BioFloor />
    </AthanorShell>
  );
}
