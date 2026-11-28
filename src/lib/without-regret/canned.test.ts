import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dropCanned, isCannedGate, isCannedNote, isRegimentBrief } from "./canned.ts";
import { sameResult } from "../lab/same-result.ts";

// Real records from the vault as it stood on 2026-11-28, before the purge.
const cannedGate = {
  kind: "office-gate",
  summary: "Soft two-finger gripper pads. Same five. Empirical 0. Under 95.",
};
const realTest = { kind: "wear", summary: "Wear, friction, and cycle durability — Cable sheath" };
const cannedNote = {
  body:
    "GP-SOFT-02\nOPTION 1: pair coupon only. Slot + two diaphragms + one fail-closed valve + sound click.\n" +
    "OPTION 2: freeze the sheath wall.\nOPTION 3: one joint pocket.\nEmpirical 0. K empty. Bench is not the number.",
};
const ownerNote = { body: "Owner drop: QEJC-01 step B is Drawing 001 plus the canon." };

test("the canned office gate is found and real tests are not", () => {
  assert.equal(isCannedGate(cannedGate), true);
  assert.equal(isCannedGate(realTest), false);
});

test("regiment briefs and their five canned notes are found, owner notes are not", () => {
  assert.equal(isRegimentBrief({ title: "GR-POM-14 · POM wrist gear set · regiment" }), true);
  assert.equal(isRegimentBrief({ title: "QEJC-01 spine run B to J" }), false);
  assert.equal(isCannedNote(cannedNote), true);
  assert.equal(isCannedNote(ownerNote), false);
});

test("dropCanned keeps every real record", () => {
  const out = dropCanned({
    tests: [cannedGate, realTest],
    sessions: [{ title: "x · regiment" }, { title: "QEJC-01 spine run" }],
    notebook: [cannedNote, ownerNote],
  });
  assert.deepEqual(out.tests, [realTest]);
  assert.deepEqual(out.sessions, [{ title: "QEJC-01 spine run" }]);
  assert.deepEqual(out.notebook, [ownerNote]);
});

test("the vault file on disk carries no canned gate, brief or note", () => {
  const v = JSON.parse(
    readFileSync(new URL("../../../docs/without-regret/lab-vault.json", import.meta.url), "utf8"),
  );
  assert.equal(v.tests.filter(isCannedGate).length, 0);
  assert.equal(v.sessions.filter(isRegimentBrief).length, 0);
  assert.equal(v.notebook.filter(isCannedNote).length, 0);
});

test("a re-score that matches the last one is not new evidence", () => {
  const prev = { overallPercent: 66, verdict: "caution", empiricalPercent: 0 };
  assert.equal(sameResult(prev, { overallPercent: 66, verdict: "caution", empiricalPercent: 0 }), true);
  assert.equal(sameResult(prev, { overallPercent: 67, verdict: "caution", empiricalPercent: 0 }), false);
  assert.equal(sameResult(prev, { overallPercent: 66, verdict: "caution", empiricalPercent: 4 }), false);
  assert.equal(sameResult(null, prev), false);
});
