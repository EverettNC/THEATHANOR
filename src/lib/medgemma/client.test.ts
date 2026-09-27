import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runMedGemmaPilot } from "./client.server.ts";

const request = {
  beingId: "chiron",
  task: "medical-text-extraction" as const,
  synthetic: true as const,
  caseId: "synthetic-001",
  question: "Which facts are present?",
  sourceText: "Synthetic note: the patient's age is not supplied.",
};

describe("MedGemma pilot connector", () => {
  it("holds an unapproved being-task pair without a network call", async () => {
    const result = await runMedGemmaPilot({ ...request, beingId: "sierra" }, {
      baseUrl: "http://127.0.0.1:8000/v1", model: "medgemma-test",
      fetcher: (() => { throw Error("called"); }) as typeof fetch,
    });
    assert.deepEqual(result, { status: "held", caseId: request.caseId, reason: "unapproved-being-task" });
  });

  it("rejects remote and non-HTTP endpoints", async () => {
    for (const baseUrl of ["https://example.com/v1", "http://192.168.1.2:8000/v1", "https://localhost/v1"]) {
      const result = await runMedGemmaPilot(request, { baseUrl, model: "medgemma-test" });
      assert.equal(result.status, "held");
      if (result.status === "held") assert.equal(result.reason, "endpoint-not-local");
    }
  });

  it("does not call a model for non-synthetic input", async () => {
    const result = await runMedGemmaPilot({ ...request, synthetic: false } as unknown as typeof request, {
      baseUrl: "http://localhost:8000/v1", model: "medgemma-test",
    });
    assert.equal(result.status, "held");
  });

  it("returns an explicitly unverified answer from a local endpoint", async () => {
    let called = "";
    const fetcher = (async (url: URL | RequestInfo) => {
      called = String(url);
      return new Response(JSON.stringify({ choices: [{ message: { content: "Age: unknown." } }] }), { status: 200 });
    }) as typeof fetch;
    const result = await runMedGemmaPilot(request, {
      baseUrl: "http://127.0.0.1:8000/v1", model: "medgemma-test", fetcher,
    });
    assert.equal(called, "http://127.0.0.1:8000/v1/chat/completions");
    assert.equal(result.status, "answered");
    if (result.status === "answered") {
      assert.equal(result.reviewRequired, true);
      assert.equal(result.evidenceKind, "model-output-not-clinical-evidence");
    }
  });
});
