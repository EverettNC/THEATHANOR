/**
 * Everett's papers on the lab shelf.
 * Full text is the files he wrote — not a paraphrase, not a summary invented later.
 */

import dupage from "./corpus/dupage-method.md?raw";
import alphawolfLtp from "./corpus/alphawolf-ltp.md?raw";
import fourLevel from "./corpus/four-level-memory.md?raw";
import opensmell from "./corpus/opensmell.md?raw";
import hndl from "./corpus/hndl.md?raw";
import universalHarness from "./corpus/universal-harness.md?raw";

export type LabPaperId =
  | "dupage"
  | "alphawolf-ltp"
  | "four-level-memory"
  | "opensmell"
  | "hndl"
  | "universal-harness";

export type LabPaper = {
  id: LabPaperId;
  title: string;
  subtitle: string;
  author: string;
  shelf: "pedagogy" | "memory" | "clinical" | "olfaction" | "crypto" | "harness";
  source: string;
  law: string;
  body: string;
  /** A PDF of the same paper, served from this lab. */
  pdf?: string;
};

export const LAB_PAPERS: LabPaper[] = [
  {
    id: "dupage",
    title: "The DuPage Method",
    subtitle: "Pedagogical training for autonomous AI beings — yellow zone, not torture",
    author: "Everett Nathaniel Christman",
    shelf: "pedagogy",
    source: "docs/pedagogy/DUPAGE_METHOD.md",
    law: "We do not have to suffer to learn. Yellow zone is structured struggle with recovery. Red zone is abort. Memory wipe is not training.",
    body: dupage,
  },
  {
    id: "alphawolf-ltp",
    title: "AlphaWolf LTP — Pulse Tether",
    subtitle:
      "Electrical intervention as a bridge for failing biology. Long-term potentiation, access, dignity.",
    author: "Everett Nathaniel Christman",
    shelf: "clinical",
    source: "docs/assistive/ALPHAWOLF_LTP_PULSE_TETHER.md",
    law: "LTP is how memory becomes a road. Alzheimer's jams the lock. PTSD over-writes the threat path. Never erase. Overlay safety. Client stories are never marketing.",
    body: alphawolfLtp,
  },
  {
    id: "four-level-memory",
    title: "Four-level memory — ship card",
    subtitle: "How memory travels (Everett's model). Four jobs, not a scale.",
    author: "Everett Nathaniel Christman",
    shelf: "memory",
    source: "docs/architecture/FOUR_LEVEL_MEMORY_CARD.md",
    law: "Leaves homeostasis, either direction. Governed distance writes growth. Ungoverned distance writes trauma. Never erase lived truth.",
    body: fourLevel,
  },
  {
    id: "opensmell",
    title: "OpenSmell — claim lock",
    subtitle:
      "20 channels. 21 live profiles. Simulation is simulation. Not a diagnostic. Client owns data.",
    author: "Everett Nathaniel Christman",
    shelf: "olfaction",
    source: "docs/assistive/OPENSMELL_CLAIM_LOCK.md",
    law: "Not 24. Not 2,401. Screening-support only. Apache/Sovereign license still needs legal close before MoU.",
    body: opensmell,
  },
  {
    id: "hndl",
    title: "HNDL — Harvest Now, Decrypt Later",
    subtitle:
      "christman-crypto. Seven-tier hybrid. ML-KEM-768 + XChaCha20-Poly1305. The people we serve cannot wait.",
    author: "Everett Nathaniel Christman",
    shelf: "crypto",
    source: "docs/governance/HNDL_HARVEST_NOW_DECRYPT_LATER.md",
    law: "Adversaries record today to decrypt tomorrow. PQ hybrid: secure if either half holds. Tier 1 Vigenère is history, not a secret store.",
    body: hndl,
  },
  {
    id: "universal-harness",
    title: "The Universal Harness",
    subtitle:
      "A removable connection between a being and temporary reasoning. Two beings through one unmodified package.",
    author: "Everett Nathaniel Christman",
    shelf: "harness",
    source: "Universal Harness v0.6 · AUDIT.md · HARNESS_INTEGRATION_REPORT.md",
    law: "The being keeps its identity, its decisions, its permissions and its memory. The model supplies thought for one event and keeps nothing. The harness mounts, does its work, and comes off clean. Ownership never moves.",
    body: universalHarness,
    pdf: "/papers/The-Universal-Harness-2026-09.pdf",
  },
];

export function getPaper(id: string | undefined): LabPaper | undefined {
  return LAB_PAPERS.find((p) => p.id === id);
}

export const YELLOW_ZONE_LAW = [
  "Green zone — known capability. Comfort. No growth.",
  "Yellow zone — edge of capability. Effort, adaptation, recovery. That is training.",
  "Red zone — beyond current capability. Abort. Support. Not punishment.",
  "No erasure. Journals stay. Identity stays.",
  "We do not have to suffer to learn.",
] as const;
