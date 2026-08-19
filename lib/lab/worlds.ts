/** Compound names. Do not collide. */

export const WORLDS = [
  {
    id: "central",
    name: "Central Lab",
    job: "THE ATHANOR. Doctor. Live brains. NVIDIA Super is already up on Everett's box.",
    here: false,
  },
  {
    id: "office",
    name: "Without Regret",
    job: "Private office. This desk. Coupon, sheath, QEJC. Not a startup floor.",
    here: true,
  },
  {
    id: "the-floor",
    name: "The Floor",
    job: "Sponsored startups. Not this office. Do not call the private team The Floor.",
    here: false,
  },
] as const;
