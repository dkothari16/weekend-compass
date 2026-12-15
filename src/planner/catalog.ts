import data from "../data/discovery.json" with { type: "json" };
type Trip = Omit<(typeof data.trips)[number], "food" | "fee"> & {
  food: number | null;
  fee: number | null;
};
export const places: Record<string, typeof data.places.A1> = data.places;
export const normal = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
const zones: Record<string, string> = {
  Deccan: "A4 B1 C2 C3 C4 C5 C6",
  "Old City": "X1 B3 C1 C41",
  Camp: "B2 B11 C13 C14 C15 C16",
  "Bund Garden": "B9 C17",
  "Koregaon Park": "B10 C19 C20 C21 C22 C23",
  "Kalyani Nagar": "X2 C24 C25",
  Kothrud: "B4 C8 C9 C10",
  Pashan: "B6 C31",
  Aundh: "X3 C33 C34 C35",
  PCMC: "A3 B8 C37 C38 C39",
  "Sinhgad Road": "A5 C40",
  "Sahakar Nagar": "B7 A1 C42",
  "Viman Nagar": "C26 C27",
  Wanowrie: "C18 C30",
  "Vetal Tekdi": "B5",
  "Prabhat Road": "C11",
  "Nagar Road": "B12",
  Warje: "C7",
  Bavdhan: "C12",
  Kharadi: "C28",
  Hadapsar: "C29",
  Hinjawadi: "C36",
  "Pune Station": "H",
};
export function zone(id: string) {
  return (
    Object.keys(zones).find((k) => zones[k].split(" ").includes(id)) ??
    data.trips.find((t) => t.steps.some((s) => s.id === id))?.area ??
    places[id]?.area ??
    ""
  );
}
export const cafe = (id: string) => /^C\d+$/.test(id);
export const catalog = Object.keys(places).filter(
  (id) => !["F", "H"].includes(id),
);
export const areas = [
  "Pune",
  ...new Set([
    ...Object.keys(zones),
    ...data.trips.map((t) => t.area),
    "FC Road",
    "JM Road",
    "Chinchwad",
    "Pimpri",
    "Shivajinagar",
    "Sangamvadi",
    "Shaniwar Peth",
  ]),
];
export function startsHere(area: string, id: string) {
  const q = normal(area).replace(/,? pune$/, "");
  return (
    !q ||
    q === "pune" ||
    [
      zone(id),
      ...places[id].area.split(","),
      ...(zone(id) === "Deccan" ? ["FC Road", "JM Road", "Shivajinagar"] : []),
      ...(zone(id) === "PCMC" ? ["Chinchwad", "Pimpri"] : []),
    ].some((t) => normal(t) === q)
  );
}
export function visit(id: string) {
  const match = places[id].more.match(/(\d+)(?:[–-]\d+)? (min|hr)/);
  return match
    ? +match[1] * (match[2] === "hr" ? 60 : 1)
    : data.trips.flatMap((t) => t.steps).find((s) => s.id === id)?.minutes;
}
export function cost(id: string): number | null {
  if (cafe(id)) {
    const match = places[id].more.match(/INR (\d+) for two/);
    return match ? +match[1] / 2 : null;
  }
  // The zero-fee stops follow the original guide assumptions (outside the fort, no shopping).
  if (
    [
      "A2",
      "A4",
      "B1",
      "B2",
      "B3",
      "B5",
      "B7",
      "B8",
      "B9",
      "B10",
      "X1",
      "X3",
    ].includes(id)
  )
    return 0;
  return id === "B11" ? 30 : id === "A3" ? 80 : null;
}
export const clockText = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export const toMinutes = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
function single(id: string): Trip {
  const minutes = visit(id)!,
    rate = cost(id),
    name = places[id].name;
  const end = clockText(600 + minutes);
  return {
    id: 1000 + Number(id.slice(1)),
    title: name,
    area: zone(id),
    start: "10:00",
    end,
    mode: "Walk",
    minutes,
    travel: 0,
    fee: 0,
    fare: 0,
    food: rate === null ? null : rate * 4,
    total: (rate ?? 0) * 4,
    extra: rate === null ? "café order" : "",
    notes: places[id].detail,
    tip: "10:00 is an editable start. Check the branch hours and menu.",
    steps: [{ id, name, time: "10:00", end, minutes, transfer: 0 }],
  };
}
// Use only contiguous portions of existing walks, with known transfer durations.
function shortWalk(source: number): Trip {
  const t = data.trips[source - 1],
    steps = t.steps.slice(0, 2);
  const food = 4 * cost(steps[1].id)!;
  return {
    ...t,
    id: 2000 + source,
    title: steps[0].name + " & " + steps[1].name,
    steps,
    food,
    total: food,
    end: steps[1].end,
    travel: steps[1].transfer,
    minutes: toMinutes(steps[1].end) - toMinutes(t.start),
    notes: "Short version of " + t.title + ". " + places[steps[0].id].detail,
    tip: places[steps[1].id].detail,
  };
}
// Single free visits use the guide's start and visit length, excluding other paid stops.
function freeVisit(source: number): Trip {
  const t = data.trips[source - 1],
    first = t.steps[0];
  return {
    ...t,
    id: 3000 + source,
    title: first.id === "X1" ? "Shaniwar Wada exterior" : first.name,
    area: zone(first.id),
    steps: [first],
    minutes: first.minutes,
    end: first.end,
    mode: "Walk",
    fee: 0,
    food: 0,
    travel: 0,
    fare: 0,
    total: 0,
    extra: "",
    notes: places[first.id].detail,
    tip: "This covers the visit only. Getting there, food and optional purchases are extra.",
  };
}
export const routes = [
  ...data.trips,
  ...[1, 2, 4, 6, 10].map(freeVisit),
  ...[1, 2, 3].map(shortWalk),
  ...catalog.filter(cafe).map(single),
];
export const guide = (source: number) => routes.find((t) => t.id === source)!;
