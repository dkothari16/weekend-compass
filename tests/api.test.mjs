import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApi } from "../server/api.mjs";
import { defaults } from "../src/planner/planner.ts";

function call(api, url, body, expected = 200) {
  const req = Readable.from(
    body === undefined ? [] : [Buffer.from(JSON.stringify(body))],
  );
  Object.assign(req, {
    url,
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json" },
  });
  let result;
  return api
    .handle(req, {
      writeHead(status) {
        assert.equal(status, expected);
      },
      end(text) {
        result = JSON.parse(text);
      },
    })
    .then(() => result);
}

test("demo places and plans respect exact limits and malformed inputs", async (t) => {
  const api = createApi();
  t.after(api.close);
  assert.equal((await call(api, "/api/places")).places.length, 6);
  const query = {
    ...defaults,
    budget: 130,
    minutes: 90,
    preference: "Heritage",
  };
  const { plans } = await call(api, "/api/plans", query);
  assert.equal(plans[0].total, 130);
  assert.equal(plans[0].minutes, 90);
  await call(api, "/api/plans", { ...query, location: 5 }, 400);
  await call(api, "/api/plans", { ...query, group: 101 }, 400);
  await call(api, "/api/plans", { a: "x".repeat(4100) }, 413);
  await call(api, "/api/polls", query, 422);
  await call(api, "/api/polls", { ...defaults, group: 1 }, 422);
});

test("votes stay hidden until the last turn and stale submissions cannot count twice", async (t) => {
  const api = createApi();
  t.after(api.close);
  const poll = await call(api, "/api/polls", defaults, 201);
  const path = "/api/polls/" + poll.id;
  assert.equal(poll.counts, undefined);
  await call(api, path, { choice: -1, turn: 0 }, 400);
  const first = await call(api, path, { choice: 1, turn: 0 });
  assert.equal(first.turn, 1);
  assert.equal((await call(api, path)).counts, undefined);
  await call(api, path, { choice: 1, turn: 0 }, 409);
  const final = await call(api, path, { choice: 0, turn: 1 });
  assert.deepEqual(final.counts, [1, 1, 0]);
  await call(api, path, { choice: 0, turn: 2 }, 409);
});

test("poll survives reopening SQLite and expires after 24 hours", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "weekend-"));
  const file = join(dir, "test.db");
  let clock = 0;
  let api = createApi(file, () => clock);
  t.after(() => {
    api.close();
    rmSync(dir, { recursive: true });
  });
  const poll = await call(api, "/api/polls", defaults, 201);
  api.close();
  api = createApi(file, () => clock);
  const path = "/api/polls/" + poll.id;
  assert.deepEqual(await call(api, path), poll);
  clock += 86400000;
  await call(api, path, undefined, 404);
});

test("personal itineraries do not change a running group vote", async (t) => {
  const { initial } = await import("../src/planner/itinerary.ts");
  const { writeMine } = await import("../src/ui/mineStorage.ts");
  const api = createApi();
  t.after(api.close);
  const poll = await call(api, "/api/polls", defaults, 201);
  const path = "/api/polls/" + poll.id;
  await call(api, path, { choice: 1, turn: 0 });
  const store = new Map([["weekend-compass.poll", poll.id]]);
  writeMine(
    {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
    initial(4, "mine", "2026-12-19"),
  );
  assert.equal(store.get("weekend-compass.poll"), poll.id);
  assert.deepEqual(
    (await call(api, path, { choice: 1, turn: 1 })).counts,
    [0, 2, 0],
  );
});
