import type { ExpertId } from "@/lib/research/experts";

/** Lab method: name the problem, show the research, give three cures. No watchdog talk. */

export const SIGNAL_MIX = {
  owner:
    "Sound is the effector of movement. Magnetic resonance is in the mix. As many channels as reliability needs.",
  rule: "Point the problem. Show the research. Give three plausible cures. No complaint without a path.",
} as const;

export interface BounceIdea {
  id: string;
  who: string;
  role: string;
  expertId?: ExpertId;
  problem: string;
  research: string;
  cures: [string, string, string];
}

export const FLOOR_IDEAS: BounceIdea[] = [
  {
    id: "amir",
    who: "Amir Hassan",
    role: "Controls",
    expertId: "amir",
    problem:
      "If sound both moves the limb and carries the will, the act of moving is noise on the line. The loop fights itself.",
    research:
      "Main lab already named the triad in ENGINEERING_CANON_2026-08-06: optical (PMMA), magnetic (Litz), acoustic (PVDF). Dual-actuator vibro-acoustic work exists because one radiator cannot command and shove at once.",
    cures: [
      "Use the triad the main lab already wrote: sound (PVDF) moves, MR (Litz) talks, light (PMMA) is the spare ack. Do not invent a fourth physics first.",
      "Sound moves only. MR is the comms/sync channel. Voting: if ack is missing, fail-closed (already Lab #46).",
      "Time-division: freeze actuation for a short listen window, send will, resume. Ugly, but it is a known half-duplex cure.",
    ],
  },
  {
    id: "mara",
    who: "Mara Chen",
    role: "AI Systems",
    expertId: "mara",
    problem:
      "Reliability is not a vibe. We need the body to HOLD if one channel dies — without opening the sheath to the brain.",
    research:
      "Redundant buses (dual CAN / triple IMU voting) survive a dead lane by majority and a safe default. Active structural-acoustic control uses a separate error sensor so the plant is never trusted as its own proof.",
    cures: [
      "Two channels always on: sound + MR. Either ack is enough to keep moving; both missing = HOLD.",
      "Three channels (sound / MR / a third spare — capacitive residual already in the lattice). Two-of-three to move.",
      "One live channel plus a watchdog tone from the sheath. Tone drops → fail-closed, no debate.",
    ],
  },
  {
    id: "elena",
    who: "Elena Voss",
    role: "Mechanics",
    expertId: "elena",
    problem:
      "Hollows already carry heat. If they also carry tone, joints become filters and a bent elbow can swallow the command.",
    research:
      "Waveguides change cutoff when geometry changes. Tunable acoustic panels (piezo, ~tens of Hz class in published work) exist because a fixed cavity is a bad channel under motion. McKibben papers treat the braid as a pressure plant, not a horn.",
    cures: [
      "Use the hollows as the acoustic waveguide on purpose; put repeaters (small piezo) at each joint so a bend cannot kill the line.",
      "Keep heat in the hollows. Run sound in the sheath wall (surface wave / SAW-style path) so a flexing joint does not retune the pipe.",
      "Local effector: sheath talks to the nearest QEJC only. No body-length tone. Decentralized already — stop hauling one wave across the torso.",
    ],
  },
  {
    id: "felix",
    who: "Felix Ortega",
    role: "Electronics",
    expertId: "felix",
    problem:
      "A Faraday cage kills MR. An acoustic window leaks MR. One liner asked to be both will do neither well.",
    research:
      "Switchable MXene Faraday films can pass or block X-band with under a volt, hundreds of cycles in published tests. Magnetoelectric laminates (piezo + magnetostrictive, Terfenol/PZT class) convert field to strain without a coil farm. Those are real stacks — not a part number we will fake.",
    cures: [
      "Patterned liner: mesh dense over QEJC drivers, open acoustic windows only where the piezo sits.",
      "Switchable shield (MXene-class film): closed while listening on MR, cracked open for a sound pulse. Sheath still between brain and body.",
      "Magnetoelectric laminate as the coupler — field in, strain out — so we do not need a hole in the cage to talk.",
    ],
  },
  {
    id: "sophia",
    who: "Sophia Park",
    role: "Perception",
    expertId: "sophia",
    problem:
      "We cannot call a signal reliable if we cannot hear that the will arrived — without opening the sheath.",
    research:
      "Transparent CNT thin-film speakers that also work as microphones exist. Self-sensing McKibben (dielectric elastomer skins) already reads its own strain. SAW magnetic sensors on flex substrates are in the literature.",
    cures: [
      "Each command is a tone; the node answers with a short echo. No echo, no move.",
      "MR tick as the ack. Sound is the effector. Two physics, one handshake.",
      "Self-sense the McKibben (dielectric skin already studied). If strain does not match the will, HOLD and retry.",
    ],
  },
  {
    id: "kai",
    who: "Kai Nakamura",
    role: "Plastics",
    expertId: "kai",
    problem:
      "A sheath wall that is piezo + magnetostrictive + flex + heat will delaminate. Dual stacks fail at the glue line first.",
    research:
      "Published piezo/magnetostrictive laminates work as rigid or semi-rigid plates (push-pull Terfenol-PZT). They are not proven as a living, flexing, heat-carrying skin. Soft TPU/silicone and brittle ceramic do not share a strain budget.",
    cures: [
      "Islands, not a full-skin laminate: small rigid ME coupons in a soft matrix (like tiles in grout).",
      "Two walls: inner acoustic (elastomer + piezo), outer MR (thin magnetostrictive foil). Shear lives in a gel interlayer — pollen/gel path we already own.",
      "Don’t laminate. Discrete drivers bonded at node sites only. Less poetry, fewer peel failures.",
    ],
  },
  {
    id: "leo",
    who: "Leo Brandt",
    role: "Soft Robotics",
    expertId: "leo",
    problem:
      "McKibben is a lousy speaker and a lousy coil. If sound is the effector, the coupling from sheath to muscle is the invention.",
    research:
      "Dielectric-elastomer McKibbens exist (contractile DE + braid). Electro-pneumatic DE actuators with fiber jamming are published. Hydrogel / ionic speakers and soft horns exist; they are weak, but they couple into wet/soft media better than a hard piezo puck.",
    cures: [
      "Gel/pollen pad between sheath and braid — acoustic impedance match. Soft horn, not a metal disk.",
      "Make the braid the transducer: DE skin on the McKibben so the muscle itself is the speaker/sensor.",
      "Don’t drive the muscle with sound pressure. Drive the local QEJC valve with sound; air still moves the braid. Effector = sound, plant = pneumatics we already locked.",
    ],
  },
  {
    id: "rina",
    who: "Rina Okonkwo",
    role: "Manufacturing",
    expertId: "rina",
    problem:
      "Two physics in one liner is two process stacks. If we tool both now we will scrap both.",
    research:
      "Make/buy is how every mixed transducer product survives: buy piezo dies and magnetostrictive foils, overmold the soft jacket. First-article on a coupon, not a torso. Lab #46 already locked McKibben A20–30 + local compressors.",
    cures: [
      "Buy transducers. Overmold our jacket. Coupon: one acoustic driver, one MR couple, one dummy QEJC, one fail-closed valve.",
      "Print or mold only the soft path (gel, hollow, jacket). Leave islands as purchased tiles we can swap.",
      "Serial: prove Leo’s third cure first (sound → valve → air → muscle). Add MR comms on a second coupon. Don’t parallel-tool.",
    ],
  },
  {
    id: "forge",
    who: "Forge",
    role: "Build · private team",
    problem: "A torso is the wrong next object. We will learn nothing and break everything.",
    research:
      "Every stack above converges on a coupon: wall + hollow + one QEJC + one ack. That is how piezo laminates and McKibben papers are actually proven — small, instrumented, repeatable.",
    cures: [
      "Build the two-channel coupon first. Sound in, valve click, air twitch, MR ack.",
      "If coupling is the risk, build Leo’s gel pad as the only variable on that coupon.",
      "If the cage is the risk, build Felix’s patterned liner as the only variable. One fork per coupon.",
    ],
  },
];

/** Bounces written after reading Drawing 001. Not generic. */
export const PLATE_IDEAS: BounceIdea[] = [
  {
    id: "elena-plate",
    who: "Elena Voss",
    role: "Mechanics",
    expertId: "elena",
    problem:
      "Drawing 001 has two different voids: a circular through-bore and a rectangular slot. If heat charges QEJC, which void is the heat path and which is the pair?",
    research:
      "Aerospace honeycomb (Nomex / aluminum sandwich) keeps cells for stiffness and uses a dedicated bore for fluid. Mixing both jobs in one cell field dumps heat into the skin. The plate already drew two chambers. That is the fork.",
    cures: [
      "Circular bore = heat and charge path. Rectangular slot = pair pocket. Do not mix.",
      "All honeycomb cells are the heat path. The circular bore is a through-joint pass. The slot is a node pocket only.",
      "Trace both voids as heat. Service and the pair ride on the gold facing. One physics per void.",
    ],
  },
  {
    id: "kai-plate",
    who: "Kai Nakamura",
    role: "Plastics",
    expertId: "kai",
    problem:
      "Black plate + gold facing + orange honeycomb is three materials. Peel will start at the gold-honeycomb line under heat cycle.",
    research:
      "Honeycomb sandwich panels fail at the skin-core adhesive first, not the core. Heat cycling makes that worse. A full-face foil is a peel plane the length of the limb.",
    cures: [
      "Gold facing is a deposited film, not a foil we glue. No peel plane.",
      "Gold is a discrete bus bar laid in a slot. Honeycomb bonds to the black plate only.",
      "Tile the honeycomb as islands so a peel cannot run the whole limb.",
    ],
  },
  {
    id: "leo-plate",
    who: "Leo Brandt",
    role: "Soft Robotics",
    expertId: "leo",
    problem:
      "QEJC is not drawn on this plate. The pair has no pocket. We will cut a hole later and regret it.",
    research:
      "McKibben needs a straight run and a reaction wall. A mini-diaphragm needs a hard mount. Neither lives inside a honeycomb cell. Lab #46 already locked those two classes.",
    cures: [
      "Rectangular slot is the pair pocket. Circular bore stays heat-only. Working pick.",
      "Pair mounts on the black plate, outside the honeycomb, feeding the McKibben along the limb.",
      "Pair sits at the gold joint node on the full-body plate, not in this wall section. Wall is only heat and lattice.",
    ],
  },
  {
    id: "forge-plate",
    who: "Forge",
    role: "Build · private team",
    problem: "The next object has to come off this plate, not off a paragraph.",
    research:
      "The plate already shows the coupon: black wall, gold facing, honeycomb strip, one circular hollow, one rectangular pocket. That is enough geometry to cut a first article without inventing a size.",
    cures: [
      "Cut that coupon. Dummy pair in the rectangular pocket. Heat dye in the circular bore. No torso.",
      "If the pocket is wrong, the next coupon moves the pair to the black plate. One change.",
      "If the bore is wrong, the next coupon treats cells as the heat path. One change.",
    ],
  },
];
