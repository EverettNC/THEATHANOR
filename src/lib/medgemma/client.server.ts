import {
  permittedPilotTask,
  type MedGemmaRequest,
  type MedGemmaResult,
} from "./contract.ts";

/** Local, synthetic-only development connector. No fallback to a general model. */
export async function runMedGemmaPilot(
  request: MedGemmaRequest,
  options: {
    baseUrl?: string;
    model?: string;
    fetcher?: typeof fetch;
  } = {},
): Promise<MedGemmaResult> {
  const caseId = typeof request?.caseId === "string" ? request.caseId.trim() : "";
  const held = (reason: Extract<MedGemmaResult, { status: "held" }>["reason"]): MedGemmaResult => ({
    status: "held",
    caseId,
    reason,
  });
  if (
    request?.synthetic !== true ||
    !caseId ||
    !request.question?.trim() ||
    !request.sourceText?.trim() ||
    request.question.length > 4000 ||
    request.sourceText.length > 16000
  ) return held("invalid-request");

  if (!permittedPilotTask(request.beingId, request.task)) {
    return held("unapproved-being-task");
  }

  const rawUrl = options.baseUrl ?? process.env.MEDGEMMA_BASE_URL;
  const model = options.model ?? process.env.MEDGEMMA_MODEL;
  if (!rawUrl || !model) return held("not-configured");

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return held("endpoint-not-local");
  }
  if (
    url.protocol !== "http:" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    url.username || url.password || url.search || url.hash
  ) return held("endpoint-not-local");

  const endpoint = new URL(`${url.pathname.replace(/\/$/, "")}/chat/completions`, url);
  try {
    const response = await (options.fetcher ?? fetch)(endpoint, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 1024,
        messages: [
          {
            role: "system",
            content: "Synthetic development case only. Extract facts from the supplied text, mark unknowns, and draft questions for independent review. Do not diagnose, prescribe, trigger an alert, or claim a source you did not receive.",
          },
          {
            role: "user",
            content: `Task: ${request.task}\nCase: ${caseId}\nQuestion: ${request.question}\nSource text:\n${request.sourceText}`,
          },
        ],
      }),
    });
    if (!response.ok) return held("model-unavailable");
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const output = data.choices?.[0]?.message?.content;
    if (typeof output !== "string" || !output.trim()) return held("empty-output");
    return {
      status: "answered",
      caseId,
      beingId: request.beingId,
      task: request.task,
      model,
      output: output.trim(),
      reviewRequired: true,
      evidenceKind: "model-output-not-clinical-evidence",
    };
  } catch {
    return held("model-unavailable");
  }
}
