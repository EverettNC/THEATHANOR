import type { Product, TestKind, TestResult, TestStatus } from "./products";

export const QEJC_SKU = "QEJC-01";

/** Everett's law — 2026-08-18. Do not soften. */
export const QEJC_LAW = {
  publicShare: "locked" as const,
  noInventedNumbers: true,
  seenByOwner: true,
  buildOurselves: true,
  noVendorProduct: true,
  buyOnly: "Bolts, screws, stock plate, tube, raw elastomer, raw metal. Not the pair.",
  releaseWhen:
    "Public only after solid, testable, repeatable numbers exist. Not before.",
};

export const QEJC_SPINE: { id: string; title: string; we: string }[] = [
  { id: "A", title: "The pair he saw", we: "Lived truth. Start here. Do not talk over it." },
  { id: "B", title: "Write the pair", we: "What is under pressure. What stays matched. No vendor story." },
  { id: "C", title: "Body", we: "We make the local mini-diaphragm. Class is a shape, not a catalog." },
  { id: "D", title: "Volume", we: "We make the McKibben. A20–A30 is the Shore band we pour." },
  { id: "E", title: "Seals", we: "We make the stack that holds under this pressure." },
  { id: "F", title: "Valve", we: "We make the PWM proportional fail-closed valve. No vendor QEJC valve." },
  { id: "G", title: "Drive & sense", we: "Sound drives the valve. Field acks. Light is spare." },
  { id: "H", title: "Pair channel", we: "Per-joint pair. No central trunk. Drawing 001." },
  { id: "S", title: "Sheath", we: "Protects the brain. Intelligence inside. No contact with the body. Sound is how it speaks." },
  { id: "T", title: "Hollows / heat", we: "Process heat through the structure: charge nodes, charge QEJC, leave the body." },
  { id: "I", title: "Joint mount", we: "We make the load path into the limb." },
  { id: "J", title: "Fixture", we: "We make the bench that can run it again." },
  { id: "K", title: "Repeat", we: "Internal numbers. Testable. Repeatable. Still not public." },
  { id: "Z", title: "Then tell", we: "Only after K. Not a day sooner." },
];

export const QEJC_SPEC: Omit<Product, "id" | "createdAt" | "updatedAt"> = {
  name: "Quantum Entangled Joint Compressors",
  sku: QEJC_SKU,
  category: "joint-compressor",
  wing: "test",
  description:
    "Paired joint compressors in the body. Brand new duty. No vendor sells this. We make the pair from scratch. Bolts and stock only. The brain is inside the sheath. Control is sound. Heat in the hollows charges nodes and QEJC. No invented numbers. No public share until it repeats.",
  materials: [
    "we make the mini-diaphragm body",
    "we pour the McKibben A20–A30",
    "we make the PWM fail-closed valve",
    "buy: bolts, screws, stock",
  ],
  targetUse:
    "Joint muscle — paired compressors. What Everett saw, made by us, measured by us.",
  manufacturerNotes:
    "INTERNAL. FROM SCRATCH. No vendor QEJC. No public RFQ. Class names are geometry, not purchase orders. K value empty.",
};

export function isQejc(p: Product) {
  return (
    p.sku === QEJC_SKU ||
    p.name.toLowerCase().includes("quantum entangled joint compressor")
  );
}

export const QEJC_BATTERY: { kind: TestKind; title: string }[] = [
  { kind: "materials", title: "Housing / bladder / seal stack" },
  { kind: "mechanical", title: "Joint load path & compressor mount" },
  { kind: "wear", title: "Cycle, leak, and pair drift" },
  { kind: "environmental", title: "Temp, humidity, stored air" },
  { kind: "manufacturability", title: "Pair DFM & service split" },
  { kind: "electrical", title: "Valve drive & pair sync line" },
  { kind: "safety", title: "Pressure, stored energy, fail-safe" },
];

type Pack = {
  lead: { id: string; name: string };
  summary: string;
  method: string;
  findings: string[];
  metrics: TestResult["metrics"];
  recommendations: string[];
  openIssues: string[];
  status: TestStatus;
  mfgReady: boolean;
};

/** Gates read the foundation. They do not ask carbon to re-lock Lab #46. */
export function qejcGate(kind: TestKind, p: Product, focus?: string): Pack | null {
  if (!isQejc(p)) return null;
  const note = focus ? ` Focus: ${focus}.` : "";

  const gates: Partial<Record<TestKind, Pack>> = {
    materials: {
      lead: { id: "kai", name: "Kai Nakamura" },
      summary: `QEJC-01 materials gate.${note} Class locked from Lab #46. Coupon still 0.`,
      method:
        "Stack taken from Athanor record: mini-diaphragm body, McKibben A20–A30, fail-closed valve. Confirm with a coupon. No datasheet numbers invented.",
      findings: [
        "Compressor class is a shape we already locked: local mini-diaphragm. We make the article. Nobody sells a QEJC.",
        "Bellows: we pour McKibben platinum-cure Shore A20–A30. Not a catalog bladder.",
        "Seals and leak life are not measured. First coupon is ours. Do not publish a cycle number.",
      ],
      metrics: [
        { label: "Compressor", value: "MAKE · mini-diaphragm · no vendor SKU", ok: true },
        { label: "Bladder Shore band", value: "MAKE · pour A20–A30", ok: true },
        { label: "Empirical coupons", value: "0", limit: ">0 for validated", ok: false },
      ],
      recommendations: [
        "Build the first coupon ourselves: wall + hollow + dummy pair + one valve.",
        "No public material claim. No molder. No catalog.",
        "No vendor SKU. We cut the first article.",
      ],
      openIssues: ["No coupon we made. HOLD on materials validation."],
      status: "conditional",
      mfgReady: false,
    },
    mechanical: {
      lead: { id: "elena", name: "Elena Voss" },
      summary: `QEJC-01 mechanical gate.${note} Topology locked from Drawing 001. Mount not drawn.`,
      method:
        "Load path: compressor → line → McKibben → joint. Topology is the per-joint pair on Drawing 001. No fake Nm or bar.",
      findings: [
        "Pair topology is locked: per-joint, power at the articulation, no central trunk.",
        "The pair exists in Everett's hands. Hollows are traced on Drawing 001. Mount sketch is still open.",
        "Hose I.D. is a size band, not a vendor P/N, until a coupon exists.",
      ],
      metrics: [
        { label: "Pair topology", value: "LOCKED · per-joint · no trunk", ok: true },
        { label: "Mount / reaction path", value: "Not drawn", ok: false },
        { label: "Peak / continuous load", value: "Not on record — correct", ok: false },
      ],
      recommendations: [
        "Trace hollows on Drawing 001 is filed. Working pick: circular bore = heat, rectangular slot = pair pocket.",
        "One mount sketch from the body plate is still open.",
        "Static fixture after the coupon, not before.",
      ],
      openIssues: ["No CAD. No load numbers. Hollows traced. Mount still open."],
      status: "conditional",
      mfgReady: false,
    },
    wear: {
      lead: { id: "kai", name: "Kai Nakamura" },
      summary: `QEJC-01 wear / leak / pair-drift gate.${note} K is named. Value empty. Correct.`,
      method:
        "The measurable that matches what he saw: time-to-peak Δ left vs right. Then a coupon another person can run. No cycle life invented.",
      findings: [
        "Lived truth: the pair works. Record truth: no repeatable number is on file. Both can be true.",
        "K name is locked. K value is empty until the coupon repeats.",
        "Leak will impersonate pair failure. Separate them when we measure.",
      ],
      metrics: [
        { label: "Pair-match metric", value: "NAMED · time-to-peak Δ L vs R", ok: true },
        { label: "K value", value: "Empty", ok: false },
        { label: "Leak coupon", value: "None", ok: false },
        { label: "Cycle target", value: "Not set — do not invent", ok: true },
      ],
      recommendations: [
        "Coupon first. Then time-to-peak on both sides. Then write K.",
        "Do not advertise cycle life. Do not share this gate publicly.",
      ],
      openIssues: ["Repeatable pair-match number not yet on file. Public share LOCKED."],
      status: "conditional",
      mfgReady: false,
    },
    environmental: {
      lead: { id: "rina", name: "Rina Okonkwo" },
      summary: `QEJC-01 environment gate.${note} Indoor only until a coupon says otherwise.`,
      method: "Envelope only. No IP claim. No outdoor claim. Stored energy after power loss is fail-closed.",
      findings: [
        "Elastomer pairs change with cold. When we measure K, cold is a test, not a footnote.",
        "No operating temp invented for the title block.",
        "Fail-closed on carrier loss already covers stored-air policy at the class level.",
      ],
      metrics: [
        { label: "Temp envelope", value: "Indoor · unmeasured", ok: false },
        { label: "IP / wash claim", value: "None — correct", ok: true },
        { label: "Stored-air policy", value: "Fail-closed on carrier loss", ok: true },
      ],
      recommendations: [
        "Keep indoor until the coupon exists.",
        "Do not write a °C band we have not measured.",
      ],
      openIssues: ["No measured environmental envelope."],
      status: "conditional",
      mfgReady: false,
    },
    manufacturability: {
      lead: { id: "rina", name: "Rina Okonkwo" },
      summary: `QEJC-01 DFM gate.${note} INTERNAL. From scratch. No vendor product. No public packet.`,
      method: "We make the pair. Buy bolts, screws, stock only. No public RFQ.",
      findings: [
        "No vendor has a QEJC. Brand new duty. Make the compressor, the bladder, the valve, the mount, the coupon.",
        "Buy: fasteners and stock. That is the whole buy list.",
        "Matched-set: left and right from the same pour, calibrated as a pair after we build them.",
      ],
      metrics: [
        { label: "Make vs buy", value: "MAKE the pair · BUY bolts/stock", ok: true },
        { label: "Vendor QEJC", value: "None. Correct.", ok: true },
        { label: "CAD / first article", value: "None yet", ok: false },
        { label: "Outside shop packet", value: "None — do not send", ok: true },
      ],
      recommendations: [
        "Do not call a molder. Do not shop a catalog.",
        "First article is the coupon we cut. Not a torso. Not a vendor kit.",
      ],
      openIssues: ["First metal coupon not cut. K empty. Public LOCKED."],
      status: "fail",
      mfgReady: false,
    },
    electrical: {
      lead: { id: "felix", name: "Felix Ortega" },
      summary: `QEJC-01 valve drive & pair-sync gate.${note} Valve class locked. No invented schematic.`,
      method:
        "PWM proportional fail-closed. Sound is the command into the valve. Field acks. Light spare. No invented firmware.",
      findings: [
        "Valve is ours: PWM proportional, fail-closed. Class names are geometry. We do not buy a QEJC valve.",
        "Pair sense is the triad the main lab already wrote: sound moves, MR talks, light spare.",
        "No public electronics claim. No board invented.",
      ],
      metrics: [
        { label: "Valve", value: "MAKE · PWM proportional fail-closed", ok: true },
        { label: "Pair sense", value: "NAMED · field ack · light spare", ok: true },
        { label: "Driver / bus", value: "None drawn", ok: false },
      ],
      recommendations: [
        "Coupon: sound in, valve click, air twitch, field ack.",
        "Do not invent a board before the coupon.",
      ],
      openIssues: ["Driver not drawn. Public share LOCKED."],
      status: "conditional",
      mfgReady: false,
    },
    safety: {
      lead: { id: "mara", name: "Mara Chen" },
      summary: `QEJC-01 safety gate.${note} Fail-closed locked. No people claim. No public claim.`,
      method: "Fail-closed on carrier loss. Pinch at the joint. No ISO number invented.",
      findings: [
        "Fail-safe is locked: fail-closed when field and light are both dark.",
        "No collab / medical / public safety language.",
        "Pair-match failure can over-drive one side. Dump or lock gets written when we instrument K.",
      ],
      metrics: [
        { label: "Fail-safe policy", value: "LOCKED · fail-closed", ok: true },
        { label: "People / collab claim", value: "None — correct", ok: true },
        { label: "Public share", value: "LOCKED", ok: true },
      ],
      recommendations: [
        "Nothing public until force / pair numbers are repeatable.",
        "No one else stands next to it until K exists.",
      ],
      openIssues: ["Stored-energy dump not instrumented. Public share LOCKED."],
      status: "conditional",
      mfgReady: false,
    },
  };

  return gates[kind] ?? null;
}
