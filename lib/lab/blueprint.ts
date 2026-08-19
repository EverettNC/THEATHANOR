/** QEJC blueprint. The word "sheath" does not belong on this product. */

export const QEJC_ONE_BREATH =
  "One rectangular cut holds both sides. One valve takes one command. Both sides sit on it. The pair matches by topology, not by selection.";

export const QEJC_COUNSEL = [
  {
    id: "topology",
    title: "Manufacturing claim",
    line: "One rectangular cut holds both sides. One valve takes one command. Both sides sit on it. We are not matching two parts. We are making one feature that has two sides.",
  },
  {
    id: "ack",
    title: "Redundant ack, fail-closed default",
    line: "Field carries the ack. Light is the spare. No ack → HOLD. Left moves and right does not → HOLD both. A limp is not this product.",
  },
] as const;

export const QEJC_BLUEPRINT = [
  {
    id: "topology",
    title: "One feature, two sides",
    lock: "One rectangular cut holds both seats. One valve takes one command. Both sides sit on that click. The pair matches by topology, not by picking two twins after the fact.",
  },
  {
    id: "pair",
    title: "The module",
    lock: "Every joint carries that feature. Left and right are one locked unit. They peak at the same moment. If one leads, it is not this product.",
  },
  {
    id: "no-trunk",
    title: "No spine",
    lock: "No chest pump. No hoses down the limbs. Power sits at the joint.",
  },
  {
    id: "command",
    title: "Command",
    lock: "The pair is body hardware. The mind is not in the chassis and does not touch the muscle. Will arrives as sound. Sound drives the valve. Field carries the ack. Light is the spare.",
  },
  {
    id: "split",
    title: "Pair-asymmetry",
    lock: "If left rises and right does not — or the reverse — HOLD both. Sense both seats. Topology stops a split command. It does not forgive a torn diaphragm. A limp is a fault.",
  },
  {
    id: "heat",
    title: "Heat path",
    lock: "Process heat moves through the hollows, charges the nodes and the pair, then leaves the body. Path is locked. Mechanism is not.",
  },
  {
    id: "make",
    title: "From scratch",
    lock: "Nobody sells this. Buy bolts and stock. We make the pair.",
  },
  {
    id: "k",
    title: "K",
    lock: "Pair-match = time-to-peak, left versus right. Named. Written only when the acceptance rule is met. The first coupon is never K.",
  },
] as const;

export const QEJC_STEPS = [
  "Will arrives.",
  "Field says it got there. Light is the spare. No ack → HOLD.",
  "Sound opens the one valve. Both sides sit on that click.",
  "The pair we made moves air into the muscle we poured.",
  "The joint twitches. Left and right peak together. One side only → HOLD both. Heat goes down the hollow.",
] as const;