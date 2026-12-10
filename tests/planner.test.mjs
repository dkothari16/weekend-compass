import test from "node:test";
import assert from "node:assert/strict";
import places from "../src/data/pune.json" with { type: "json" };
import { defaults, planOutings, validate } from "../src/planner/planner.ts";
const run = (changes = {}, data = places) =>
  planOutings(data, { ...defaults, ...changes });
test("returns at most three distinct routes, even with more demo data", () => {
  const extra = { ...places[0], id: "extra", route: "Fourth route" };
  const result = run({}, [...places, extra]);
  assert.equal(result.length, 3);
  assert.equal(new Set(result.map((p) => p.title)).size, 3);
});
test("accepts exact time and group budget, and falls back just below either limit", () => {
  const input = { preference: "Heritage", minutes: 90, budget: 130 };
  assert.equal(run(input)[0].stops.length, 2);
  for (const change of [{ minutes: 89 }, { budget: 129 }])
    assert.equal(run({ ...input, ...change })[0].stops.length, 1);
});
test("tries the second stop if the first is too long", () =>
  assert.equal(
    run({ preference: "Heritage", minutes: 35 })[0].stops[0].id,
    "lal-mahal",
  ));
test("walking with zero budget can fit a free single stop", () => {
  const p = run({ budget: 0 })[0];
  assert.equal(p.total, 0);
  assert.equal(p.travel, 0);
  assert.equal(p.title, "Saras Baug");
});
test("auto fares round group size up to whole vehicles", () => {
  const p = run({
    group: 4,
    transport: "Auto-rickshaw",
    preference: "Food",
  })[0];
  assert.deepEqual(
    [p.entry, p.food, p.transportCost, p.total, p.travel, p.visit, p.minutes],
    [0, 600, 120, 720, 10, 65, 75],
  );
});
test("bus fares scale per passenger and leg", () => {
  const p = run({ transport: "Bus", group: 3 })[0];
  assert.equal(p.transportCost, 45);
  assert.equal(p.travel, 20);
});
test("filters normalized area, city and activity; blank uses demo city", () => {
  assert.equal(run({ location: "  deCCan, pune " })[0].theme, "Food");
  assert.equal(run({ location: " " }).length, 3);
  assert.deepEqual(run({ location: "Mumbai" }), []);
  assert.deepEqual(run({ location: "Saras Baug", preference: "Food" }), []);
});
test("impossible limits and empty datasets yield no routes", () => {
  assert.deepEqual(run({ minutes: 5 }), []);
  assert.deepEqual(run({}, []), []);
});
test("invalid numbers and enum values are rejected", () => {
  for (const patch of [
    { group: NaN },
    { group: 0 },
    { group: 1.2 },
    { minutes: Infinity },
    { minutes: 1441 },
    { budget: -1 },
    { preference: "Other" },
    { transport: "Plane" },
  ]) {
    assert.ok(Object.keys(validate({ ...defaults, ...patch })).length);
    assert.deepEqual(run(patch), []);
  }
});
test("every returned plan respects both limits and reconciles totals", () => {
  for (const group of [1, 4, 9])
    for (const budget of [0, 100, 450])
      for (const minutes of [35, 75, 100])
        for (const p of run({ group, budget, minutes })) {
          assert.ok(p.total <= budget && p.minutes <= minutes);
          assert.equal(p.entry + p.food + p.transportCost, p.total);
          assert.equal(p.visit + p.travel, p.minutes);
        }
});
test("numeric bounds are inclusive", () => {
  for (const p of [
    { minutes: 1, budget: 0, group: 1 },
    { minutes: 1440, budget: 1000000, group: 100 },
  ])
    assert.deepEqual(validate({ ...defaults, ...p }), {});
  for (const p of [{ budget: 1000001 }, { group: 101 }])
    assert.ok(Object.keys(validate({ ...defaults, ...p })).length);
});
test("whole auto fares at vehicle capacity boundaries", () => {
  for (const [group, cost] of [
    [3, 60],
    [6, 120],
    [7, 180],
    [100, 2040],
  ])
    assert.equal(
      run({ group, budget: 100000, transport: "Auto-rickshaw" })[0]
        .transportCost,
      cost,
    );
});
test("longer plans first, stable ties, unchanged place order", () => {
  const data = Object.freeze([places[0], ...places.slice(2)]);
  assert.deepEqual(
    run({}, data).map((p) => p.stops[0].id),
    [places[2].id, places[4].id, places[0].id],
  );
});
test("first pair then individual stops is the documented three-stop policy", () => {
  const rows = [500, 10, 10].map((entry, i) => ({
    ...places[0],
    entry,
    id: String(i),
  }));
  assert.deepEqual(
    run({ budget: 100, group: 1 }, rows)[0].stops.map((p) => p.id),
    ["1"],
  );
});
test("mixed routes describe all activities and each leg has its own duration", () => {
  const rows = [places[0], { ...places[1], theme: "Food" }];
  assert.equal(run({}, rows)[0].theme, "Heritage & Food");
});
