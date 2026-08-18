import { createFileRoute } from "@tanstack/react-router";
import { AthanorShell } from "@/components/athanor/shell";
import { CompoundHome } from "@/components/athanor/compound-home";
import { pageHead } from "@/lib/athanor/page-title";

export const Route = createFileRoute("/")({ ...pageHead("Central Lab"), component: Home });

function Home() {
  return (
    <AthanorShell>
      <CompoundHome />
    </AthanorShell>
  );
}
