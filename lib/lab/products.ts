import { isQejc, qejcGate } from "./qejc";

/** Product registry + manufacturing test protocols for the combined lab building. */

export type LabWing = "research" | "test" | "sheath" | "mfg";

export type ProductCategory =
  | "sheath-enclosure"
  | "soft-gripper"
  | "structural-plastic"
  | "gear-drivetrain"
  | "sensor-cover"
  | "cable-harness"
  | "joint-compressor"
  | "other";

export type TestKind =
  | "materials"
  | "mechanical"
  | "wear"
  | "environmental"
  | "electrical"
  | "manufacturability"
  | "safety";

export type TestStatus = "queued" | "running" | "pass" | "conditional" | "fail";

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  /** Which wing owns day-to-day work */
  wing: LabWing;
  description: string;
  materials: string[];
  targetUse: string;
  manufacturerNotes: string;
  createdAt: number;
  updatedAt: number;
}

export interface TestResult {
  id: string;
  productId: string;
  kind: TestKind;
  title: string;
  status: TestStatus;
  /** Expert who led the run */
  leadExpertId: string;
  leadExpertName: string;
  /** Summary for manufacturing packet */
  summary: string;
  method: string;
  findings: string[];
  metrics: { label: string; value: string; limit?: string; ok?: boolean }[];
  recommendations: string[];
  openIssues: string[];
  /** Ready for supplier / molder */
  mfgReady: boolean;
  createdAt: number;
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  "sheath-enclosure": "Sheath / enclosure",
  "soft-gripper": "Soft gripper",
  "structural-plastic": "Structural plastic",
  "gear-drivetrain": "Gear / drivetrain",
  "sensor-cover": "Sensor cover",
  "cable-harness": "Cable / harness",
  "joint-compressor": "Joint compressor",
  other: "Other",
};

export const TEST_KIND_LABELS: Record<TestKind, string> = {
  materials: "Materials",
  mechanical: "Mechanical",
  wear: "Wear / friction",
  environmental: "Environmental",
  electrical: "Electrical / EMI",
  manufacturability: "Manufacturability (DFM)",
  safety: "Safety / compliance",
};

export const WING_LABELS: Record<LabWing, string> = {
  research: "Research Lab",
  test: "Product Test Bay",
  sheath: "Sheath Lab",
  mfg: "Manufacturing Handoff",
};

export const DEFAULT_TEST_BATTERY: { kind: TestKind; title: string }[] = [
  { kind: "materials", title: "Polymer grade & property screen" },
  { kind: "mechanical", title: "Load / deflection / joint check" },
  { kind: "wear", title: "Wear, friction, and cycle durability" },
  { kind: "environmental", title: "Temp, moisture, washdown screen" },
  { kind: "manufacturability", title: "Moldability & DFM gate" },
];

/** Offline expert test run — grounded, manufacturing-oriented. */
export function runOfflineProductTest(input: {
  product: Product;
  kind: TestKind;
  title: string;
  focus?: string;
}): Omit<TestResult, "id" | "createdAt"> {
  const p = input.product;
  const overlay = qejcGate(input.kind, p, input.focus);
  if (overlay) {
    return {
      productId: p.id,
      kind: input.kind,
      title: input.title,
      status: overlay.status,
      leadExpertId: overlay.lead.id,
      leadExpertName: overlay.lead.name,
      summary: overlay.summary,
      method: overlay.method,
      findings: overlay.findings,
      metrics: overlay.metrics,
      recommendations: overlay.recommendations,
      openIssues: overlay.openIssues,
      mfgReady: overlay.mfgReady,
    };
  }

  const mats = p.materials.join(", ") || "unspecified polymer stack";
  const focus = (input.focus ?? "").trim();

  const byKind: Record<
    TestKind,
    {
      lead: { id: string; name: string };
      summary: string;
      method: string;
      findings: string[];
      metrics: TestResult["metrics"];
      recommendations: string[];
      openIssues: string[];
      status: TestStatus;
      mfgReady: boolean;
    }
  > = {
    materials: {
      lead: { id: "kai", name: "Kai Nakamura" },
      summary: `Materials screen for ${p.name}: candidate stack ${mats}. Evaluated for ${p.targetUse || "robotics duty"} with emphasis on wear, moisture, and process window.${focus ? ` Focus: ${focus}.` : ""}`,
      method:
        "Property table cross-check vs duty cycle; creep/moisture risk; friction class; chemical/wash exposure; grade alternatives (unfilled / GF / TPU / PEEK class).",
      findings: [
        `${mats} is the stated stack — verify actual resin lot certs (MFI, glass %, moisture conditioning) before tooling steel.`,
        p.category === "sheath-enclosure"
          ? "Sheath/enclosure duty favors impact + dimensional stability; watch sink marks at thick bosses and UV if outdoor."
          : "Structural or mechanism plastics need explicit glass/fill and wear-pair data, not just tensile strength.",
        "If live joints run dry, prefer acetal (POM) or specified wear compounds; avoid untreated PA66 in humid continuous load without derating.",
      ],
      metrics: [
        { label: "Duty fit (materials)", value: "Conditional", limit: "Pass for pilot", ok: true },
        { label: "Moisture sensitivity", value: mats.toLowerCase().includes("pa") ? "High (PA class)" : "Moderate/low", ok: !mats.toLowerCase().includes("pa66") },
        { label: "Lot traceability", value: "Required", limit: "COA on file", ok: false },
      ],
      recommendations: [
        "Lock resin grade + color masterbatch + regrind % in the molder PO.",
        "Run DSC/MFI on first-article pellets if supplier changes lot.",
        "Add wear-pair coupon test if any sliding contact exists.",
      ],
      openIssues: [
        "Confirm flame/UL or food-contact needs if claim is required.",
        "Get draft moldflow or wall-section review before steel cut.",
      ],
      status: "conditional",
      mfgReady: false,
    },
    mechanical: {
      lead: { id: "elena", name: "Elena Voss" },
      summary: `Mechanical gate for ${p.name}: stiffness, joint loads, and plastic housing deflection under expected use.${focus ? ` Focus: ${focus}.` : ""}`,
      method:
        "Load path sketch; boss/rib rules; fastener strip-out; estimated deflection; assembly stack-up; drop/abuse cases for sheath-class parts.",
      findings: [
        "Plastic housings need rib pattern and boss design for self-tapping screws or metal inserts — specify one.",
        p.category === "soft-gripper"
          ? "Soft systems: separate continuum body from rigid backbone; test under max payload and pinch force."
          : "Hard plastic structures: check clamp loads and bearing surfaces for creep under continuous load.",
        "Document max continuous and peak loads for the supplier drawing.",
      ],
      metrics: [
        { label: "Structural gate", value: "Conditional", ok: true },
        { label: "Fastener strategy", value: "Not locked", limit: "Inserts or thread form specified", ok: false },
        { label: "Abuse/drop case", value: p.category === "sheath-enclosure" ? "Required" : "Optional", ok: p.category !== "sheath-enclosure" },
      ],
      recommendations: [
        "Add a simple static load fixture test before tooling hardens.",
        "Specify torque and screw type on the assembly drawing.",
        "If GF nylon, dry parts before assembly and note humidity soak effects on fit.",
      ],
      openIssues: ["Missing explicit load numbers on the product record — add peak/continuous forces."],
      status: "conditional",
      mfgReady: false,
    },
    wear: {
      lead: { id: "kai", name: "Kai Nakamura" },
      summary: `Wear and cycle durability screen for ${p.name} (${mats}).${focus ? ` Focus: ${focus}.` : ""}`,
      method: "Contact pair ID; PV estimate class; lubrication policy; cycle target; noise/wear debris risk.",
      findings: [
        "Unlubricated plastic–plastic pairs need explicit wear grades; generic PA66 will polish then seize under load.",
        "POM vs steel is a common robot gear pairing — still validate noise and backlash growth.",
        "Soft skins (TPU/silicone) wear by abrasion and tear — specify Shore hardness and fabric reinforcement if needed.",
      ],
      metrics: [
        { label: "Contact pair defined", value: "Partial", ok: false },
        { label: "Lube policy", value: "TBD", limit: "Dry or specified grease", ok: false },
        { label: "Cycle target", value: "Not set", ok: false },
      ],
      recommendations: [
        "Name the wear pair materials on the BOM.",
        "Run a short coupon wear test (or pin-on-disk class) at expected contact pressure.",
        "Set a life cycle number (e.g. 100k open/close) before molder pilot.",
      ],
      openIssues: ["No quantified cycle life on product record."],
      status: "conditional",
      mfgReady: false,
    },
    environmental: {
      lead: { id: "rina", name: "Rina Okonkwo" },
      summary: `Environmental and process exposure screen for ${p.name}.${focus ? ` Focus: ${focus}.` : ""}`,
      method: "Operating temp; storage; IP/wash; UV; cleaners; humidity; packaging.",
      findings: [
        "State min/max operating temperature on the drawing title block.",
        p.category === "sheath-enclosure"
          ? "Sheaths: check flex at cold temp and compression set if sealing is claimed."
          : "Rigid plastics: check dimensional drift after humidity conditioning.",
        "Washdown chemicals can attack some TPUs and uncoated metals at cable exits.",
      ],
      metrics: [
        { label: "Temp range documented", value: "Missing", ok: false },
        { label: "IP / wash claim", value: "Not claimed", ok: true },
        { label: "UV / outdoor", value: "Unspecified", ok: true },
      ],
      recommendations: [
        "Write environmental envelope in one line for manufacturing packet.",
        "If washdown, specify gasket material and fastener sealing.",
      ],
      openIssues: ["Add temp and chemical exposure to product description."],
      status: "conditional",
      mfgReady: false,
    },
    electrical: {
      lead: { id: "felix", name: "Felix Ortega" },
      summary: `Electrical / EMI / harness interface screen for ${p.name}.${focus ? ` Focus: ${focus}.` : ""}`,
      method: "Conductive paths; grounding; cable strain relief; ESD; EMI shielding needs; connector strain.",
      findings: [
        "Plastic housings are insulating — plan ground straps for metal internals.",
        "Cable exits need strain relief and minimum bend radius on the drawing.",
        "Carbon-filled plastics for ESD are a grade change — don't assume cosmetic black is ESD-safe.",
      ],
      metrics: [
        { label: "Ground strategy", value: "Open", ok: false },
        { label: "Strain relief", value: "Open", ok: false },
      ],
      recommendations: [
        "Mark PE/ground points on assembly drawing.",
        "Specify cable clamp and grommet part numbers.",
      ],
      openIssues: ["Confirm if any EMI or ESD rating is required for the product claim."],
      status: "conditional",
      mfgReady: false,
    },
    manufacturability: {
      lead: { id: "rina", name: "Rina Okonkwo" },
      summary: `DFM / moldability gate for ${p.name} ahead of tooling.${focus ? ` Focus: ${focus}.` : ""}`,
      method: "Wall uniformity; draft; undercuts; gate locations; inserts; cosmetic surfaces; tolerance class; secondary ops.",
      findings: [
        "Uniform walls and draft are non-negotiable for predictable molders.",
        "Living hinges, snap fits, and soft-overmold need process notes, not just CAD.",
        p.wing === "sheath" || p.category === "sheath-enclosure"
          ? "Sheath tools often need careful parting lines and flash control on sealing lips."
          : "Structural parts: call out critical-to-function dimensions only — don't over-tolerance everything.",
      ],
      metrics: [
        { label: "Draft specified", value: "Check CAD", ok: false },
        { label: "Critical dims list", value: "Incomplete", ok: false },
        { label: "Tooling readiness", value: "Not ready", limit: "Pilot tool OK after FAIR", ok: false },
      ],
      recommendations: [
        "Export a DFM one-pager with wall, draft, gate, and insert notes.",
        "Request DFM feedback from the molder before steel.",
        "Plan first-article inspection (FAI) checklist now.",
      ],
      openIssues: ["CAD DFM review not attached to this record."],
      status: "conditional",
      mfgReady: false,
    },
    safety: {
      lead: { id: "mara", name: "Mara Chen" },
      summary: `Safety and compliance screen for ${p.name} (pinch, sharp edges, claims).${focus ? ` Focus: ${focus}.` : ""}`,
      method: "Pinch points; edge radii; labeling; material regulatory claims; collaborative robot exposure if applicable.",
      findings: [
        "Round external edges; document pinch hazards for moving plastic mechanisms.",
        "Do not claim food/medical/UL without a test plan and correct resin grade.",
        "Soft grippers need max force and fail-safe open/close policy if near people.",
      ],
      metrics: [
        { label: "Edge/pinch review", value: "Pending", ok: false },
        { label: "Regulatory claims", value: "None on file", ok: true },
      ],
      recommendations: [
        "Add hazard notes to the manufacturing packet if any moving contact.",
        "If collab robot use, document max contact force and material compliance.",
      ],
      openIssues: ["Confirm end-use near people vs industrial cage only."],
      status: "conditional",
      mfgReady: false,
    },
  };

  const t = byKind[input.kind];
  return {
    productId: p.id,
    kind: input.kind,
    title: input.title,
    status: t.status,
    leadExpertId: t.lead.id,
    leadExpertName: t.lead.name,
    summary: t.summary,
    method: t.method,
    findings: t.findings,
    metrics: t.metrics,
    recommendations: t.recommendations,
    openIssues: t.openIssues,
    mfgReady: t.mfgReady,
  };
}

export function mfgPacketMarkdown(product: Product, tests: TestResult[]): string {
  const lock = isQejc(product)
    ? [
        "# INTERNAL — DO NOT DISTRIBUTE",
        "",
        "Quantum Entangled Joint Compressors. Public share LOCKED until solid, testable, repeatable numbers exist.",
        "No invented measurements. No public deck, RFQ, or press from this packet.",
        "",
      ]
    : [];
  const lines = [
    ...lock,
    `# Manufacturing packet — ${product.name}`,
    "",
    `SKU: ${product.sku || "—"}`,
    `Category: ${CATEGORY_LABELS[product.category]}`,
    `Wing: ${WING_LABELS[product.wing]}`,
    `Materials: ${product.materials.join(", ") || "—"}`,
    `Target use: ${product.targetUse || "—"}`,
    "",
    "## Description",
    product.description || "—",
    "",
    "## Manufacturer notes",
    product.manufacturerNotes || "—",
    "",
    `## Test results (${tests.length})`,
    "",
  ];
  for (const t of tests) {
    lines.push(
      `### ${t.title} — ${t.status.toUpperCase()}`,
      `Lead: ${t.leadExpertName} · ${TEST_KIND_LABELS[t.kind]} · MFG ready: ${t.mfgReady ? "YES" : "NO"}`,
      "",
      t.summary,
      "",
      "**Method**",
      t.method,
      "",
      "**Findings**",
      ...t.findings.map((f) => `- ${f}`),
      "",
      "**Metrics**",
      ...t.metrics.map(
        (m) =>
          `- ${m.label}: ${m.value}${m.limit ? ` (limit: ${m.limit})` : ""}${m.ok === false ? " ⚠️" : m.ok ? " ✓" : ""}`,
      ),
      "",
      "**Recommendations**",
      ...t.recommendations.map((r) => `- ${r}`),
      "",
      "**Open issues**",
      ...t.openIssues.map((o) => `- ${o}`),
      "",
    );
  }
  const open = tests.flatMap((t) => t.openIssues);
  const blocked = tests.filter((t) => t.status === "fail" || !t.mfgReady);
  lines.push(
    "## Gate summary",
    `- Tests run: ${tests.length}`,
    `- Not manufacturing-ready: ${blocked.length}`,
    `- Open issues total: ${open.length}`,
    "",
    blocked.length === 0 && tests.length > 0
      ? "Status: **Packet complete for pilot review** (verify open issues above)."
      : "Status: **Hold for manufacturing** — close open issues and re-run failed/conditional gates.",
    "",
  );
  return lines.join("\n");
}
