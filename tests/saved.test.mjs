import test from "node:test";
import assert from "node:assert/strict";
import { readSaved, changeBookmark, savedKey } from "../src/ui/saved.ts";
import { defaults, planOutings } from "../src/planner/planner.ts";
import places from "../src/data/pune.json" with { type: "json" };
const [a, b] = planOutings(places, defaults);
function storage(raw) {
  const map = new Map([[savedKey, raw]]);
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
}
for (const raw of ["{bad", '{"bad":true}']) {
  test("backs up unreadable storage before a save: " + raw, () => {
    const s = storage(raw);
    assert.throws(() => readSaved(places, s));
    const result = changeBookmark(places, a, true, s);
    assert.equal(s.getItem(result.backupKey), raw);
    assert.equal(result.plans[0].id, a.id);
  });
}
test("failed backup or denied write leaves existing storage intact", () => {
  for (const raw of ["{bad", "[]"]) {
    const s = storage(raw);
    s.setItem = () => {
      throw Error("Quota exceeded");
    };
    assert.throws(() => changeBookmark(places, a, true, s));
    assert.equal(s.getItem(savedKey), raw);
  }
  const denied = {
    getItem() {
      throw Error("Permission denied");
    },
    setItem() {
      assert.fail("unexpected write");
    },
  };
  assert.throws(() => changeBookmark(places, a, true, denied), /Permission/);
});
test("unknown and malformed entries survive additions and removals", () => {
  const row = {
    ids: ["retired"],
    group: 2,
    transport: "Walking",
    future: "metadata",
  };
  const rows = [
    row,
    { ...row, ids: ["lal-mahal", "lal-mahal"] },
    { ...row, ids: ["lal-mahal"], group: 0 },
    { ...row, ids: ["lal-mahal"], transport: "Car" },
    null,
  ];
  const s = storage(JSON.stringify(rows));
  assert.equal(readSaved(places, s).unavailable, rows.length);
  changeBookmark(places, a, true, s);
  changeBookmark(places, a, false, s);
  assert.deepEqual(JSON.parse(s.getItem(savedKey)), rows);
});
test("independent writers merge additions and apply only the requested removal", () => {
  const s = storage();
  changeBookmark(places, a, true, s);
  changeBookmark(places, b, true, s);
  changeBookmark(places, a, true, s);
  assert.deepEqual(
    readSaved(places, s).plans.map((p) => p.id),
    [a.id, b.id],
  );
  changeBookmark(places, a, false, s);
  assert.deepEqual(
    readSaved(places, s).plans.map((p) => p.id),
    [b.id],
  );
});
test("legacy IDs resolve and saved order is preserved", () => {
  const s = storage(
    JSON.stringify([{ ids: ["museum", "gate"], group: 1, transport: "Bus" }]),
  );
  assert.deepEqual(
    readSaved(places, s).plans[0].stops.map((p) => p.id),
    ["museum", "gate"],
  );
});
test("equal route names cannot join places across cities or areas", () => {
  for (const patch of [{ city: "Mumbai" }, { area: "Different area" }]) {
    const rows = [places[0], { ...places[1], ...patch }];
    const s = storage(
      JSON.stringify([
        { ids: rows.map((p) => p.id), group: 1, transport: "Walking" },
      ]),
    );
    assert.equal(readSaved(rows, s).unavailable, 1);
  }
});
