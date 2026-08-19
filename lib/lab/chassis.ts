/** Stardust chassis — owner-stated architecture. INTERNAL. Not measured. */

export const CHASSIS_LAW = {
  publicShare: "locked" as const,
  noInventedNumbers: true,
  sheathProtectsBrain: true,
  brainInsideSheath: true,
  controlBySound: true,
  noCentralTrunk: true,
} as const;

export const CHASSIS_POINTS = [
  {
    id: "sheath",
    title: "Sheath protects the brain",
    body: "The intelligence lives inside the sheath. The sheath is the protective layer. It stops any direct contact between that brain and the robotic body.",
  },
  {
    id: "sound",
    title: "Sound is the mechanism",
    body: "Owner belief: sound is the effector of movement. Magnetic resonance is in the mix. Use as many channels as it takes for the signal to be reliable. Team must bounce — not applaud. No Hz, no Tesla invented.",
  },
  {
    id: "free",
    title: "That is why it is decentralized",
    body: "The sheath is the key. No single origin in the chassis. Free-floating humanoid. Matrix has no trunk because the mind is not in the body.",
  },
  {
    id: "lattice",
    title: "Lattice is the heat path",
    body: "On the full-body plate the micro-node lattice sits where heat leaves. Structure is the radiator. Nodes live in that path.",
  },
  {
    id: "hollows",
    title: "Hollow chambers",
    body: "Process heat moves through hollows: charge the nodes, charge QEJC, leave the body. No central dump.",
  },
  {
    id: "qejc",
    title: "QEJC is in the body, not the mind",
    body: "The pair is hardware in the chassis. The brain does not touch it. Sheath in between. Sound tells the pair. Heat feeds it. A→Z we still own the compressor.",
  },
] as const;
