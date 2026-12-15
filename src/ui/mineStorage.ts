import {
  calculate,
  guide,
  validStop,
  type Mine,
} from "../planner/itinerary.ts";

export const mineKey = "weekend-compass.itineraries.v2";
export function readMine(store: Storage): Mine[] {
  const raw =
    store.getItem(mineKey) ?? store.getItem("weekend-compass.itineraries.v1");
  if (raw === null) return [];
  const rows = JSON.parse(raw);
  if (
    !Array.isArray(rows) ||
    new Set(rows.map((p) => p.id)).size !== rows.length
  )
    throw Error("Invalid collection");
  for (const p of rows) {
    const trip = guide(p.source);
    if (
      !trip ||
      typeof p.confirmed !== "boolean" ||
      !p.id ||
      ![
        "name",
        "date",
        "start",
        "finish",
        "group",
        "budget",
        "food",
        "entry",
        "fare",
        "extras",
        "id",
      ].every((k) => typeof p[k] === "string") ||
      !Array.isArray(p.stops) ||
      !p.stops.length ||
      p.stops[0].travel !== "0" ||
      new Set(p.stops.map((s: Mine["stops"][number]) => s.index)).size !==
        p.stops.length ||
      p.stops.some(
        (s: Mine["stops"][number]) =>
          !Number.isInteger(s.index) ||
          !validStop(p.source, s) ||
          typeof s.travel !== "string" ||
          typeof s.visit !== "string",
      ) ||
      calculate(p).errors.length
    )
      throw Error("Invalid itinerary");
  }
  return rows;
}
export function writeMine(store: Storage, p: Mine, remove = false) {
  const rows = readMine(store).filter((row) => row.id !== p.id);
  if (!remove) {
    if (calculate(p).errors.length) throw Error("Invalid changes");
    rows.unshift(p);
  }
  store.setItem(mineKey, JSON.stringify(rows));
  return rows;
}
