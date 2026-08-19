/** Conductor catalog. No Grok. No Anthropic. */

export const BLOCKED_HOSTS = [
  "api.x.ai",
  "x.ai",
  "api.anthropic.com",
  "anthropic.com",
  "claude.ai",
] as const;

export type ProviderId = "nvidia" | "openai" | "groq" | "nebius" | "custom";

export const PROVIDERS: {
  id: ProviderId;
  label: string;
  baseUrl: string;
  models: { id: string; label: string }[];
}[] = [
  {
    id: "nvidia",
    label: "NVIDIA NIM",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    models: [
      { id: "nvidia/nemotron-3-super-120b-a12b", label: "Nemotron 3 Super 120B" },
      { id: "nvidia/nemotron-3-ultra-550b-a55b", label: "Nemotron 3 Ultra 550B" },
      { id: "nvidia/llama-3.1-nemotron-70b-instruct", label: "Llama 3.1 Nemotron 70B" },
      { id: "meta/llama-3.3-70b-instruct", label: "Llama 3.3 70B (NIM)" },
      { id: "moonshotai/kimi-k2-instruct", label: "Kimi K2 (NIM)" },
      { id: "deepseek-ai/deepseek-v3.1", label: "DeepSeek V3.1 (NIM)" },
      { id: "qwen/qwen3-235b-a22b", label: "Qwen3 235B (NIM)" },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    models: [
      { id: "gpt-4.1", label: "GPT-4.1" },
      { id: "gpt-4o", label: "GPT-4o" },
    ],
  },
  {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    models: [
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" },
      { id: "moonshotai/kimi-k2-instruct", label: "Kimi K2" },
    ],
  },
  {
    id: "nebius",
    label: "Nebius",
    baseUrl: "https://api.studio.nebius.com/v1",
    models: [
      { id: "meta-llama/Llama-3.3-70B-Instruct", label: "Llama 3.3 70B" },
      { id: "deepseek-ai/DeepSeek-V3", label: "DeepSeek V3" },
    ],
  },
  {
    id: "custom",
    label: "Custom (OpenAI-compatible)",
    baseUrl: "",
    models: [{ id: "", label: "Your model id" }],
  },
];

export function providerById(id: ProviderId) {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]!;
}

export function isBlockedUrl(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return BLOCKED_HOSTS.some((b) => host === b || host.endsWith(`.${b}`));
  } catch {
    return true;
  }
}

export function chatUrl(baseUrl: string) {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  return `${trimmed}/chat/completions`;
}
