import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { absorbKey, heldKey, heldSlots, releaseKey } from "./key-drop.ts";
import { defaultConductorConfig, legacyKeys, stripKeys } from "./types.ts";

describe("Conductor drop box", () => {
  it("absorbs a key into server memory and names the slot, not the key", () => {
    const id = absorbKey("nvidia", "  Bearer nvapi-test-0001\n");
    assert.equal(id, "nvidia");
    assert.equal(heldKey("nvidia"), "nvapi-test-0001");
    assert.deepEqual(heldSlots(), ["nvidia"]);
    assert.ok(!JSON.stringify(heldSlots()).includes("nvapi"));
    releaseKey("nvidia");
  });

  it("refuses a non-key and absorbs nothing", () => {
    assert.throws(() => absorbKey("nebius", ""), /not a key/);
    assert.throws(() => absorbKey("nebius", "$NEBIUS_API_KEY"), /not a key/);
    assert.equal(heldKey("nebius"), undefined);
  });

  it("refuses a slot that does not exist", () => {
    assert.throws(() => absorbKey("offline", "nvapi-x"), /No Conductor slot/);
    assert.throws(() => absorbKey("openai", "sk-x"), /No Conductor slot/);
  });

  it("release lets go and says whether a key was held", () => {
    absorbKey("opus5", "sk-ant-test");
    assert.equal(releaseKey("opus5"), true);
    assert.equal(releaseKey("opus5"), false);
    assert.equal(heldKey("opus5"), undefined);
  });
});

describe("Conductor browser storage", () => {
  it("writes no apiKey field for any slot", () => {
    const cfg = defaultConductorConfig();
    cfg.slots.nvidia.apiKey = "nvapi-must-not-persist";
    const stored = JSON.stringify(stripKeys(cfg));
    assert.ok(!stored.includes("nvapi-must-not-persist"));
    assert.ok(!stored.includes('"apiKey"'));
  });

  it("finds keys an older Athanor left in the browser, skipping non-secret defaults", () => {
    const cfg = defaultConductorConfig();
    cfg.slots.nvidia.apiKey = "nvapi-left-behind";
    assert.deepEqual(legacyKeys(cfg), [{ id: "nvidia", key: "nvapi-left-behind" }]);
    assert.deepEqual(legacyKeys(defaultConductorConfig()), []);
  });
});
