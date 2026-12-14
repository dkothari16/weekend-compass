import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  Clock3,
  Coffee,
  Bookmark,
  MapPin,
  Search,
  Mountain,
  Footprints,
  X,
  ChevronRight,
  Sparkles,
  Route,
  Copy,
  Check,
  ChevronLeft,
} from "lucide-react";
import data from "../data/discovery.json";
import gallery from "../data/gallery.json";
import { DestinationCover } from "./Photos";
import { duration, money } from "./format";
import "./discover.css";

type Trip = (typeof data.trips)[number];
type Place = typeof data.places.A1;
const places: Record<string, Place> = data.places;
type Shot = { src: string; label: string };
const tripPhotos: Record<number, Shot[]> = gallery.trips;
const cafePhotos: Record<string, Shot[]> = gallery.cafes;
const featured = ["C3", "C14", "C16", "C5", "C4", "C15", "C20", "C41"];
const cafes = [
  ...featured,
  ...Object.keys(cafePhotos).filter((id) => !featured.includes(id)),
].map((id) => [id, places[id]] as const);
const clean = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const order = [
  2, 22, 4, 12, 3, 19, 14, 10, 21, 6, 15, 1, 16, 5, 11, 18, 17, 20, 7, 8, 9, 13,
];
const trips = order.map((i) => data.trips[i - 1]);
const filters = [
  "All plans",
  "Under ₹300",
  "Day trips",
  "Quick breaks",
  "Cafés",
];
const cafePrice = (p: Place) =>
  Number(p.more.match(/INR (\d+)/)?.[1] ?? Infinity);
const key = "wc.preview.favourites";
export function usePicks() {
  const [ids, set] = useState<number[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      return trips
        .filter((t) => Array.isArray(v) && v.includes(t.id))
        .map((t) => t.id);
    } catch {
      return [];
    }
  });
  const [warning, warn] = useState(false);
  function toggle(i: number) {
    const v = ids.includes(i) ? ids.filter((x) => x !== i) : [...ids, i];
    set(v);
    try {
      localStorage.setItem(key, JSON.stringify(v));
      warn(false);
    } catch {
      warn(true);
    }
  }
  return { ids, toggle, warning };
}
type Picks = ReturnType<typeof usePicks>;
function Mark({ p, f }: { p: Trip; f: Picks }) {
  const active = f.ids.includes(p.id);
  return (
    <button
      type="button"
      className={"bookmark " + (active ? "active" : "")}
      onClick={() => f.toggle(p.id)}
      aria-pressed={active}
      aria-label={(active ? "Remove " : "Save ") + p.title}
    >
      <Bookmark size={19} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
function Gallery({ shots, cafe = false }: { shots: Shot[]; cafe?: boolean }) {
  const [index, setIndex] = useState(0);
  const photo = shots[index];
  const multiple = shots.length > 1;
  return (
    <div
      className={cafe ? "photo-strip cafe-visual" : "photo-strip stop-photo"}
    >
      <img
        src={"./photos/" + photo.src + ".jpg"}
        alt={photo.label}
        loading={cafe ? "lazy" : "eager"}
      />
      <div className="photo-nav">
        <span aria-live="polite">
          {multiple && index + 1 + " / " + shots.length + " · "}
          {photo.label}
        </span>
        {multiple && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() =>
                setIndex((index + shots.length - 1) % shots.length)
              }
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setIndex((index + 1) % shots.length)}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
function Label({ p }: { p: Trip }) {
  const day = p.id >= 14,
    walk = p.mode === "Walk",
    Icon = day ? Mountain : walk ? Footprints : Route;
  return (
    <span className={"tag " + (day ? "outdoors" : walk ? "food" : "")}>
      <Icon size={15} />
      {day ? "Day trip" : walk ? "City walk" : "City ride"}
    </span>
  );
}
function Card({ p, f, open }: { p: Trip; f: Picks; open: () => void }) {
  const stops = p.steps.filter((s) => s.id !== "H" && s.id !== "F");
  return (
    <article className="card discovery-card">
      <div className="picture">
        <button
          tabIndex={-1}
          aria-label={"Open " + p.title}
          onClick={open}
          className="stop-photo"
        >
          <img
            alt={tripPhotos[p.id][0].label}
            loading="lazy"
            src={"./photos/" + tripPhotos[p.id][0].src + ".jpg"}
          />
        </button>
        <Label p={p} />
        <Mark p={p} f={f} />
      </div>
      <div className="cardbody">
        <div className="area">
          <MapPin size={15} />
          {p.area} · {p.start} – {p.end}
        </div>
        <h3>
          <button onClick={open}>{p.title}</button>
        </h3>
        <p className="stopnames">
          {stops.map((s) => s.name).join("  ›  ")}
          {p.id >= 15 ? "  ·  Packed meal" : ""}
        </p>
        <div className="metrics">
          <span>
            <Clock3 size={16} />
            {duration(p.minutes)}
          </span>
          <span className="price">
            {money(p.total / 4)}
            {p.extra ? "+" : ""}
            <small>/ person</small>
          </span>
          <button onClick={open} className="open-plan">
            View plan
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
function Detail({ p, f, close }: { p: Trip; f: Picks; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [status, set] = useState("");
  const text = [
    p.title,
    ...p.steps.map((s) => s.time + "  " + s.name),
    money(p.total) + " for 4" + (p.extra ? " plus " + p.extra : ""),
    "Weekend Compass · Pune estimates",
  ].join("\n");
  return (
    <dialog
      ref={ref}
      onClose={close}
      className="discover-detail"
      aria-labelledby="trip-title"
    >
      <div className="picture">
        <Gallery key={p.id} shots={tripPhotos[p.id]} />
        <Mark p={p} f={f} />
        <button
          className="bookmark exit"
          onClick={() => ref.current?.close()}
          aria-label="Close itinerary"
        >
          <X size={19} />
        </button>
      </div>
      <div className="plan-sheet">
        <div className="area">
          PUNE · PLAN {String(p.id).padStart(2, "0")} · {duration(p.minutes)} ·{" "}
          {p.mode}
        </div>
        <h2 id="trip-title">{p.title}</h2>
        <p>{p.notes}</p>
        <ol className="time-list">
          {p.steps.map((s, i) => {
            const d = places[s.id];
            return (
              <li key={i}>
                {!!s.transfer && (
                  <small>
                    {s.transfer} min {p.mode === "Walk" ? "walk" : "ride"}
                  </small>
                )}
                <div className="at">
                  <time>{s.time}</time>
                  <div>
                    <strong>
                      {s.id.startsWith("C") && <Coffee size={16} />} {s.name}
                    </strong>
                    <p>
                      {s.minutes
                        ? s.minutes + " min · Until " + s.end
                        : i
                          ? "End of trip"
                          : "Meeting point"}
                    </p>
                    {d.detail && (
                      <details>
                        <summary>Visit tips</summary>
                        <p>{d.detail}</p>
                        <p>{d.more}</p>
                        {d.sources.map((url, j) => (
                          <a
                            key={j}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Source {j + 1} ↗{" "}
                          </a>
                        ))}
                      </details>
                    )}
                  </div>
                  {d.url && (
                    <a
                      aria-label={"Map for " + s.name}
                      href={d.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPin size={19} />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="breakdown">
          <h3>Split between 4</h3>
          {Object.entries({
            Entry: p.fee,
            Food: p.food,
            "Travel allowance": p.fare,
            "Group estimate": p.total,
          }).map(([label, v]) => (
            <p key={label}>
              {label}
              <strong>
                {v === null ? "Check price" : money(v)}
                {label === "Group estimate" && p.extra ? " +" : ""}
              </strong>
            </p>
          ))}
          <p>
            Per person{" "}
            <strong>
              {money(p.total / 4)}
              {p.extra ? " +" : ""}
            </strong>
          </p>
          {p.extra && <b>Still to add: {p.extra}.</b>}
        </div>
        <p>{p.tip}</p>
        <p>
          {p.id < 14
            ? "Getting to the first stop and returning home are extra."
            : "Includes the return to the starting point."}{" "}
          Times and costs are estimates.
        </p>
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              set("Copied");
            } catch {
              set("manual");
            }
          }}
        >
          {status === "Copied" ? <Check /> : <Copy size={17} />}{" "}
          {status === "Copied" ? "Copied" : "Copy plan"}
        </button>
        {status === "manual" && (
          <textarea
            aria-label="Plan to copy"
            readOnly
            rows={6}
            onFocus={(e) => e.target.select()}
            value={text}
          />
        )}
      </div>
    </dialog>
  );
}
export function Discover({ f, saved = false }: { f: Picks; saved?: boolean }) {
  const [filter, choose] = useState(0),
    [q, search] = useState(""),
    [active, show] = useState<Trip>(),
    [limit, expand] = useState(6);
  const [cheap, toggle] = useState(false);
  const match = (s: string) => clean(s).includes(clean(q.trim()));
  const items = saved
    ? trips.filter((p) => f.ids.includes(p.id))
    : trips.filter(
        (p) =>
          (filter === 0 ||
            (filter === 1 && p.total < 1200 && !p.extra) ||
            (filter === 2 && p.id >= 14) ||
            (filter === 3 && p.minutes <= 150)) &&
          match(
            [
              p.area,
              p.title,
              ...p.steps.map(
                (s) => places[s.id].name + " " + places[s.id].area,
              ),
            ].join(" "),
          ),
      );
  const shops = cafes.filter(
    ([, c]) => match(c.name + " " + c.area) && (!cheap || cafePrice(c) <= 400),
  );
  const food = filter === 4 && !saved;
  const list = food ? shops : items;
  function change(i: number) {
    choose(i);
    search("");
    expand(6);
    toggle(false);
  }
  return (
    <section className="discover">
      {!saved && (
        <>
          <div className="planner-panel">
            <DestinationCover
              surprise={() => {
                if (food) {
                  const next = shops[Math.floor(Math.random() * shops.length)];
                  search(next[1].area);
                  expand(6);
                } else show(items[Math.floor(Math.random() * items.length)]);
              }}
              disabled={!list.length}
            />
            <div className="find">
              <div className="search-wrap">
                <Search size={20} />
                <input
                  aria-label="Search Pune guides"
                  value={q}
                  onChange={(e) => {
                    search(e.target.value);
                    expand(6);
                  }}
                  placeholder={food ? "Café or area" : "Place, café or area"}
                />
                {q && (
                  <button aria-label="Clear search" onClick={() => search("")}>
                    <X size={18} />
                  </button>
                )}
              </div>
              <button
                className="cafes-btn"
                aria-pressed={food}
                onClick={() => change(food ? 0 : 4)}
              >
                <Coffee size={19} />
                {food ? "Back to plans" : "Café guide"} <span>42</span>
              </button>
            </div>
          </div>
          <div className="resulthead">
            <h2>
              {food ? "Café guide" : "Pune picks"} <Sparkles size={23} />
            </h2>
            <div className="pills">
              {food ? (
                <button aria-pressed={cheap} onClick={() => toggle(!cheap)}>
                  ₹400 or less for two
                </button>
              ) : (
                filters.slice(0, 4).map((a, i) => (
                  <button
                    key={a}
                    aria-pressed={filter === i}
                    onClick={() => change(i)}
                  >
                    {a}
                  </button>
                ))
              )}
            </div>
          </div>
          <p className="found" role="status">
            {list.length}{" "}
            {food
              ? "food stops · Estimated spend for two · Food ideas are illustrative"
              : (items.length === 1 ? "plan" : "plans") +
                " · Group of 4 · + means some costs are unknown"}
          </p>
        </>
      )}
      {f.warning && (
        <p role="alert">
          Bookmarks are temporary because browser storage is unavailable.
        </p>
      )}
      {!list.length && !saved ? (
        <div className="empty">
          <Search />
          <h3>No matches here</h3>
          <p>Try a different place or clear the filters.</p>
          <button className="primary" onClick={() => change(0)}>
            Reset search
          </button>
        </div>
      ) : null}
      <div className="deck">
        {food
          ? shops.slice(0, limit).map(([id, c]) => (
              <article className="card cafeitem" key={id}>
                <Gallery shots={cafePhotos[id]} cafe />
                <div className="cup">
                  <Coffee size={23} />{" "}
                  {isFinite(cafePrice(c))
                    ? money(cafePrice(c)) + " for two"
                    : "Check menu"}
                </div>
                <h3>{c.name}</h3>
                <span className="area">{c.area}</span>
                <p>{c.detail}</p>
                <div className="metrics">
                  <Clock3 size={16} />
                  {c.more.split(" /")[0]}
                  <a target="_blank" rel="noreferrer" href={c.sources[0]}>
                    Listing ↗
                  </a>
                  <a target="_blank" rel="noreferrer" href={c.url}>
                    Map <ArrowUpRight size={15} />
                  </a>
                </div>
              </article>
            ))
          : items
              .slice(0, saved ? undefined : limit)
              .map((p) => <Card p={p} f={f} key={p.id} open={() => show(p)} />)}
      </div>
      {!saved && limit < list.length && (
        <button className="more-trips" onClick={() => expand(limit + 6)}>
          Show more {food ? "cafés" : "plans"} <ChevronRight size={17} />
        </button>
      )}
      {active && <Detail p={active} f={f} close={() => show(undefined)} />}
    </section>
  );
}
