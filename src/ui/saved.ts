import { defaults, estimate, modes } from "../planner/planner";
import type { Place, Plan } from "../planner/planner";
import legacy from "../data/legacy-pune.json";
const key = "weekend-compass.saved.v1";
export function readSaved(places: Place[]): Plan[] {
  const rows: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(rows)) throw new Error("Invalid saved data");
  const result = new Map<string, Plan>();
  for (const row of rows) {
    if (
      !row ||
      !Array.isArray(row.ids) ||
      row.ids.length < 1 ||
      row.ids.length > 2 ||
      !Number.isInteger(row.group) ||
      row.group < 1 ||
      row.group > 100 ||
      !modes.includes(row.transport)
    )
      continue;
    const catalog = [...places, ...(legacy as Place[])];
    const stops = catalog.filter((s) => row.ids.includes(s.id));
    if (
      stops.length !== row.ids.length ||
      stops.some((s) => s.route !== stops[0].route)
    )
      continue;
    const plan = estimate(stops, {
      ...defaults,
      group: row.group,
      transport: row.transport,
    });
    result.set(plan.id, plan);
  }
  return [...result.values()];
}
export function storeSaved(plans: Plan[]) {
  localStorage.setItem(
    key,
    JSON.stringify(
      plans.map((p) => ({
        ids: p.stops.map((s) => s.id),
        group: p.group,
        transport: p.transport,
      })),
    ),
  );
}
