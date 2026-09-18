import { LabBreakdown } from "@/components/athanor/lab-breakdown";
import { OfficeLink } from "@/components/athanor/office-link";
import { ProductLabDesk } from "@/components/athanor/product-lab-desk";

export function CompoundHome() {
  return (
    <div className="space-y-8">
      <LabBreakdown here="central" />
      <OfficeLink />
      <ProductLabDesk central />
    </div>
  );
}
