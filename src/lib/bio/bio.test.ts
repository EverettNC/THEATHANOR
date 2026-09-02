import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertClaimLock,
  CHANNEL_COUNT,
  CHANNELS,
  citationAllowed,
  DEGENERATE_PAIR,
  LIVE_PROFILE_COUNT,
  LIVE_PROFILES,
  readGlucose,
} from "./claim-lock.ts";
import { BIO_CASES, assertSynthetic } from "./cases.ts";
import { appendCustody, refuseMutate, verifyCustody } from "./custody.ts";
import { SEATS } from "./seats.ts";

describe("OpenSmell claim lock", () => {
  it("holds 20 channels and 21 live profiles", () => {
    assert.equal(CHANNELS.length, CHANNEL_COUNT);
    assert.equal(LIVE_PROFILES.length, LIVE_PROFILE_COUNT);
    assert.deepEqual(assertClaimLock(), []);
  });

  it("names the T1/T2 acetone degenerate pair", () => {
    const t1 = LIVE_PROFILES.find((p) => p.key === "diabetes_type1");
    const t2 = LIVE_PROFILES.find((p) => p.key === "diabetes_type2");
    assert.ok(t1 && t2);
    assert.deepEqual(t1.channels, [DEGENERATE_PAIR.shared]);
    assert.deepEqual(t2.channels, [DEGENERATE_PAIR.shared]);
    const dka = LIVE_PROFILES.find((p) => p.key === "ketoacidosis");
    assert.ok(dka?.channels.includes("acetone") && dka.channels.includes("propanol"));
  });
});

describe("Castor device honesty", () => {
  it("returns null for glucose until a tap exists", () => {
    assert.equal(readGlucose(), null);
  });
});

describe("Pollux citations", () => {
  it("refuses empty and NOT_YET_IMPLEMENTED sources", () => {
    assert.equal(citationAllowed(null), false);
    assert.equal(citationAllowed(""), false);
    assert.equal(citationAllowed("NOT_YET_IMPLEMENTED"), false);
    assert.equal(citationAllowed("ClinicalTrials.gov NCT00000000"), true);
  });
});

describe("synthetic cases", () => {
  it("marks every case SYNTHETIC", () => {
    for (const c of BIO_CASES) {
      assert.deepEqual(assertSynthetic(c), []);
    }
  });
});

describe("chain of custody", () => {
  it("appends and verifies", () => {
    const chain = appendCustody([], {
      actor: "carbon",
      action: "ROOM_OPEN",
      detail: "Biological Testing opened",
      at: "2026-08-31T00:00:00.000Z",
    });
    const next = appendCustody(chain, {
      actor: "carbon",
      action: "CASE_LOADED",
      caseId: "t1-acetone",
      detail: "synthetic Type 1",
      at: "2026-08-31T00:00:01.000Z",
    });
    assert.equal(next.length, 2);
    assert.equal(next[1]!.prevHash, next[0]!.hash);
    assert.deepEqual(verifyCustody(next), { ok: true });
  });

  it("fails if a line is edited", () => {
    const chain = appendCustody([], {
      actor: "chiron",
      action: "CHIRON_GAP",
      detail: "gap",
      at: "2026-08-31T00:00:00.000Z",
    });
    const tampered = [{ ...chain[0]!, detail: "forged" }];
    const v = verifyCustody(tampered);
    assert.equal(v.ok, false);
  });

  it("refuses mutate", () => {
    assert.throws(() => refuseMutate(), /append-only/);
  });
});

describe("seats", () => {
  it("is Castor, Pollux, Chiron — no Opus 5", () => {
    assert.deepEqual(
      SEATS.map((s) => s.id),
      ["castor", "pollux", "chiron"],
    );
    assert.equal(SEATS.some((s) => /opus/i.test(s.name)), false);
  });
});
