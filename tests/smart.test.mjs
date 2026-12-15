import test from "node:test";
import assert from "node:assert/strict";
import {
  recommend,
  defaults,
  choices,
  improvements,
} from "../src/planner/smart.ts";
import { initial, insert, calculate } from "../src/planner/itinerary.ts";
import { readMine, writeMine } from "../src/ui/mineStorage.ts";
const date = "2026-12-19",
  camp = () => initial(3, "a", date),
  find = (q) => recommend({ ...defaults, ...q }, date);
test("all templates are reachable and incomplete costs are marked", () => {
  const all = find({ minutes: 1440, budget: 100000 });
  assert.equal(new Set(all.map((r) => r.t.id)).size, 72);
  for (const id of [11, 1031])
    assert.ok(all.find((r) => r.t.id === id).c.missing);
  assert.ok(find({ group: 3 }).find((r) => r.t.id === 9).c.missing);
  assert.equal(all.find((r) => r.t.id === 8).p.date, "2026-12-25");
});
test("exact joint interest, starting area, mode, time and group cost limits", () => {
  const q = {
    area: "fc road, Pune",
    interests: ["Heritage", "Food"],
    mode: "Walk",
    minutes: 90,
    budget: 600,
  };
  assert.deepEqual(
    find(q).map((r) => r.t.id),
    [2001],
  );
  for (const delta of [
    { minutes: 89 },
    { budget: 599 },
    { mode: "Car" },
    { group: 5 },
    { area: "Mumbai" },
  ])
    assert.deepEqual(find({ ...q, ...delta }), []);
});
test("café numbers do not inherit unrelated guide interests", () => {
  for (const tag of ["Nature", "Adventure", "Heritage"])
    assert.ok(
      find({ interests: [tag] }).every((r) => r.t.id < 1000 || r.t.id > 2000),
    );
});
test("zero budget keeps free visits and invalid inputs have no results", () => {
  const free = find({ budget: 0 }).filter((r) => !r.c.missing);
  assert.equal(free.length, 5);
  assert.ok(free.every((r) => r.c.total === 0));
  for (const delta of [{ minutes: 0 }, { budget: -1 }, { group: 1.5 }])
    assert.deepEqual(find(delta), []);
});
test("inserting a café clears only changed legs and prevents duplicate stops", () => {
  const p = camp(),
    next = insert(p, 1, "C13");
  assert.equal(calculate(next).total, 1400);
  assert.deepEqual(
    next.stops.map((s) => s.travel),
    ["0", "", "", "15"],
  );
  assert.equal(insert(next, 2, "C13"), next);
  assert.equal(insert(p, 1, "bad"), p);
  assert.equal(p.stops.length, 3);
});
test("local replacement shows new group cost without inventing travel or missing prices", () => {
  const p = camp(),
    options = choices(p, 1, true, true, "Yezdan");
  assert.ok(options[0].local);
  assert.equal(options[0].after.total, 800);
  assert.equal(options[0].after.end, null);
  assert.equal(calculate(insert(p, 1, "C31", true)).food, null);
});
test("offers time and cost savings without modifying the draft", () => {
  const p = { ...camp(), budget: "800", finish: "13:00" };
  const [trim, swap] = improvements(p);
  assert.equal(calculate(trim.plan).spare, 0);
  assert.equal(calculate(swap.plan).total, 800);
  assert.equal(calculate(p).total, 1000);
});
test("legacy and custom routes round-trip in browser storage", () => {
  const map = new Map([
    ["weekend-compass.itineraries.v1", JSON.stringify([camp()])],
  ]);
  const store = {
    getItem: (k) => map.get(k),
    setItem: (k, v) => map.set(k, v),
  };
  assert.deepEqual(readMine(store), [camp()]);
  const next = { ...insert(camp(), 1, "C13", true), id: "b" };
  writeMine(store, next);
  assert.deepEqual(readMine(store), [next, camp()]);
});
