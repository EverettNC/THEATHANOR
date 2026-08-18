import type { ExpertId } from "@/lib/research/experts";
import type { ResearchResult } from "@/lib/research/synthesize";

export type OfficeProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  wing: string;
  description: string;
  materials: string[];
  targetUse: string;
  manufacturerNotes: string;
  createdAt: number;
  updatedAt: number;
};

export type OfficeMetric = {
  label: string;
  value: string;
  limit?: string;
  ok: boolean;
};

export type OfficeTest = {
  id: string;
  productId: string;
  kind: string;
  title: string;
  status: string;
  leadExpertId: string;
  leadExpertName: string;
  summary: string;
  method: string;
  findings: string[];
  metrics: OfficeMetric[];
  recommendations: string[];
  openIssues: string[];
  mfgReady: boolean;
  createdAt: number;
};

export type OfficeNote = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  expertId?: ExpertId | string;
  createdAt: number;
  updatedAt: number;
};

export type OfficeMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  result?: ResearchResult;
};

export type OfficeBrief = {
  id: string;
  title: string;
  mode: "solo" | "team" | "full";
  expertId?: ExpertId | string;
  messages: OfficeMessage[];
  updatedAt: number;
};

export type OfficeVault = {
  version: number;
  updatedAt: number;
  products: OfficeProduct[];
  tests: OfficeTest[];
  sessions: OfficeBrief[];
  notebook: OfficeNote[];
  activeSessionId: string | null;
};
