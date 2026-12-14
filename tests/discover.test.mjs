import { test } from "node:test";
import assert from "node:assert/strict";
import data from "../src/data/discovery.json" with { type: "json" };
test("all 22 trips contain linked stops and reconcile durations and group subtotals", () => {
  assert.equal(new Set(data.trips.map((x) => x.id)).size, 22);
  const time = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  for (const t of data.trips) {
    let m = time(t.start);
    for (const s of t.steps) {
      assert.ok(data.places[s.id]);
      assert.equal(m + s.transfer, time(s.time));
      m = time(s.time) + s.minutes;
      assert.equal(m, time(s.end));
    }
    assert.equal(m, time(t.end));
    assert.equal(m - time(t.start), t.minutes);
    assert.equal(t.fee + t.food + t.fare, t.total);
    if (t.fee === null || t.food === null) assert.ok(t.extra);
  }
});
test("all first and second guide destinations have routes and the café list has 42 branches", () => {
  const keys = Object.keys(data.places);
  assert.equal(keys.filter((k) => k.startsWith("C")).length, 42);
  const stops = new Set(data.trips.flatMap((x) => x.steps.map((s) => s.id)));
  for (const id of keys.filter((k) => /^[AB]/.test(k)))
    assert.ok(stops.has(id));
});
