/** Who sits in each conductor lane. First article only. */

export const LANE_SEATS = [
  {
    id: "lane-1",
    door: "Build",
    model: "Nemotron 3 Super",
    who: ["Forge", "Rina Okonkwo", "Kai Nakamura"],
    jobs: ["Forge — next physical step", "Rina — machine the pocket and the valve", "Kai — pour both diaphragms, same shot"],
    job: "The coupon. Cut stock. Cut the one pocket. Pour both seats. Cut the fail-closed valve. Click. Not a torso.",
  },
  {
    id: "lane-2",
    door: "Law",
    model: "Nemotron 3 Ultra",
    who: ["Vesper", "Amir Hassan", "Elena Voss"],
    jobs: ["Vesper — what is true and what is next", "Amir — sound click, fail-closed, pair-asymmetry HOLD", "Elena — one cut, two sides, the joint does not limp"],
    job: "Control law. One valve. Both sides. Left-only is HOLD both. K stays empty until two coupons overlap.",
  },
  {
    id: "lane-3",
    door: "Record",
    model: "Llama 3.3 70B (NIM)",
    who: ["Quill", "Canon", "Warden"],
    jobs: ["Quill — write the traveler as it happens", "Canon — what is filed vs talk", "Warden — who worked in the last two hours"],
    job: "File every station. Do not burn Super or Ultra on the ledger.",
  },
] as const;

export const LANE_OFF = [
  "Mara Chen — AI stack. Not this coupon.",
  "Sophia Park — perception. Not this coupon.",
  "Leo Brandt — on call for the muscle pour if Kai needs a second pair of hands.",
  "Felix Ortega — on call if the click needs a local circuit. Not a lane.",
] as const;
