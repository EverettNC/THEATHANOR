import { EXPERTS, getExpert, rankExpertsForQuery, type Expert, type ExpertId } from "./experts";
import { searchKnowledge, type KnowledgeEntry } from "./knowledge";

export interface ResearchRequest {
  query: string;
  mode: "solo" | "team" | "full";
  expertId?: ExpertId;
}

export interface ResearchSection {
  expertId: ExpertId;
  expertName: string;
  shortTitle: string;
  content: string;
}

export interface ResearchResult {
  title: string;
  summary: string;
  sections: ResearchSection[];
  sources: { id: string; title: string; domain: string }[];
  openQuestions: string[];
  experiments: string[];
  usedLiveModel: boolean;
  modelNote?: string;
}

function pickExperts(req: ResearchRequest): Expert[] {
  if (req.mode === "solo") {
    const e = getExpert(req.expertId ?? "mara");
    return e ? [e] : [EXPERTS[0]!];
  }
  if (req.mode === "full") return [...EXPERTS];
  const ranked = rankExpertsForQuery(req.query);
  return ranked.slice(0, 4);
}

function knowledgeForExpert(entries: KnowledgeEntry[], expert: Expert): KnowledgeEntry[] {
  const domainMap: Record<string, string[]> = {
    "ai-systems": ["ai-systems", "perception", "controls"],
    plastics: ["plastics", "soft-robotics", "manufacturing"],
    mechanics: ["mechanics", "plastics", "manufacturing"],
    controls: ["controls", "mechanics", "ai-systems"],
    perception: ["perception", "ai-systems"],
    "soft-robotics": ["soft-robotics", "plastics"],
    manufacturing: ["manufacturing", "plastics"],
    electronics: ["electronics", "plastics"],
  };
  const allowed = domainMap[expert.domain] ?? [expert.domain];
  const matched = entries.filter(
    (e) => allowed.includes(e.domain) || e.tags.some((t) => expert.keywords.includes(t)),
  );
  return matched.length > 0 ? matched : entries.slice(0, 2);
}

function sectionFromKnowledge(expert: Expert, query: string, entries: KnowledgeEntry[]): string {
  const relevant = knowledgeForExpert(entries, expert);
  const bullets = relevant.map((e) => `### ${e.title}\n${e.detail}`).join("\n\n");

  const intros: Record<string, string> = {
    mara: `Research framing for: “${query}”\n\nCoordinating the AI/systems angle — connecting algorithms, data, and hardware constraints.`,
    kai: `Materials assessment for: “${query}”\n\nFocusing on polymer families, property tradeoffs, processing, and duty-cycle wear/creep.`,
    elena: `Mechanical design view on: “${query}”\n\nMapping loads, stiffness, transmissions, and how material choice reshapes geometry.`,
    amir: `Controls analysis for: “${query}”\n\nPlant dynamics, bandwidth, and interaction control under realistic compliance.`,
    sophia: `Perception notes for: “${query}”\n\nSensing modalities, lighting, and failure modes relevant to plastic and robot surfaces.`,
    leo: `Soft robotics perspective on: “${query}”\n\nCompliance, morphology, elastomer actuation, and safe contact.`,
    rina: `Manufacturing & scale-up brief for: “${query}”\n\nDFM, tooling, cell design, cost, and standards implications.`,
    felix: `Embedded/electronics assessment for: “${query}”\n\nPower, buses, EMI, thermal paths, and plastic enclosure constraints.`,
  };

  const recs: Record<string, string> = {
    mara: `**Systems recommendations**
- Decompose the problem into perception → planning → control → materials constraints.
- Instrument one high-leverage experiment before expanding the policy/model stack.
- Log material and temperature as covariates — polymer behavior is not constant.`,
    kai: `**Materials recommendations**
- Shortlist 2–3 grades with datasheet targets (modulus, HDT, wear, chemical).
- Prototype in process-similar materials (print ≈ mold only if modulus is close).
- Plan environmental conditioning (humidity for nylon, temp for elastomers).`,
    elena: `**Mechanical recommendations**
- Budget stiffness and peak strain at plastic stress concentrators.
- Prefer metal for high-cycle precision meshes; polymer for covers, pads, light transmissions.
- Validate with a simple FEA or hand calc on the critical load path.`,
    amir: `**Controls recommendations**
- Identify structural modes if using polymer arms/housings as load paths.
- Prefer impedance or low-gain tracking near contact; notch flexible modes.
- Measure friction and backlash of plastic stages before high-rate trajectories.`,
    sophia: `**Perception recommendations**
- Characterize optical properties of your plastics (gloss, translucency, color).
- Fix lighting and markings before blaming the model.
- Fuse vision with force/tactile when appearance is unreliable.`,
    leo: `**Soft systems recommendations**
- Match Shore hardness to object fragility and required contact area.
- Design flexures for fatigue life, not only static bend angle.
- Add sensing under skins early — soft systems without feedback are hard to control.`,
    rina: `**Manufacturing recommendations**
- Gate design reviews on moldability (draft, walls, knit lines) before freezing CAD.
- Cost the jump from printed → soft tool → steel; pick the volume breakpoint.
- Define incoming inspection for critical polymer dimensions and moisture state.`,
    felix: `**Electronics recommendations**
- Treat plastic shells as RF-transparent — design EMC deliberately.
- Provide metal thermal/ground inserts where power electronics sit.
- Strain-relieve wiring looms at polymer walls; use threaded inserts for service.`,
  };

  return `${intros[expert.id] ?? `Expert brief for: “${query}”`}

${bullets}

${recs[expert.id] ?? ""}`;
}

function buildOpenQuestions(query: string, experts: Expert[]): string[] {
  const base = [
    "What is the continuous vs peak load (force/torque) and cycle count?",
    "What temperature, humidity, and chemical environment will the robot see?",
    "Is the part volume low (print/machine) or high (injection)?",
    "Which metrics define success (precision, cycle time, safety force, cost)?",
  ];
  if (experts.some((e) => e.id === "kai")) {
    base.push(
      "Do you have target datasheet values (modulus, HDT, wear factor) or preferred suppliers?",
    );
  }
  if (experts.some((e) => e.id === "sophia")) {
    base.push("What are the optical properties of parts in view (gloss, transparent, black)?");
  }
  if (experts.some((e) => e.id === "amir")) {
    base.push("What is the control sample rate and current plant model fidelity?");
  }
  return base.slice(0, 5);
}

function buildExperiments(experts: Expert[]): string[] {
  const ex: string[] = [];
  if (experts.some((e) => e.id === "kai" || e.id === "elena")) {
    ex.push(
      "Coupon test: tensile/flex and simple wear pin-on-disk for candidate polymer grades at use temperature.",
    );
  }
  if (experts.some((e) => e.id === "amir")) {
    ex.push(
      "Sine-sweep or impact modal test on polymer structure; fit notch filters before raising position gains.",
    );
  }
  if (experts.some((e) => e.id === "sophia")) {
    ex.push(
      "Lighting matrix photos + depth noise map on the actual plastic parts under production lighting.",
    );
  }
  if (experts.some((e) => e.id === "leo")) {
    ex.push(
      "Fatigue rig: 10k–100k flex cycles on soft finger geometry; inspect crack initiation at fillets.",
    );
  }
  if (experts.some((e) => e.id === "felix")) {
    ex.push(
      "Pre-compliance EMI scan with and without conductive coating / partial shield on plastic enclosure.",
    );
  }
  if (experts.some((e) => e.id === "rina")) {
    ex.push("DFM checklist review with molder: draft, gates, knit lines on gear roots / snap-fits.");
  }
  if (experts.some((e) => e.id === "mara")) {
    ex.push(
      "Closed-loop pilot: 50 real episodes with force logging to measure sim-to-real gap on contact tasks.",
    );
  }
  if (ex.length === 0) {
    ex.push(
      "Define a one-week measurement plan: loads, environment, and failure photos from the current prototype.",
    );
  }
  return ex.slice(0, 5);
}

export function synthesizeOffline(req: ResearchRequest): ResearchResult {
  const query = req.query.trim();
  const experts = pickExperts(req);
  const knowledge = searchKnowledge(query, 8);

  const sections = experts.map((expert) => ({
    expertId: expert.id,
    expertName: expert.name,
    shortTitle: expert.shortTitle,
    content: sectionFromKnowledge(expert, query, knowledge),
  }));

  const lead = experts[0]!;
  const title = query.length > 72 ? `${query.slice(0, 72)}…` : query || "Lab research brief";

  const summary = `Team synthesis (${experts.map((e) => e.shortTitle).join(" · ")}) on your query. Grounded in lab knowledge on ${knowledge
    .slice(0, 3)
    .map((k) => k.title)
    .join("; ")}. Lead specialist: ${lead.name}.`;

  return {
    title,
    summary,
    sections,
    sources: knowledge.map((k) => ({ id: k.id, title: k.title, domain: k.domain })),
    openQuestions: buildOpenQuestions(query, experts),
    experiments: buildExperiments(experts),
    usedLiveModel: false,
    modelNote:
      "Offline Athanor synthesis from curated Sheath isolation, Stardust chassis, and robotics knowledge. Live model access extends free-form generation beyond the knowledge base.",
  };
}

export function buildSystemPrompt(experts: Expert[], knowledge: KnowledgeEntry[]): string {
  const expertBlock = experts
    .map((e) => `- ${e.name} (${e.title}): ${e.focus.join("; ")}. Persona: ${e.persona}`)
    .join("\n");

  const knowledgeBlock = knowledge
    .map((k) => `### ${k.title} [${k.domain}]\n${k.summary}\n${k.detail}`)
    .join("\n\n");

  return `You are the Athanor Intelligence Lab multi-expert research system inside THE ATHANOR (The Tower Furnace).

Canon (never violate):
- The Connective Sheath is an air-gapped, shock-absorbing, dielectric housing that isolates and protects the autonomous AI intelligence core from physical destruction, kinetic trauma, and hardware-level malware. It is the master command layer and physical firewall, completely decoupling mind from body. It is NOT the robot.
- The Stardust Chassis is the physical execution layer: decentralized, pneumatically driven, no central computational nervous system; receives command/power only across the air-gap.
- Integration is where mind and body marry under test (optical / acoustic / magnetic triad).
- Reality over theory. Prefer failure modes, measurements, and duty cycles.

Active specialists:
${expertBlock}

Instructions:
1. Produce a rigorous research brief for engineers and researchers in the compound.
2. Structure the response as:
   - Executive summary (3–5 sentences)
   - Then one section per specialist with heading exactly: "## {Expert Name}"
   - Then "## Open questions"
   - Then "## Recommended experiments"
3. Be concrete: materials, isolation paths, pneumatics, control, sensors, failure modes; if uncertain, say so.
4. Prefer engineering tradeoffs over marketing language. No emoji. Never invent medical doctor credentials.
5. Never describe The Sheath as "the robot" or nest it under chassis part selection without naming its air-gap / mind-housing role.
6. Use the following lab knowledge as grounding (you may extend beyond it when confident):

${knowledgeBlock}`;
}

export function parseModelResponse(
  text: string,
  experts: Expert[],
  knowledge: KnowledgeEntry[],
  query: string,
): ResearchResult {
  const sections: ResearchSection[] = [];
  for (const expert of experts) {
    const re = new RegExp(
      `##\\s*${expert.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([\\s\\S]*?)(?=##\\s|$)`,
      "i",
    );
    const m = text.match(re);
    if (m?.[1]?.trim()) {
      sections.push({
        expertId: expert.id,
        expertName: expert.name,
        shortTitle: expert.shortTitle,
        content: m[1].trim(),
      });
    }
  }

  if (sections.length === 0 && experts[0]) {
    sections.push({
      expertId: experts[0].id,
      expertName: experts[0].name,
      shortTitle: experts[0].shortTitle,
      content: text.trim(),
    });
  }

  const summaryMatch = text.split(/##/)[0]?.trim() ?? text.slice(0, 400);
  const oq = extractListSection(text, "Open questions");
  const ex = extractListSection(text, "Recommended experiments");

  return {
    title: query.length > 72 ? `${query.slice(0, 72)}…` : query,
    summary: summaryMatch.slice(0, 600),
    sections,
    sources: knowledge.map((k) => ({ id: k.id, title: k.title, domain: k.domain })),
    openQuestions: oq.length ? oq : buildOpenQuestions(query, experts),
    experiments: ex.length ? ex : buildExperiments(experts),
    usedLiveModel: true,
  };
}

function extractListSection(text: string, heading: string): string[] {
  const re = new RegExp(`##\\s*${heading}([\\s\\S]*?)(?=##\\s|$)`, "i");
  const m = text.match(re);
  if (!m?.[1]) return [];
  return m[1]
    .split("\n")
    .map((l) => l.replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, "").trim())
    .filter((l) => l.length > 8)
    .slice(0, 6);
}

export { pickExperts };
