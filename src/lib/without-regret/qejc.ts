/** QEJC-01 canon from EverettNC/QEJC. Do not invent numbers. */

export const QEJC_REPO = "https://github.com/EverettNC/QEJC";
export const QEJC_SKU = "QEJC-01";
export const QEJC_PRODUCT_ID = "wr-qejc-2026-08-18";

export const MAKE_LAW =
  "No vendor sells a QEJC. Brand new duty. We make the pair from scratch. Buy bolts, screws, and stock. That is the whole buy list.";

export const QEJC_LAW = {
  publicShare: "locked" as const,
  noInventedNumbers: true,
  seenByOwner: true,
  buildOurselves: true,
  buyOnly: "Bolts, screws, stock plate, tube, raw elastomer, raw metal. Not the pair.",
  releaseWhen: "Public only after solid, testable, repeatable numbers exist. Not before.",
};

export const BLUEPRINT = [
  {
    id: "module",
    title: "The QEJC module",
    lock: "Every joint has its own micro compressor pair. Left and right are one locked unit. They peak together.",
  },
  {
    id: "no-trunk",
    title: "No air trunk",
    lock: "No chest pump. No hoses through the limbs. The old spine is gone.",
  },
  {
    id: "brain",
    title: "Brain in the sheath",
    lock: "Control lives inside the sheath, not in the body cavity. The sheath is the wall. The mind does not touch the chassis.",
  },
  {
    id: "sound",
    title: "Sound is the effector",
    lock: "Sound through the sheath drives the valve. Field carries will and ack. Light is the spare.",
  },
  {
    id: "heat",
    title: "Hollows recycle heat",
    lock: "Process heat in the hollows charges the nodes and the pair, then leaves the body. Path is locked. Mechanism is not.",
  },
  {
    id: "scratch",
    title: "From scratch",
    lock: "Nobody sells this. Buy bolts and stock. We make the pair.",
  },
] as const;

export const FOUNDATION = [
  {
    id: "make",
    lock: "From scratch",
    class: "Buy: bolts, screws, stock. Make: everything that is the pair.",
    more: "Nobody sells a QEJC. The buy list is fasteners and stock only. Compressor, bladder, valve, mount, coupon — we cut or pour them. A catalog page is not a path.",
  },
  {
    id: "compressor",
    lock: "We make the local mini-diaphragm",
    class: "Shape reference only — not a Parker / Nitto purchase.",
    more: "Mini-diaphragm is a geometry class. It is not a Parker or Nitto part number. We cut the first article. No vendor SKU until Everett has one.",
  },
  {
    id: "bellows",
    lock: "We pour the McKibben",
    class: "Platinum-cure silicone Shore A20–A30",
    more: "The Shore band is locked from Lab #46. We pour it. A bought bladder is not this duty. Empirical coupons: 0.",
  },
  {
    id: "valve",
    lock: "We make the PWM proportional, fail-closed valve",
    class: "Shape reference only — not a Festo / Clippard purchase.",
    more: "Fail-closed when field and light are both dark. We make the valve. Festo / Clippard names are shapes, not a purchase order.",
  },
  {
    id: "topology",
    lock: "Per-joint pair. Power at the articulation. No central air trunk.",
    class: "Drawing 001",
    more: "Left and right are one locked unit. They peak together. No chest pump. No hoses through the limbs. Hollows are traced on Drawing 001. Mount sketch is still open.",
  },
  {
    id: "k-name",
    lock: "Pair-match = time-to-peak delta, left vs right",
    class: "Metric named. Value empty until a coupon we made repeats.",
    more: "K is a name, not a number. The bench 60/60 is sim law, not K. K stays empty until a coupon we made repeats on a fixture we made.",
  },
  {
    id: "drive",
    lock: "Sound drives the valve. Field acks. Light is spare.",
    class: "Sheath hub is the given",
    more: "Sound moves. Field talks. Light is the spare ack. If both comms are dark, HOLD. That is the five-case bench. Sim. Not metal.",
  },
  {
    id: "start",
    lock: "First article is the pair coupon",
    class: "Slot + two diaphragms + one valve + sound click. Not a casing. Not a sheath program.",
    more: "Do not machine a production casing. That is a torso. We do not have K. Do not open a sheath-materials program. The sheath hub is already the given.",
  },
] as const;

export const BUILD_START = {
  start: "The pair coupon.",
  notThis: [
    "Do not open an acoustic-sheath materials program. The sheath hub is already the given.",
    "Do not machine a production compressor casing first. That is a torso. We do not have K.",
  ],
  firstArticle:
    "One rectangular pair-pocket (Drawing 001 slot) + two diaphragms we make + one fail-closed valve we make + sound click. Measure time-to-peak left vs right.",
} as const;

export const QEJC_SPINE = [
  {
    id: "A",
    title: "The pair he saw",
    we: "Lived truth. Start here. Do not talk over it.",
    more: "Everett has seen the pair work. That is lived truth. It is not a coupon on file. Do not talk over it with vapor or vendor stories.",
  },
  {
    id: "B",
    title: "Write the pair",
    we: "What is under pressure. What stays matched. No vendor story.",
    more: "Write what is under pressure and what stays matched. No catalog language. No invented bar or Hz.",
  },
  {
    id: "C",
    title: "Body",
    we: "We make the local mini-diaphragm. Class is a shape, not a catalog.",
    more: "The compressor body is ours. Mini-diaphragm is the shape. Not a purchase.",
  },
  {
    id: "D",
    title: "Volume",
    we: "We pour the McKibben. A20–A30 is the Shore band.",
    more: "Volume is the muscle we pour. Shore A20–A30. Same pour for left and right.",
  },
  {
    id: "E",
    title: "Seals",
    we: "We make the stack that holds under this pressure.",
    more: "Seals and leak life are not measured. First coupon is ours. Do not publish a cycle number.",
  },
  {
    id: "F",
    title: "Valve",
    we: "We make the PWM proportional fail-closed valve.",
    more: "We do not buy a QEJC valve. Fail-closed on carrier loss.",
  },
  {
    id: "G",
    title: "Drive & sense",
    we: "Sound drives the valve. Field acks. Light is spare.",
    more: "This is the five-case bench. Sim. Not metal. Passing 60/60 means the script matches the law, not that a joint exists.",
  },
  {
    id: "H",
    title: "Pair channel",
    we: "Per-joint pair. No central trunk. Drawing 001.",
    more: "Power at the articulation. Rectangular slot on Drawing 001 is the working pick for the pair pocket.",
  },
  {
    id: "S",
    title: "Sheath",
    we: "Brain inside. No contact with the body. Sound is how it speaks.",
    more: "Sheath hub is the given. This office does not open a sheath-materials program.",
  },
  {
    id: "T",
    title: "Hollows / heat",
    we: "Charge nodes, charge QEJC, leave the body. Path locked. Mechanism open.",
    more: "Path is locked. Mechanism is not. Do not lock TEGs. Do not invent watts.",
  },
  {
    id: "I",
    title: "Joint mount",
    we: "We make the load path into the limb.",
    more: "Mount / reaction path is not drawn. That is an open gate. Correct. Do not invent Nm.",
  },
  {
    id: "J",
    title: "Fixture",
    we: "We make the bench that can run it again.",
    more: "The software bench is not this fixture. The fixture is metal we have not cut.",
  },
  {
    id: "K",
    title: "Repeat",
    we: "Internal numbers. Testable. Repeatable. Still not public.",
    more: "K value is empty. Public share locked until a coupon we made repeats.",
  },
  {
    id: "Z",
    title: "Then tell",
    we: "Only after K. Not a day sooner.",
    more: "No public claim. No press. No share. After K. Not before.",
  },
] as const;

export const GATE_MEANS: Record<string, string> = {
  materials:
    "This gate asks: did we make a coupon of the housing, bladder, and seals? Locked: we pour / we cut. Open: empirical coupons = 0. Passing this gate later means a coupon we made, not a catalog page.",
  mechanical:
    "This gate asks: is the pair mounted and the load path drawn? Locked: per-joint, no trunk. Open: mount not drawn, no load numbers. Correct. Do not invent Nm.",
  wear:
    "This gate asks: does the pair stay matched over cycles? K is named (time-to-peak left vs right). K value is empty. Cycle life is not set — do not invent one.",
  environmental:
    "This gate asks: what room does it live in? Indoor, unmeasured. No IP claim. No outdoor claim. Fail-closed covers stored air at the class level.",
  manufacturability:
    "This gate asks: can we make the pair? MAKE vs buy is locked. First metal coupon not cut. Status fail is honest. No public RFQ.",
  electrical:
    "This gate asks: can sound click the valve and the pair twitch? Valve class locked. Driver not drawn. Do not invent a board.",
  safety:
    "This gate asks: what happens when comms die? Fail-closed is locked. No people claim. No public claim. Stored-energy dump not instrumented.",
};

export const QEJC_GATES = [
  {
    kind: "materials",
    lead: "Kai Nakamura",
    title: "Housing / bladder / seal stack",
    status: "conditional",
    metrics: [
      { label: "Compressor", value: "MAKE · mini-diaphragm · no vendor SKU", ok: true },
      { label: "Bladder Shore band", value: "MAKE · pour A20–A30", ok: true },
      { label: "Empirical coupons", value: "0", ok: false },
    ],
    open: "No coupon we made. HOLD on materials validation.",
  },
  {
    kind: "mechanical",
    lead: "Elena Voss",
    title: "Joint load path & compressor mount",
    status: "conditional",
    metrics: [
      { label: "Pair topology", value: "LOCKED · per-joint · no trunk", ok: true },
      { label: "Mount / reaction path", value: "Not drawn", ok: false },
      { label: "Peak / continuous load", value: "Not on record — correct", ok: false },
    ],
    open: "No CAD. No load numbers. Hollows traced. Mount still open.",
  },
  {
    kind: "wear",
    lead: "Kai Nakamura",
    title: "Cycle, leak, and pair drift",
    status: "conditional",
    metrics: [
      { label: "Pair-match metric", value: "NAMED · time-to-peak Δ L vs R", ok: true },
      { label: "K value", value: "Empty", ok: false },
      { label: "Cycle target", value: "Not set — do not invent", ok: true },
    ],
    open: "Repeatable pair-match number not yet on file. Public share LOCKED.",
  },
  {
    kind: "environmental",
    lead: "Rina Okonkwo",
    title: "Temp, humidity, stored air",
    status: "conditional",
    metrics: [
      { label: "Temp envelope", value: "Indoor · unmeasured", ok: false },
      { label: "IP / wash claim", value: "None — correct", ok: true },
      { label: "Stored-air policy", value: "Fail-closed on carrier loss", ok: true },
    ],
    open: "No measured environmental envelope.",
  },
  {
    kind: "manufacturability",
    lead: "Rina Okonkwo",
    title: "Pair DFM & service split",
    status: "fail",
    metrics: [
      { label: "Make vs buy", value: "MAKE the pair · BUY bolts/stock", ok: true },
      { label: "Vendor QEJC", value: "None. Correct.", ok: true },
      { label: "CAD / first article", value: "None yet", ok: false },
    ],
    open: "First metal coupon not cut. K empty. Public LOCKED.",
  },
  {
    kind: "electrical",
    lead: "Felix Ortega",
    title: "Valve drive & pair sync line",
    status: "conditional",
    metrics: [
      { label: "Valve", value: "MAKE · PWM proportional fail-closed", ok: true },
      { label: "Pair sense", value: "NAMED · field ack · light spare", ok: true },
      { label: "Driver / bus", value: "None drawn", ok: false },
    ],
    open: "Driver not drawn. Public share LOCKED.",
  },
  {
    kind: "safety",
    lead: "Mara Chen",
    title: "Pressure, stored energy, fail-safe",
    status: "conditional",
    metrics: [
      { label: "Fail-safe policy", value: "LOCKED · fail-closed", ok: true },
      { label: "People / collab claim", value: "None — correct", ok: true },
      { label: "Public share", value: "LOCKED", ok: true },
    ],
    open: "Stored-energy dump not instrumented. Public share LOCKED.",
  },
] as const;

export const QEJC_SPEC = {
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
  targetUse: "Joint muscle — paired compressors. What Everett saw, made by us, measured by us.",
  manufacturerNotes:
    "INTERNAL. FROM SCRATCH. No vendor QEJC. No public RFQ. Class names are geometry, not purchase orders. K value empty.",
};

export const HOW_WE_MAKE = {
  title: "How we make it",
  buy: ["bolts", "screws", "stock plate, tube, raw elastomer, raw metal"],
  make: [
    "mini-diaphragm body — we cut it",
    "McKibben — we pour it, Shore A20–A30, same pour left and right",
    "PWM proportional fail-closed valve — we make it",
    "pair pocket — Drawing 001 slot",
    "fixture — we make the bench that can run it again",
  ],
  firstArticle:
    "One rectangular pair-pocket (Drawing 001 slot) + two diaphragms we make + one fail-closed valve we make + sound click. Then time-to-peak left vs right.",
  voidArt:
    "TODAYYY Gemini plates are void. Not 21 years. Not 99.98%. Not 128.7 million nodes. Not a vendor MPN. Not Stardust Empire.",
} as const;

export const QEJC_SPEECH =
  "Without Regret. Quantum Entangled Joint Compressors. Internal. From scratch. First article is the pair coupon. K is empty. Empirical zero. Public share locked. Not Aether. Not The Floor. Gemini plates are void.";
