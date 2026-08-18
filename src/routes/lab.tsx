import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { ProductLabDesk } from "@/components/athanor/product-lab-desk";

export const Route = createFileRoute("/lab")({
  ...pageHead("Product Lab"),
  component: ProductLabPage,
});

function ProductLabPage() {
  return (
    <AthanorShell>
      <ProductLabDesk />
    </AthanorShell>
  );
}
