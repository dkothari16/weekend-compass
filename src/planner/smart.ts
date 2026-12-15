import {
  routes,
  zone,
  startsHere,
  normal,
  cafe,
  cost,
  places,
  catalog,
  visit,
  toMinutes,
  clockText,
} from "./catalog.ts";
import {
  calculate,
  initial,
  step,
  insert,
  reorder,
  type Mine,
} from "./itinerary.ts";
export const interests = [
  "Nature",
  "Heritage",
  "Food",
  "Adventure",
  "Relaxation",
] as const;
export type Interest = (typeof interests)[number];
export type Request = {
  area: string;
  group: number;
  minutes: number;
  budget: number;
  mode: string;
  interests: Interest[];
};
export const defaults: Request = {
  area: "Pune",
  group: 4,
  minutes: 300,
  budget: 2000,
  mode: "Any",
  interests: [],
};
const themes: Record<Interest, number[]> = {
  Nature: [4, 5, 6, 10, 11, 13, 14, 15, 18, 19, 20, 21, 22],
  Heritage: [1, 2, 3, 6, 7, 12, 16, 17, 18, 19, 20],
  Food: [],
  Adventure: [1, 8, 9, 10, 16, 18, 19, 20, 22],
  Relaxation: [2, 3, 4, 5, 7, 11, 13, 14, 15, 21],
};
export function valid(q: Request) {
  return (
    Number.isInteger(q.group) &&
    q.group >= 1 &&
    q.group <= 100 &&
    Number.isInteger(q.minutes) &&
    q.minutes >= 1 &&
    q.minutes <= 1440 &&
    Number.isInteger(q.budget) &&
    q.budget >= 0 &&
    q.budget <= 1000000
  );
}
export function recommend(q: Request, date: string) {
  if (!valid(q)) return [];
  const candidates = routes.flatMap((t) => {
    const first = t.steps[0].id;
    if (
      !startsHere(q.area, first) ||
      (q.mode !== "Any" && q.mode !== t.mode) ||
      t.minutes > q.minutes
    )
      return [];
    const tags = interests.filter((tag) =>
      tag === "Food"
        ? t.steps.some((s) => cafe(s.id))
        : ((t.id < 1000 || t.id >= 2000) &&
            themes[tag].includes(t.id % 1000)) ||
          (tag === "Relaxation" && t.steps.length === 1 && cafe(first)),
    );
    if (!q.interests.every((tag) => tags.includes(tag))) return [];
    const p = initial(t.id, "", date);
    p.group = String(q.group);
    p.budget = String(q.budget);
    p.finish = clockText(Math.min(1439, toMinutes(p.start) + q.minutes));
    const c = calculate(p);
    if (
      c.errors.length ||
      c.elapsed > q.minutes ||
      c.total > q.budget ||
      c.unknown ||
      c.spare! < 0
    )
      return [];
    if (t.id === 8) {
      const d = new Date(date + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() + ((5 - d.getUTCDay() + 7) % 7));
      p.date = d.toISOString().slice(0, 10);
    }
    return [
      {
        p,
        c,
        t,
        tags,
        area: zone(first),
        score:
          (c.missing ? 0 : 1000) +
          (t.steps.length > 1 ? 100 : 0) +
          (t.id <= 22 ? 50 : 0) +
          (t.mode === "Walk" ? 5 : 0) +
          (t.minutes / q.minutes) * 10 -
          c.total / Math.max(1, q.budget),
      },
    ];
  });
  return candidates.sort((a, b) => b.score - a.score || a.t.id - b.t.id);
}
export function choices(
  p: Mine,
  at: number,
  replace: boolean,
  onlyCafe: boolean,
  query: string,
) {
  const c = calculate(p);
  const local = new Set(
    [at - 1, at, ...(replace ? [at + 1] : [])]
      .map((i) => c.timeline[i]?.id)
      .filter((id) => id && id !== "F" && id !== "H")
      .map(zone),
  );
  const occupied = new Set(c.timeline.map((s) => s.id));
  const term = normal(query);
  const list = catalog.filter(
    (id) =>
      !occupied.has(id) &&
      (!onlyCafe || cafe(id)) &&
      normal([places[id].name, places[id].area, zone(id)].join(" ")).includes(
        term,
      ),
  );
  return list
    .map((id) => {
      const next = insert(p, at, id, replace);
      const after = calculate(next);
      return {
        id,
        next,
        after,
        local: local.has(zone(id)),
        price: cost(id),
        duration: visit(id),
      };
    })
    .sort(
      (a, b) =>
        Number(b.local) - Number(a.local) ||
        Number(a.after.missing) - Number(b.after.missing) ||
        a.after.total - b.after.total ||
        a.after.elapsed - b.after.elapsed,
    );
}
export function improvements(p: Mine) {
  const c = calculate(p);
  if (c.errors.length) return [];
  const tips: { text: string; note: string; plan: Mine }[] = [];
  if (c.spare !== null && c.spare < 0) {
    const stops = p.stops.map((s) => ({ ...s }));
    let need = -c.spare;
    for (const s of stops) {
      const id = step(p.source, s).id;
      const target = visit(id);
      if (target && target < +s.visit && need > 0) {
        const cut = Math.min(need, +s.visit - target);
        need -= cut;
        s.visit = String(+s.visit - cut);
      }
    }
    const saved = -c.spare - need;
    if (saved)
      tips.push({
        text: "Trim " + saved + " min",
        note:
          "Shorten " +
          stops
            .filter((s, i) => s.visit !== p.stops[i].visit)
            .map((s) => step(p.source, s).name + " to " + s.visit + " min")
            .join(", ") +
          ".",
        plan: { ...p, stops },
      });
  }
  if ((c.left !== null && c.left < 0) || (c.spare !== null && c.spare < 0)) {
    for (const [i, s] of c.timeline.entries()) {
      if (!cafe(s.id)) continue;
      const alt = choices(p, i, true, true, "").filter(
        (x) =>
          x.local &&
          x.price !== null &&
          zone(x.id) === zone(s.id) &&
          x.after.food !== null &&
          c.food !== null,
      );
      const cheaper = alt.find((x) => x.after.total < c.total);
      const faster = alt
        .filter(
          (x) =>
            x.duration !== undefined &&
            x.duration < +s.visit &&
            x.after.total <= c.total,
        )
        .sort((a, b) => a.duration! - b.duration!)[0];
      const option = c.left! < 0 ? cheaper : faster;
      if (
        !option &&
        c.left! < 0 &&
        p.stops.length > 1 &&
        c.food &&
        c.timeline.filter((a) => cafe(a.id)).length === 1
      ) {
        const plan = reorder(p, i, null);
        tips.push({
          text: "Skip " + s.name,
          note:
            "Remove the ₹" +
            c.food +
            " food allowance. Recheck travel and plan any meals separately.",
          plan,
        });
      }
      if (option)
        tips.push({
          text: "Try " + places[option.id].name,
          note:
            "Replace " +
            s.name +
            " · " +
            (c.left! < 0
              ? "₹" +
                (c.total - option.after.total).toFixed(2) +
                " less for food"
              : +s.visit - option.duration! + " min less on site") +
            ". Recheck travel.",
          plan: option.next,
        });
    }
  }
  return tips.slice(0, 3);
}

export function saturday() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay()) % 7));
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
