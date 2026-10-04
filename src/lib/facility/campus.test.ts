import assert from "node:assert/strict";
import { test } from "node:test";
import type { FacilityBeing, FleetWing } from "./types.ts";
import { buildCampus, CELL, NEVER_REASON } from "./campus.ts";

function being(id: string, wing: FleetWing, over: Partial<FacilityBeing> = {}): FacilityBeing {
  return { id, name: id.toUpperCase(), role: "role", wing, clientFacing: "home", ...over };
}

const FIXTURE: FacilityBeing[] = [
  being("alphawolf", "clinical"),
  being("a2", "clinical"),
  being("a3", "clinical"),
  being("g1", "guardians"),
  being("g2", "guardians", { clientFacing: "never" }),
  being("f1", "family"),
  being("x1", "not-public"),
];

test("never-client-side and not-public beings get no cell", () => {
  const c = buildCampus(FIXTURE, 112);
  assert.deepEqual(
    c.notPlaced.map((n) => n.beingId),
    ["g2", "x1"],
  );
  assert.ok(c.notPlaced.every((n) => n.reason === NEVER_REASON));
  assert.equal(c.cells.length, 5);
  assert.ok(!c.cells.some((x) => x.beingId === "g2" || x.beingId === "x1"));
});

test("only wings with residents get a building, in wing order", () => {
  const c = buildCampus(FIXTURE, 112);
  assert.deepEqual(
    c.buildings.map((b) => b.wing),
    ["clinical", "guardians", "family"],
  );
});

test("same roster in, same campus out", () => {
  assert.deepEqual(buildCampus(FIXTURE, 112), buildCampus(FIXTURE, 112));
});

test("every cell sits inside its building and no two cells overlap", () => {
  const c = buildCampus(FIXTURE, 112);
  for (const b of c.buildings) {
    for (const cell of b.cells) {
      assert.ok(cell.x - CELL / 2 >= b.x0 && cell.x + CELL / 2 <= b.x1);
      assert.ok(cell.z - CELL / 2 >= b.z0 && cell.z + CELL / 2 <= b.z1);
    }
  }
  for (let i = 0; i < c.cells.length; i++) {
    for (let j = i + 1; j < c.cells.length; j++) {
      const a = c.cells[i]!;
      const b = c.cells[j]!;
      const apart = Math.abs(a.x - b.x) >= CELL || Math.abs(a.z - b.z) >= CELL;
      assert.ok(apart, `${a.beingId} overlaps ${b.beingId}`);
    }
  }
});

test("buildings do not overlap", () => {
  const c = buildCampus(FIXTURE, 112);
  for (let i = 0; i + 1 < c.buildings.length; i++) {
    assert.ok(c.buildings[i]!.x1 < c.buildings[i + 1]!.x0);
  }
});

test("berth is roster order and reserved berths are counted, never named", () => {
  const c = buildCampus(FIXTURE, 112);
  assert.equal(c.cells.find((x) => x.beingId === "f1")!.berth, 6);
  assert.equal(c.reservedBerths, 112 - FIXTURE.length);
});

test("only alphawolf is wired; the others stay unwired", () => {
  const c = buildCampus(FIXTURE, 112);
  for (const cell of c.cells) {
    assert.equal(cell.state, cell.beingId === "alphawolf" ? "wired" : "unwired");
  }
});
