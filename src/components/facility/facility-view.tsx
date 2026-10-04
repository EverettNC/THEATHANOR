import { useEffect, useRef } from "react";
import type { FacilityHandle } from "@/lib/facility/scene";

export function FacilityView({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (beingId: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = useRef<FacilityHandle | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    void import("@/lib/facility/scene").then(({ mount }) => {
      if (cancelled || !ref.current) return;
      handle.current = mount(ref.current, (id) => onSelectRef.current(id));
    });
    return () => {
      cancelled = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, []);

  useEffect(() => {
    handle.current?.select(selectedId);
  }, [selectedId]);

  return <div ref={ref} className="relative h-full w-full bg-bg" />;
}
