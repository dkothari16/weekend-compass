import { defaults, estimate, modes } from "../planner/planner.ts";
import type { Place, Plan } from "../planner/planner.ts";
import legacy from "../data/legacy-pune.json" with { type: "json" };

export const savedKey = "weekend-compass.saved.v1";
type Store = Pick<Storage, "getItem" | "setItem">;

function decode(raw: string | null): unknown[] {
  const rows: unknown = JSON.parse(raw ?? "[]");
  if (!Array.isArray(rows)) throw new Error("Expected an array of bookmarks");
  return rows;
}

function resolveRow(
  value: unknown,
  catalog: Map<string, Place>,
): Plan | undefined {
  if (!value || typeof value !== "object") return;
  const row = value as Partial<{
    ids: unknown[];
    group: number;
    transport: Plan["transport"];
  }>;
  if (
    !Array.isArray(row.ids) ||
    row.ids.length < 1 ||
    row.ids.length > 2 ||
    new Set(row.ids).size !== row.ids.length ||
    typeof row.group !== "number" ||
    !Number.isInteger(row.group) ||
    row.group < 1 ||
    row.group > 100 ||
    !row.transport ||
    !modes.includes(row.transport)
  )
    return;
  const stops: Place[] = [];
  for (const id of row.ids) {
    const place = typeof id === "string" && catalog.get(id);
    if (!place) return;
    const first = stops[0];
    if (
      first &&
      (first.city !== place.city ||
        first.area !== place.area ||
        first.route !== place.route)
    )
      return;
    stops.push(place);
  }
  return estimate(stops, {
    ...defaults,
    group: row.group,
    transport: row.transport,
  });
}

function catalogFor(places: Place[]) {
  return new Map([...(legacy as Place[]), ...places].map((p) => [p.id, p]));
}

export function readSaved(places: Place[], store: Store = localStorage) {
  const catalog = catalogFor(places);
  const plans = new Map<string, Plan>();
  let unavailable = 0;
  for (const row of decode(store.getItem(savedKey))) {
    const plan = resolveRow(row, catalog);
    if (plan) plans.set(plan.id, plan);
    else unavailable++;
  }
  return { plans: [...plans.values()], unavailable };
}

export function changeBookmark(
  places: Place[],
  plan: Plan,
  add: boolean,
  store: Store = localStorage,
) {
  const raw = store.getItem(savedKey);
  let rows: unknown[];
  let backupKey: string | undefined;
  try {
    rows = decode(raw);
  } catch {
    // Commit the exact original bytes to a fresh key before replacing anything.
    backupKey = savedKey + ".backup." + crypto.randomUUID();
    store.setItem(backupKey, raw!);
    rows = [];
  }
  const catalog = catalogFor(places);
  const matches = (row: unknown) => resolveRow(row, catalog)?.id === plan.id;
  if (add && !rows.some(matches))
    rows.push({
      ids: plan.stops.map((s) => s.id),
      group: plan.group,
      transport: plan.transport,
    });
  if (!add) rows = rows.filter((row) => !matches(row));
  store.setItem(savedKey, JSON.stringify(rows));
  return { ...readSaved(places, store), backupKey };
}
