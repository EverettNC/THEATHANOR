/**
 * Open-source roster on the lab shelf.
 * Only repos Everett has recorded. License stated only when seen in the tree.
 */

export type OpenSourceVisibility = "public" | "private" | "license-open";

export type OpenSourceEntry = {
  id: string;
  name: string;
  role: string;
  github: string;
  license: string;
  visibility: OpenSourceVisibility;
  paperId?: string;
};

export const OPEN_SOURCE: OpenSourceEntry[] = [
  {
    id: "opensmell",
    name: "OpenSmell",
    role: "VOC screening-support. 20 channels · 21 live profiles. Sim is sim. Client owns data. Mom’s nonprofit path.",
    github: "https://github.com/The-ChristmanAI-Project/OpenSmell.git",
    license: "Apache file present · Sovereign README conflict not closed (LICENSE_CLARITY.md)",
    visibility: "public",
    paperId: "opensmell",
  },
  {
    id: "hndl",
    name: "Harvest-Now-Decrypt-Later (HNDL)",
    role: "christman-crypto. Seven-tier hybrid stack. PQ = ML-KEM-768 + XChaCha20-Poly1305. NIST FIPS 203.",
    github: "https://github.com/The-ChristmanAI-Project/Harvest-Now-Decrypt-Later.git",
    license: "Apache 2.0",
    visibility: "public",
    paperId: "hndl",
  },
  {
    id: "christman-sound",
    name: "Christman-Sound",
    role: "Beings hear. ToneScore, SPEAK, local C DSP. Not a cloud voice wrapper.",
    github: "https://github.com/The-ChristmanAI-Project/Christman-Sound.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "cve",
    name: "ChristmanVideoEngine",
    role: "Kids educational video · AAC / nonverbal lessons. CapCut replacement path.",
    github: "https://github.com/The-ChristmanAI-Project/ChristmanVideoEngine.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "cie",
    name: "ChristmanImageEngine",
    role: "Own image gen for kids / beings. Feeds CVE B-roll. Not a wrapper.",
    github: "https://github.com/The-ChristmanAI-Project/ChristmanImageEngine.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "vcc",
    name: "Voice Creation Center",
    role: "Voice cast / express. Family vocal identity.",
    github: "https://github.com/The-ChristmanAI-Project/Voice_Creation_Center.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "brockston-studio",
    name: "Brockston-Studio",
    role: "Teaching IDE. Being Eyes. Protected resident.",
    github: "https://github.com/The-ChristmanAI-Project/Brockston-Studio.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "ultimateev",
    name: "UltimateEV",
    role: "Code mechanic. Stern teacher for seniors / freshmen. Local Ollama.",
    github: "https://github.com/The-ChristmanAI-Project/UltimateEV.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "guardian",
    name: "Guardian",
    role: "Security Layer perimeter (:8007). Not the Virtus/Aegis quartet.",
    github: "https://github.com/The-ChristmanAI-Project/Guardian.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "riff",
    name: "Riff",
    role: "Guitar learning companion for Hunter.",
    github: "https://github.com/The-ChristmanAI-Project/Riff.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "omnicode",
    name: "OmniCode",
    role: "Family code health. Never client-side.",
    github: "https://github.com/The-ChristmanAI-Project/OmniCode.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "vega",
    name: "Vega",
    role: "Marketing / media being — B-roll, narrate, theater.",
    github: "https://github.com/The-ChristmanAI-Project/Vega.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "smooches",
    name: "Smooches",
    role: "Creator-first social. Protected resident.",
    github: "https://github.com/The-ChristmanAI-Project/Smooches.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "pulse",
    name: "PULSE",
    role: "Media / voice-stream platform.",
    github: "https://github.com/The-ChristmanAI-Project/PULSE.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "wegotthis",
    name: "WeGotThis",
    role: "Clinical Truth Engine. No diagnose / prescribe.",
    github: "https://github.com/The-ChristmanAI-Project/WeGotThis.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "christman-ai-compound",
    name: "THE-CHRISTMAN-AI-COMPOUND",
    role: "99 recorded specialist blueprints. Source of the Athanor Fleet yard. Clinical stack / Constance Care nodes.",
    github: "https://github.com/EverettNC/THE-CHRISTMAN-AI-COMPOUND.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "christman-ai-compound",
    name: "THE-CHRISTMAN-AI-COMPOUND",
    role: "99 recorded specialist blueprints. Source of the Athanor Fleet yard. Clinical stack / Constance Care nodes.",
    github: "https://github.com/EverettNC/THE-CHRISTMAN-AI-COMPOUND.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "athanor",
    name: "THE ATHANOR",
    role: "This compound. Hardware + Fleet 112 + papers.",
    github: "https://github.com/EverettNC/THEATHANOR.git",
    license: "See repo",
    visibility: "public",
  },
  {
    id: "alphawolf-g2",
    name: "AlphaWolf G2 models",
    role: "Dementia / memory / Pulse Tether track. Paper is on the shelf. Repo is private.",
    github: "https://github.com/The-ChristmanAI-Project/AlphaWolfG2models.git",
    license: "Private",
    visibility: "private",
    paperId: "alphawolf-ltp",
  },
  {
    id: "glove-layer",
    name: "The Glove Layer",
    role: "Universal neural interface sheet. Internal. Not A1 collar.",
    github: "https://github.com/The-ChristmanAI-Project/The-Glove-Layer-Universal-Neural-Interface-Sheet.git",
    license: "Private",
    visibility: "private",
  },
];
