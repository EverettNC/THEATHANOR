/** Owner-stated first plates. Schematics, not measured first articles. INTERNAL. */

export const FIRST_DRAWING = {
  id: "drawing-001",
  title: "Stardust Micro-Node Matrix",
  subtitle: "First ever drawing — limb & torso cross-section",
  src: "/stardust/drawing-001-limb-matrix.jpg",
  captured: "2026-08-18",
  status: "INTERNAL · first plate · not a coupon",
} as const;

export const SHEATH_PLATE = {
  id: "sheath-liner",
  title: "The Sheath",
  subtitle: "Protective layer. Intelligence lives inside. No direct contact with the body. Sound is the mechanism.",
  src: "/stardust/sheath-liner.jpg",
  status: "INTERNAL · sheath plate · not a coupon",
} as const;

export const RELATED_PLATES = [
  {
    id: "drawing-body",
    title: "Full chassis plate",
    src: "/stardust/drawing-body-plate.jpg",
    note: "Lattice sits on the heat path. Hollows charge nodes and QEJC. Sheath runs the body. Printed counts are not K.",
  },
  {
    id: "lab-46",
    title: "Lab #46 — locked path",
    src: "/stardust/lab-46-locked-path.jpg",
    note: "USE THIS. McKibben + local compressors + fail-closed. QEJC lives here.",
  },
] as const;
