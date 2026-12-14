import data from "../data/discovery.json" with { type: "json" };

export type Stop = { index: number; visit: string; travel: string };
export type Mine = {
  id: string;
  source: number;
  name: string;
  date: string;
  start: string;
  finish: string;
  group: string;
  budget: string;
  stops: Stop[];
  entry: string;
  food: string;
  fare: string;
  extras: string;
  confirmed: boolean;
};
export const guide = (source: number) =>
  data.trips.find((t) => t.id === source)!;
export const amount = (s: string) =>
  /^\d{1,7}(\.\d{1,2})?$/.test(s) ? Number(s) : null;
const minutes = (s: string) => (/^\d{1,4}$/.test(s) && +s <= 1440 ? +s : null);
const clock = (s: string) =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
    ? +s.slice(0, 2) * 60 + +s.slice(3)
    : null;
export function time(n: number | null) {
  if (n === null) return "TBD";
  return (
    [Math.floor(n / 60) % 24, n % 60]
      .map((v) => String(v).padStart(2, "0"))
      .join(":") + (n >= 1440 ? " +" + Math.floor(n / 1440) + "d" : "")
  );
}
export function initial(source: number, id: string, date: string): Mine {
  const t = guide(source);
  return {
    source,
    id,
    date,
    name: t.title,
    start: t.start,
    finish: t.end,
    group: "4",
    budget: String(t.total),
    stops: t.steps.map((s, index) => ({
      index,
      visit: String(s.minutes),
      travel: String(s.transfer),
    })),
    entry: t.fee === null ? "" : String(t.fee / 4),
    food: t.food === null ? "" : String(t.food / 4),
    fare: String(t.fare),
    extras: t.extra && t.fee !== null && t.food !== null ? "" : "0",
    confirmed: false,
  };
}
export function reorder(p: Mine, i: number, delta: -1 | 1 | null): Mine {
  const list = p.stops.slice();
  if (!list[i] || (delta === null ? list.length === 1 : !list[i + delta]))
    return p;
  const [moving] = list.splice(i, 1);
  if (delta !== null) list.splice(i + delta, 0, moving);
  const t = guide(p.source);
  const stops = list.map((s, j) => {
    const old = p.stops.indexOf(s);
    const travel = !j
      ? "0"
      : list[j - 1] === p.stops[old - 1]
        ? s.travel
        : list[j - 1].index === s.index - 1
          ? String(t.steps[s.index].transfer)
          : "";
    return { ...s, travel };
  });
  const isMeal = (s: Stop) => /^(C|F)/.test(t.steps[s.index].id);
  const removeFood = delta === null && isMeal(moving);
  const removeEntry =
    delta === null && !isMeal(moving) && t.steps[moving.index].id !== "H";
  return {
    ...p,
    stops,
    confirmed: false,
    food: removeFood ? (list.some(isMeal) ? "" : "0") : p.food,
    entry: removeEntry && p.entry !== "0" ? "" : p.entry,
  };
}
export function calculate(p: Mine) {
  const t = guide(p.source);
  const group = /^[1-9]\d?$/.test(p.group) ? +p.group : null;
  const start = clock(p.start),
    finish = clock(p.finish),
    budget = amount(p.budget);
  const errors: string[] = [];
  if (!p.name.trim() || p.name.length > 80)
    errors.push("Enter a name up to 80 characters.");
  if (
    !/^\d{4}-\d\d-\d\d$/.test(p.date) ||
    !Number.isFinite(Date.parse(p.date)) ||
    new Date(p.date).toISOString().slice(0, 10) !== p.date
  )
    errors.push("Choose an outing date.");
  if (!group) errors.push("Choose 1 to 99 people.");
  if (start === null || finish === null || finish <= start)
    errors.push("Finish by must be later than start on the same day.");
  if (
    budget === null ||
    [p.food, p.entry, p.fare, p.extras].some(
      (s) => s !== "" && amount(s) === null,
    )
  )
    errors.push(
      "Enter non-negative rupees with up to two decimal places (max ₹99,99,999.99).",
    );
  let elapsed = 0,
    unknown = false;
  const timeline = p.stops.map((s) => {
    const visit = minutes(s.visit),
      travel = minutes(s.travel);
    if (visit === null || (travel === null && s.travel !== ""))
      errors.push("Use 0 to 1440 whole minutes for each duration.");
    if (travel === null) unknown = true;
    elapsed += travel ?? 0;
    const arrival = unknown || start === null ? null : start + elapsed;
    elapsed += visit ?? 0;
    if (visit === null) unknown = true;
    return {
      ...s,
      ...t.steps[s.index],
      arrival,
      departure: unknown || start === null ? null : start + elapsed,
    };
  });
  const spare =
    start !== null && finish !== null ? finish - start - elapsed : null;
  const per = (s: string) =>
    group && amount(s) !== null ? Math.round(+s * group * 100) / 100 : null;
  const entry = per(p.entry),
    food = per(p.food),
    fare = amount(p.fare),
    extras = amount(p.extras);
  const costs = [entry, food, fare, extras];
  const total =
    costs.reduce<number>((n, c) => n + Math.round((c ?? 0) * 100), 0) / 100;
  const left =
    budget === null ? null : Math.round((budget - total) * 100) / 100;
  const review =
    t.mode !== "Walk" &&
    !p.confirmed &&
    (group !== 4 ||
      p.stops.length !== t.steps.length ||
      p.stops.some((s, i) => s.index !== i));
  const missing = costs.includes(null) || review;
  const status = (
    remaining: number | null,
    uncertain: boolean,
    near: number,
  ) =>
    remaining !== null && remaining < 0
      ? "over"
      : uncertain || remaining === null || remaining <= near || errors.length
        ? "check"
        : "ok";
  return {
    group,
    errors: [...new Set(errors)],
    entry,
    food,
    fare,
    extras,
    review,
    total,
    missing,
    left,
    elapsed,
    unknown,
    spare,
    timeline,
    end: timeline.at(-1)!.departure,
    budgetStatus: status(left, missing, (budget ?? 0) * 0.1),
    timeStatus: status(spare, unknown, 15),
  };
}
