/** One conductor. Three doors. Order is law. */

export const LAB_DOORS = [
  {
    id: "central",
    to: "/" as const,
    title: "Central Lab",
    role: "Doctor",
    body: "Product Lab. Research. Live NVIDIA brains. This Mac.",
  },
  {
    id: "without-regret",
    to: "/without-regret" as const,
    title: "Without Regret",
    role: "Private office",
    body: "Coupon, sheath, QEJC. Everett’s desk. A division of Athanor — not a guest.",
  },
  {
    id: "floor",
    to: "/floor" as const,
    title: "The Floor",
    role: "Sponsored startups",
    body: "Startups only. Not the private office. Do not put that name on Without Regret.",
  },
] as const;

export type LabDoorId = (typeof LAB_DOORS)[number]["id"];
