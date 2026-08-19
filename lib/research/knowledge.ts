/** Curated lab knowledge used for offline synthesis and as grounding context for the model. */

export interface KnowledgeEntry {
  id: string;
  title: string;
  domain: string;
  tags: string[];
  summary: string;
  detail: string;
}

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "main-lab-sheath-wall",
    title: "Connective Sheath — platinum-cure silicone wall",
    domain: "sheath",
    tags: ["sheath", "silicone", "main-lab", "air-gap"],
    summary:
      "Main-lab canon: the sheath body is platinum-cure silicone. Dielectric. Protects the brain. No direct contact with the chassis.",
    detail: `**Pull from:** THEATHANOR docs/sheath/ENGINEERING_CANON_2026-08-06.md and ROBOTICS_DIVISION.md.
**Job:** Protective layer. Intelligence lives inside. Silicone flexes under trauma instead of shattering.
**Why this grade class:** Dielectric — enforces the physical gap. Not a cheap rubber that cracks.
**COTS class (sourcing open, not a locked MPN):** Smooth-On Ecoflex / Dragon Skin class · Wacker Elastosil · Dow / Momentive / Shin-Etsu industrial.
**Do not:** Invent a new wall polymer. Pull this variety first.`,
  },
  {
    id: "main-lab-sheath-triad",
    title: "Sheath air-gap triad — optical, magnetic, acoustic",
    domain: "sheath",
    tags: ["sheath", "sound", "magnetic", "optical", "main-lab", "reliability"],
    summary:
      "Main-lab canon already named three channels across the synaptic gap: light (PMMA), field (Litz), sound (PVDF). That is the reliability mix.",
    detail: `**Optical:** PMMA micro-fiber optics woven into the silicone. Photons, not current. Malware does not ride a photon.
**Magnetic:** Planar Litz coils sealed in the wall. Power and/or data. Can wake Stardust like a passive tag. Opposing polarity can hold the air-gap.
**Acoustic:** PVDF piezo filaments. Sound crosses the gap, film flexes, voltage out. This is the sound line Everett is talking about.
**Reliability:** The triad is already N=3. Add a channel only if a coupon proves two are not enough.
**Pull from:** ENGINEERING_CANON_2026-08-06.md. Do not invent a fourth physics until these three have a bench.`,
  },
  {
    id: "main-lab-stardust-qejc",
    title: "Stardust lattice + local compressors (QEJC)",
    domain: "sheath",
    tags: ["stardust", "qejc", "pneumatic", "main-lab"],
    summary:
      "Main-lab: Stardust is the energy/readiness web. Joint motion is local micro-pneumatics. QEJC is that compressor pair under pressure.",
    detail: `**Stardust:** Passive micro-nodes in the chassis. Woken by the sheath field. Capacitive residual is apportioned as baseline tension. Lattice sits on the heat path.
**Muscle:** McKibben / platinum-cure A20–30. Local mini-diaphragm compressors. PWM proportional. Fail-closed. Lab #46 locked path.
**From scratch:** No vendor QEJC. Class names are geometry. Buy bolts and stock. We make the pair.
**Rule:** Brain stays in the sheath. Body hardware does not touch it. Sound / field / light cross the gap.
**Pull from:** ROBOTICS_DIVISION.md · Drawing 001 · Lab #46.`,
  },
  {
    id: "pom-gears",
    title: "POM (Acetal) for low-friction robot gears",
    domain: "plastics",
    tags: ["pom", "acetal", "gear", "wear", "transmission"],
    summary:
      "POM-C/H is a default for unlubricated or lightly lubricated small robot gear trains due to low friction and good dimensional stability.",
    detail: `**When to use:** Spur/helical gears under moderate continuous loads, bushings, slide rails, cam followers.
**Key properties:** Low COF vs steel, good fatigue, low moisture uptake (better than nylon), Tg ~−60°C but HDT limits continuous high temp.
**Watchouts:** Notch sensitive; avoid sharp fillets. Poor UV resistance outdoors. Attacked by strong acids/bases and some chlorinated solvents. Creep under sustained high stress — design for stress relaxation.
**Design tips:** Root fillet radius ≥ 0.3× module; wall uniformity for molded gears; consider GF grades only if stiffness trumps wear (glass can abrade countersurfaces).
**Alternatives:** PA66-GF for higher load/temperature with lubrication; PEEK for high-temp/chemical; PTFE-filled POM for lower friction.`,
  },
  {
    id: "pa66-structures",
    title: "Glass-filled nylon (PA66-GF) structural frames",
    domain: "plastics",
    tags: ["nylon", "pa66", "glass", "frame", "structure"],
    summary:
      "PA66 with 30–50% glass is common for injection-molded robot covers, motor mounts, and semi-structural arms when metal is overkill.",
    detail: `**Strengths:** High specific stiffness, good fatigue, moldable complex geometry, snap-fits.
**Weaknesses:** Moisture uptake (∼2–8%) shifts dimensions and modulus — critical for precision joints. Anisotropy from fiber orientation.
**Lab practice:** Dry before molding; design datums assuming moisture equilibrium for the use environment; avoid glass-filled sliding contact against soft metals.
**Bonding/inserts:** Overmold brass inserts; ultrasonic welding or adhesive-grade primers for assembly.
**Vs PC/ABS:** PA66-GF wins load; PC/ABS wins impact and aesthetics for housings.`,
  },
  {
    id: "tpu-skins",
    title: "TPU and soft skins for contact robotics",
    domain: "plastics",
    tags: ["tpu", "elastomer", "soft", "gripper", "skin"],
    summary:
      "Thermoplastic polyurethanes (Shore A 70–95) dominate printed/molded soft gripper pads and protective skins.",
    detail: `**Shore selection:** A70–A85 for compliant grasp; A90–D60 for protective bumpers.
**Print vs mold:** FDM TPU needs dry filament and slow print; molded TPU better for production seals.
**Friction & wear:** High friction on dry surfaces aids grasp but can tear on sharp edges — fillet contact geometry.
**Chemical:** Oils can swell some TPU grades; specify oil-resistant esters for factory floors.
**Integration:** Overmold onto rigid PC/ABS cores; design mechanical interlocks rather than pure adhesive bonds for cyclic load.`,
  },
  {
    id: "peek-harsh",
    title: "PEEK / PEI for harsh environments",
    domain: "plastics",
    tags: ["peek", "pei", "ultem", "high-temp", "chemical"],
    summary:
      "High-performance thermoplastics for sterilizable, high-temp, or chemically aggressive robot subsystems.",
    detail: `**PEEK:** Continuous use ∼250°C, excellent chemical resistance, low outgassing (space/vacuum candidates), expensive.
**PEI (Ultem):** Slightly lower cost/temp ceiling; good for medical device housings and electrical insulation.
**Processing:** High melt temp; prefer machining stock for low volume; injection only when volume justifies tooling.
**Robotics niches:** End-effectors near heat sources, semiconductor handling, autoclave-compatible surgical robots.`,
  },
  {
    id: "abs-pc-housings",
    title: "ABS / PC-ABS enclosures & EMI considerations",
    domain: "plastics",
    tags: ["abs", "pc", "housing", "emi", "enclosure"],
    summary:
      "Default cosmetic and impact housings; conductivity and shielding must be designed in for electronics-dense robots.",
    detail: `**ABS:** Easy mold, good paint adhesion, moderate heat.
**PC-ABS:** Better impact and heat for mobile bases.
**EMI:** Plastics are transparent to RF — use conductive coatings, co-molded shields, Faraday cages around motor drivers, and cable ferrites. Ground chassis carefully when mixed metal/plastic.
**Flammability:** UL94 V-0 grades for power electronics bays.`,
  },
  {
    id: "compliance-control",
    title: "Controlling robots with plastic compliance",
    domain: "controls",
    tags: ["control", "compliance", "impedance", "plastic", "resonance"],
    summary:
      "Polymer structures add unmodeled compliance and damping that shift resonances into the control bandwidth.",
    detail: `**Effects:** Lower natural frequency, higher structural damping vs metal, temperature-dependent stiffness (esp. nylon).
**Control strategies:**
1. Identify flexible modes; notch or low-pass before they excite.
2. Prefer impedance/admittance at the interaction port over high-gain position on flexible arms.
3. Gain schedule with temperature if nylon-dominant structures.
4. Use observers or end-effector force sensing rather than pure joint torque estimates when flex is large.
**Sim:** Include modal reduction or lumped spring-mass between links; validate with impact hammer or sine sweep on hardware.`,
  },
  {
    id: "sim2real-plastics",
    title: "Sim-to-real with polymer parts",
    domain: "ai-systems",
    tags: ["sim", "real", "domain", "randomization", "plastic"],
    summary:
      "Plastic friction, deformation, and visual appearance (gloss, translucency) are major domain gaps.",
    detail: `**Physics gap:** Contact friction of TPU pads, gear backlash in POM, and arm flex are poorly captured by rigid-body sims.
**Vision gap:** Transparent/translucent plastics break depth cameras; specular PC housings fool RGB detectors.
**Mitigations:** Domain randomization of friction and stiffness; system ID of key modes; tactile or force feedback policies; CAD-to-real texture and IOR randomization for vision.
**Data:** Prefer on-robot fine-tuning of residual policies after sim pretraining.`,
  },
  {
    id: "soft-gripper",
    title: "Soft gripper design stack",
    domain: "soft-robotics",
    tags: ["gripper", "soft", "pneumatic", "finray", "silicone"],
    summary:
      "From Fin Ray-style printed TPU fingers to pneumatic silicone Pneunets — material choice drives control and lifetime.",
    detail: `**Printed TPU Fin Ray:** Fast iterate, good for lab; fatigue at thin flexures; Shore A85 common.
**Molded silicone (Shore A10–A30):** Better sealing and extreme compliance; slower fabrication; need fiber reinforcement for directional bending.
**Actuation:** Pneumatics simple but need valves/compressors; tendon-driven TPU reduces fluid infrastructure.
**Sensing:** Embed piezoresistive films or vision-based tactile (GelSight-style) under soft skins.
**Hygiene:** Specify food-grade silicone/TPU for agri/food robotics; design for washdown.`,
  },
  {
    id: "injection-dfm",
    title: "DFM for injection-molded robot parts",
    domain: "manufacturing",
    tags: ["dfm", "injection", "mold", "tooling", "draft"],
    summary:
      "Prototype-friendly FDM parts often fail moldability reviews — design early for draft, sinks, and knit lines.",
    detail: `**Rules of thumb:** Uniform wall (2–3 mm typical), draft ≥1°, ribs ≤60% wall, radii on all internal corners, gate away from cosmetic/A-surfaces and stress concentrators.
**Knit lines:** Avoid in gear roots and snap-fit beams — strength drops sharply.
**Tolerances:** ±0.1–0.2 mm typical without special process; critical bores may need post-machining inserts.
**Bridge strategy:** Print functional prototypes in similar modulus materials; cut soft tooling or aluminum molds for pilot runs before steel production tools.`,
  },
  {
    id: "vision-plastics",
    title: "Machine vision on plastic parts",
    domain: "perception",
    tags: ["vision", "transparent", "gloss", "plastic", "lighting"],
    summary:
      "Glossy, transparent, and black plastics are classic vision failure modes in bin picking and QC.",
    detail: `**Transparent:** Prefer structured light carefully; polarization; silhouette/backlight for edges; multi-view stereo.
**Glossy black:** Diffuse dome lighting or multi-light photometric approaches; avoid single harsh LED creating specular spikes.
**Translucent milky plastics:** Depth cameras often report noisy mid-range depths — fuse with RGB edges.
**Marking:** Laser etch or molded fiducials on non-critical surfaces for pose recovery of featureless covers.`,
  },
  {
    id: "actuator-selection",
    title: "Actuator selection under polymer mechanism limits",
    domain: "mechanics",
    tags: ["actuator", "motor", "torque", "plastic", "gear"],
    summary:
      "Plastic gearboxes and structures cap continuous torque well below metal equivalents — size for thermal and wear, not just peak.",
    detail: `**Continuous vs peak:** Polymer gears often tolerate short peaks but fail in continuous rated load from heat at tooth mesh.
**Backdrivability:** Plastic transmissions may add friction beneficial for holding but bad for force control — measure reflected inertia and friction.
**Harmonic/strain-wave:** Keep metal for precision; use plastic only in non-critical stages.
**Direct drive:** Preferred when budget allows — eliminates plastic gear wear entirely for high-cycle joints.`,
  },
  {
    id: "embedded-enclosures",
    title: "Electronics in plastic robot shells",
    domain: "electronics",
    tags: ["emi", "grounding", "thermal", "plastic", "pcb"],
    summary:
      "Plastic shells simplify molding but complicate heat, grounding, and EMC certification.",
    detail: `**Thermal:** No chassis heat sink path — use copper pours, thermal pads to metal inserts, or forced air channels molded into housing.
**EMC:** Conductive paint, metalized film, or partial metal cages around switching regulators and motor drivers. Keep high di/dt loops tiny.
**ESD:** Ground planes and controlled discharge paths for user-touchable plastic surfaces in HRC cells.
**Connectors:** Strain-relieve at plastic walls; avoid relying on plastic boss threads for repeated service — use metal inserts.`,
  },
  {
    id: "fatigue-plastics",
    title: "Fatigue and lifetime of cyclic plastic robot parts",
    domain: "plastics",
    tags: ["fatigue", "lifetime", "creep", "cycle", "snap"],
    summary:
      "Cyclic bending of snap-fits, living hinges, and soft flexures is the #1 field failure mode for plastic robots.",
    detail: `**Living hinges:** PP and some PE excel; ABS/PC fail quickly — design hinges only in hinge-capable materials.
**S-N thinking:** Even without metals data, reduce peak strain, avoid sharp corners, keep temperature below heat-related strength drop.
**Creep:** Constant load (gravity on cantilevered plastic arms) drifts pose — counter with metal spars or periodic recalibration.
**Test:** Accelerated cyclic rigs at use temperature and humidity; nylon parts must be conditioned.`,
  },
  {
    id: "hrc-safety",
    title: "Human-robot collaboration and soft/plastic covers",
    domain: "manufacturing",
    tags: ["safety", "hrc", "iso", "padding", "collaborative"],
    summary:
      "Polymer padding and rounded covers are part of power-and-force limiting strategies under ISO/TS 15066.",
    detail: `**Role of plastics:** Increase contact area, add compliance, hide pinch points, host capacitive skins.
**Not a free pass:** Soft covers do not replace risk assessment, speed limits, or force monitoring.
**Materials:** Closed-cell foams under TPU skins for impact energy; avoid crumbly foams that shed particles in cleanrooms.
**Validation:** Measure transient contact forces with instrumented probes; re-test after cover wear.`,
  },
  {
    id: "multi-agent-lab",
    title: "Multi-agent research workflows for robotics labs",
    domain: "ai-systems",
    tags: ["agent", "research", "workflow", "lab", "orchestration"],
    summary:
      "Specialist agents (materials, controls, perception) outperform a single generalist when tasks are decomposed with a synthesizer.",
    detail: `**Pattern:** Router → specialist briefs → cross-critique → consolidated design memo with open questions and experiments.
**Artifacts:** Always emit: assumptions, constraints, recommended experiments, risks, and next hardware steps.
**Lab integration:** Tie agents to versioned CAD/BOM and test logs; never invent material datasheet numbers when uncertain — flag need for datasheet.`,
  },
];

export function searchKnowledge(query: string, limit = 6): KnowledgeEntry[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((t) => t.length > 2);
  if (terms.length === 0) return KNOWLEDGE.slice(0, limit);

  const scored = KNOWLEDGE.map((entry) => {
    const hay = `${entry.title} ${entry.summary} ${entry.detail} ${entry.tags.join(" ")}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (hay.includes(t)) score += 1;
      if (entry.tags.some((tag) => tag.includes(t) || t.includes(tag))) score += 2;
    }
    return { entry, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    // fallback topical defaults for robotics plastics lab
    return KNOWLEDGE.filter((k) =>
      ["pom-gears", "tpu-skins", "compliance-control", "sim2real-plastics", "injection-dfm"].includes(
        k.id,
      ),
    ).slice(0, limit);
  }
  return scored.slice(0, limit).map((s) => s.entry);
}

export const RESEARCH_STARTERS = [
  {
    title: "POM vs PA66 gears",
    prompt:
      "Compare POM acetal vs glass-filled PA66 for a 3:1 robot wrist gear train at 2 Nm continuous, 40°C ambient, unlubricated preference. Include wear, noise, and moisture effects.",
  },
  {
    title: "Soft gripper materials",
    prompt:
      "Design brief: soft two-finger gripper for fruit packing. Recommend TPU vs silicone, Shore hardness, actuation (tendon vs pneumatic), sensing, and washdown constraints.",
  },
  {
    title: "Plastic arm compliance",
    prompt:
      "We molded a 4-DOF desktop arm mostly in PA66-GF30. Joint tracking oscillates at higher gains. Diagnose likely causes and propose control + structural fixes.",
  },
  {
    title: "Vision on glossy PC covers",
    prompt:
      "Bin picking fails on glossy black PC-ABS robot covers. Propose lighting, sensors, marking, and model training strategies.",
  },
  {
    title: "Sim-to-real soft contact",
    prompt:
      "Outline a sim-to-real pipeline for a TPU Fin Ray gripper learning gentle placement. What to randomize, what to measure on hardware, and policy architecture?",
  },
  {
    title: "EMI in plastic mobile base",
    prompt:
      "Our differential-drive base uses a full ABS shell and brushless hub motors. We fail radiated EMI. Give a practical mitigation stack for plastics enclosures.",
  },
];
