import { createFileRoute } from "@tanstack/react-router";
import { AthanorShell } from "@/components/athanor/shell";
import { CompoundHome } from "@/components/athanor/compound-home";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <AthanorShell>
      <CompoundHome />
    </AthanorShell>
  );
}
