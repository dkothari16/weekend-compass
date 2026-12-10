export const themes = ["Anything", "Heritage", "Outdoors", "Food"] as const;
export const modes = ["Walking", "Bus", "Auto-rickshaw"] as const;
export type Theme = (typeof themes)[number];
export type Mode = (typeof modes)[number];
export type Place = {
  id: string;
  city: string;
  area: string;
  title: string;
  theme: Exclude<Theme, "Anything">;
  route: string;
  minutes: number;
  entry: number;
  food: number;
};
export type Inputs = {
  location: string;
  minutes: number;
  budget: number;
  group: number;
  preference: Theme;
  transport: Mode;
};
export const defaults: Inputs = {
  location: "Pune",
  minutes: 180,
  budget: 1000,
  group: 2,
  preference: "Anything",
  transport: "Walking",
};

export function validate(p: Inputs) {
  const errors: Partial<Record<keyof Inputs, string>> = {};
  for (const [key, min, max] of [
    ["minutes", 1, 1440],
    ["budget", 0, 1000000],
    ["group", 1, 100],
  ] as const) {
    if (!Number.isSafeInteger(p[key]) || p[key] < min || p[key] > max)
      errors[key] = `Enter a whole number from ${min} to ${max}.`;
  }
  if (!themes.includes(p.preference)) errors.preference = "Choose an activity.";
  if (!modes.includes(p.transport))
    errors.transport = "Choose a transport mode.";
  return errors;
}

export function estimate(stops: Place[], p: Inputs) {
  const legs = stops.length - 1;
  const legMinutes = { Walking: 15, Bus: 20, "Auto-rickshaw": 10 }[p.transport];
  const legCost = {
    Walking: 0,
    Bus: 15 * p.group,
    "Auto-rickshaw": 60 * Math.ceil(p.group / 3),
  }[p.transport];
  const entry = stops.reduce((sum, s) => sum + s.entry * p.group, 0);
  const food = stops.reduce((sum, s) => sum + s.food * p.group, 0);
  const transportCost = legs * legCost;
  const visit = stops.reduce((sum, s) => sum + s.minutes, 0);
  const travel = legs * legMinutes;
  return {
    id: [...stops.map((s) => s.id), p.group, p.transport].join("|"),
    stops,
    group: p.group,
    transport: p.transport,
    title: stops.length > 1 ? stops[0].route : stops[0].title,
    area: stops[0].area,
    theme: [...new Set(stops.map((s) => s.theme))].join(" & "),
    legMinutes,
    entry,
    food,
    transportCost,
    total: entry + food + transportCost,
    visit,
    travel,
    minutes: visit + travel,
  };
}
export type Plan = ReturnType<typeof estimate>;

export function planOutings(places: Place[], p: Inputs): Plan[] {
  if (Object.keys(validate(p)).length) return [];
  const location = p.location.trim().toLowerCase() || "pune";
  const routes = new Map<string, Place[]>();
  for (const place of places) {
    if (
      ![place.city, place.area, `${place.area}, ${place.city}`].some(
        (s) => s.toLowerCase() === location,
      )
    )
      continue;
    if (p.preference !== "Anything" && place.theme !== p.preference) continue;
    const key = JSON.stringify([place.city, place.area, place.route]);
    const route = routes.get(key) ?? [];
    route.push(place);
    routes.set(key, route);
  }
  const result: Plan[] = [];
  for (const route of routes.values()) {
    // Prefer a two-stop outing, then try each stop alone under tighter limits.
    const options =
      route.length > 1
        ? [route.slice(0, 2), ...route.map((s) => [s])]
        : [[route[0]]];
    const fit = options
      .map((stops) => estimate(stops, p))
      .find((x) => x.minutes <= p.minutes && x.total <= p.budget);
    if (fit) result.push(fit);
  }
  return result.sort((a, b) => b.stops.length - a.stops.length).slice(0, 3);
}
