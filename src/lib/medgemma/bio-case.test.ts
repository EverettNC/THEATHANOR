import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { makeBioMedGemmaRequest } from "./bio-case.ts";

describe("Biological Testing MedGemma pilot boundary", () => {
  it("uses a checked-in synthetic case and the exact Fleet blueprint id", () => {
    const request = makeBioMedGemmaRequest("t1-acetone", "pollux_endo");
    assert.ok(request);
    assert.equal(request.synthetic, true);
    assert.equal(request.task, "clinical-question-draft");
    assert.match(request.sourceText, /T1\/T2 are a known degenerate pair/);
  });

  it("does not accept arbitrary cases or unsupported beings", () => {
    assert.equal(makeBioMedGemmaRequest("patient-123", "chiron"), null);
    assert.equal(makeBioMedGemmaRequest("t1-acetone", "castor"), null);
    assert.equal(makeBioMedGemmaRequest("t1-acetone", "pollux"), null);
  });
});
