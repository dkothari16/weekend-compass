import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import places from "../src/data/pune.json" with { type: "json" };
import { validate, planOutings } from "../src/planner/planner.ts";

const lifetime = 24 * 60 * 60 * 1000;

export function createApi(file = ":memory:", now = Date.now) {
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS polls (id TEXT PRIMARY KEY, expires INTEGER, state TEXT)",
  );
  const prune = db.prepare("DELETE FROM polls WHERE expires <= ?");
  const read = db.prepare("SELECT state FROM polls WHERE id = ?");
  const insert = db.prepare("INSERT INTO polls VALUES (?, ?, ?)");
  const update = db.prepare(
    "UPDATE polls SET state = ? WHERE id = ? AND state = ?",
  );

  async function handle(req, res) {
    const send = (status, data) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    const fail = (status, error) => send(status, { error });
    const path = req.url.split("?")[0];
    const match = /^\/api\/polls\/([0-9a-f-]{36})$/.exec(path);
    const id = match?.[1];
    prune.run(now());
    if (req.method === "GET" && path === "/api/places")
      return send(200, { demo: true, places });
    if (!id && !["/api/plans", "/api/polls"].includes(path))
      return fail(404, "Unknown endpoint.");
    const row = id && read.get(id);
    if (id && !row) return fail(404, "This poll expired or is unavailable.");
    const poll = row && JSON.parse(row.state);
    // Never expose the current leader while voting is in progress.
    function view(p) {
      const { counts, ...rest } = p;
      return p.turn === p.group ? p : rest;
    }
    if (poll && req.method === "GET") return send(200, view(poll));
    if (req.method !== "POST") return fail(405, "Use POST.");
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      return fail(415, "Expected JSON.");
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 4096) return fail(413, "Request too large.");
      chunks.push(chunk);
    }
    let data;
    try {
      data = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      return fail(400, "Invalid JSON.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data))
      return fail(400, "Expected an object.");
    if (poll) {
      if (poll.expires <= now()) return fail(404, "This poll expired.");
      if (data.turn !== poll.turn || poll.turn >= poll.group)
        return fail(
          409,
          "This turn has already been counted. Refresh the poll.",
        );
      if (
        !Number.isInteger(data.choice) ||
        !Object.hasOwn(poll.counts, data.choice)
      )
        return fail(400, "Choose one of the options.");
      poll.counts[data.choice]++;
      poll.turn++;
      // Compare the original snapshot so concurrent submissions cannot replace a vote.
      if (!update.run(JSON.stringify(poll), id, row.state).changes)
        return fail(409, "The poll changed. Refresh the poll.");
      return send(200, view(poll));
    }
    const inputs = { location: "", ...data };
    if (
      typeof inputs.location !== "string" ||
      inputs.location.length > 120 ||
      Object.keys(validate(inputs)).length
    )
      return fail(400, "Check the outing details.");
    const plans = planOutings(places, inputs);
    if (path === "/api/plans") return send(200, { demo: true, plans });
    if (plans.length < 2 || inputs.group < 2)
      return fail(422, "Choose at least two people and two matching plans.");
    const created = {
      id: randomUUID(),
      expires: now() + lifetime,
      plans,
      group: inputs.group,
      turn: 0,
      counts: plans.map(() => 0),
    };
    insert.run(created.id, created.expires, JSON.stringify(created));
    send(201, view(created));
  }
  return { handle, close: () => db.close() };
}
