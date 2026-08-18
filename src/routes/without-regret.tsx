import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { WithoutRegretDesk } from "@/components/athanor/without-regret-desk";

export const Route = createFileRoute("/without-regret")({
  ...pageHead("Without Regret"),
  component: WithoutRegretOffice,
});

function WithoutRegretOffice() {
  return (
    <AthanorShell>
      <WithoutRegretDesk />
    </AthanorShell>
  );
}
