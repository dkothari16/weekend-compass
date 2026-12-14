import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/data/discovery.json" with { type: "json" };
import { calculate, initial, reorder, time } from "../src/planner/itinerary.ts";
import { readMine, writeMine, mineKey } from "../src/ui/mineStorage.ts";
const make = (id = 3) => initial(id, "unique", "2026-12-19");
test("all guides preserve stop order, durations, transfers, original totals and warnings", () => {
  for (const t of data.trips) {
    const c = calculate(make(t.id));
    assert.deepEqual(c.errors, []);
    assert.equal(c.elapsed, t.minutes);
    assert.equal(c.total, t.total);
    assert.equal(c.missing, !!t.extra);
    assert.deepEqual(
      c.timeline.map((s) => [
        s.name,
        time(s.arrival),
        time(s.departure),
        +s.travel,
        +s.visit,
      ]),
      t.steps.map((s) => [s.name, s.time, s.end, s.transfer, s.minutes]),
    );
  }
});
test("visit, start and travel edits propagate and never mutate Discover", () => {
  const p = make();
  p.start = "11:10";
  p.stops[1].visit = "45";
  p.stops[2].travel = "20";
  const c = calculate(p);
  assert.equal(time(c.end), "13:35");
  assert.equal(c.spare, -30);
  assert.equal(c.timeStatus, "over");
  assert.equal(time(calculate(make()).end), "13:05");
});
test("changed connections are unknown until supplied, original legs retained", () => {
  const p = reorder(make(19), 1, 1);
  assert.deepEqual(
    p.stops.map((s) => s.index),
    [0, 2, 1, 3, 4],
  );
  assert.equal(p.stops.at(-1).travel, "160");
  assert.equal(calculate(p).end, null);
  assert.equal(calculate(p).timeStatus, "check");
  for (const s of p.stops) if (!s.travel) s.travel = "25";
  assert.equal(calculate(p).unknown, false);
});
test("removing a shared meal doesn't silently invent a split or a new leg", () => {
  const p = reorder(make(), 1, null);
  assert.equal(p.food, "");
  assert.equal(calculate(p).missing, true);
  assert.equal(p.stops[1].travel, "");
  const only = reorder(p, 0, null);
  assert.equal(only.stops[0].travel, "0");
  assert.equal(reorder(only, 0, null), only);
});
test("per-person food and admission scale, shared cab requires review", () => {
  const p = { ...make(9), group: "6", budget: "3000" };
  const c = calculate(p);
  assert.equal(c.entry, 480);
  assert.equal(c.food, 1500);
  assert.equal(c.fare, 500);
  assert.equal(c.left, 520);
  assert.equal(c.budgetStatus, "check");
  assert.equal(calculate({ ...p, confirmed: true }).budgetStatus, "ok");
  assert.equal(calculate({ ...p, budget: "1000" }).budgetStatus, "over");
});
test("missing admission, food and GST stay uncertain until supplied", () => {
  for (const id of [6, 7, 11, 12, 22]) {
    const p = { ...make(id), budget: "20000" };
    assert.equal(calculate(p).budgetStatus, "check");
    assert.equal(
      calculate({ ...p, entry: "100", food: "60", extras: "20" }).budgetStatus,
      "ok",
    );
  }
});
test("invalid fields and impossible same-day finish are rejected", () => {
  for (const bad of [
    { date: "2026-02-31" },
    { group: "0" },
    { finish: "08:00" },
    { budget: "-1" },
    { fare: "10.555" },
    { name: "  " },
  ]) {
    assert.ok(calculate({ ...make(), ...bad }).errors.length);
  }
});
test("versioned saves reopen independently, preserve other keys and refuse corrupted data", () => {
  const db = new Map([["old", "keep"]]);
  const store = {
    getItem: (k) => db.get(k) ?? null,
    setItem: (k, v) => db.set(k, v),
  };
  const p = make();
  writeMine(store, p);
  writeMine(store, { ...p, id: "2", name: "Copy" });
  assert.deepEqual(readMine(store)[1], p);
  writeMine(store, { ...p, name: "Renamed" });
  assert.equal(readMine(store)[0].name, "Renamed");
  writeMine(store, p, true);
  assert.equal(readMine(store).length, 1);
  assert.equal(db.get("old"), "keep");
  db.set(mineKey, "{broken");
  assert.throws(() => writeMine(store, p));
  assert.equal(db.get(mineKey), "{broken");
});
