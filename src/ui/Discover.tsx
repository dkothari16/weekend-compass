import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  WandSparkles,
  Clock3,
  Coffee,
  Heart,
  Car,
  ArrowLeft,
  Share2,
  MapPin,
  Search,
  Mountain,
  Footprints,
  X,
  ChevronRight,
  Sparkles,
  Route,
  Check,
  ChevronLeft,
} from "lucide-react";
import data from "../data/discovery.json";
import gallery from "../data/gallery.json";
import { stopPhoto } from "./stopPhotos";
import { duration, money } from "./format";
import "./discover.css";

export type Trip = (typeof data.trips)[number];
type Place = typeof data.places.A1;
const places: Record<string, Place> = data.places;
type Shot = { src: string; label: string };
export const tripPhotos: Record<number, Shot[]> = gallery.trips;
const cafePhotos: Record<string, Shot[]> = gallery.cafes;
const featured = ["C3", "C14", "C16", "C5", "C4", "C15", "C20", "C41"];
export const cafes = [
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
  "Heritage",
  "Outdoors",
  "Food",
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
export type Picks = ReturnType<typeof usePicks>;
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
      <Heart size={19} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
function Gallery({ shots, cafe = false }: { shots: Shot[]; cafe?: boolean }) {
  const [index, setIndex] = useState(0);
  const photo = shots[index];
  const touch = useRef(0);
  const multiple = shots.length > 1;
  return (
    <div
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const delta = e.changedTouches[0].clientX - touch.current;
        if (multiple && Math.abs(delta) > 55)
          setIndex(
            (index + (delta < 0 ? 1 : -1) + shots.length) % shots.length,
          );
      }}
      className={cafe ? "photo-strip cafe-visual" : "photo-strip stop-photo"}
    >
      <img
        src={"./photos/" + photo.src + ".jpg"}
        key={photo.src}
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
export function Card({ p, f, open }: { p: Trip; f: Picks; open: () => void }) {
  const stops = p.steps.filter((s) => s.id !== "H" && s.id !== "F");
  return (
    <article className="card discovery-card" data-trip={p.id}>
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
          {p.area} · {stops.length} {stops.length === 1 ? "stop" : "stops"} ·{" "}
          {p.mode}
        </div>
        <h3>
          <button onClick={open}>{p.title}</button>
        </h3>
        <p className="stopnames sr">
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
export function Detail({
  p,
  f,
  close,
  customise,
}: {
  customise: (source: number) => void;
  p: Trip;
  f: Picks;
  close: () => void;
}) {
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
      <div className="detail-grid">
        <div className="detail-story">
          <div className="picture">
            <Gallery key={p.id} shots={tripPhotos[p.id]} />
            <Mark p={p} f={f} />
            <button
              className="bookmark exit"
              onClick={() => ref.current?.close()}
              aria-label="Close itinerary"
            >
              <ArrowLeft size={19} />
            </button>
          </div>
          <div className="plan-sheet">
            <div className="area">
              PUNE · PLAN {String(p.id).padStart(2, "0")} ·{" "}
              {duration(p.minutes)} · {p.mode}
            </div>
            <h2 id="trip-title">{p.title}</h2>
            <h3>About this outing</h3> <p>{p.notes}</p>
            <h3>Itinerary</h3>
            <ol className="time-list">
              {p.steps.map((s, i) => {
                const d = places[s.id];
                const shot = stopPhoto(s.id);
                return (
                  <li key={i}>
                    {!!s.transfer && (
                      <small>
                        {p.mode === "Walk" ? (
                          <Footprints size={15} />
                        ) : (
                          <Car size={15} />
                        )}{" "}
                        {s.transfer} min {p.mode === "Walk" ? "walk" : "ride"}
                      </small>
                    )}
                    <div className="at">
                      <span className="stop-index">{i + 1}</span>
                      {shot ? (
                        <img
                          className="step-shot"
                          src={"./photos/" + shot.src + ".jpg"}
                          alt={shot.label}
                        />
                      ) : (
                        <span className="step-shot">
                          <MapPin />
                        </span>
                      )}
                      <div>
                        <time>
                          {s.time}
                          {s.minutes ? " – " + s.end : ""}
                        </time>
                        <strong>
                          {s.id.startsWith("C") && <Coffee size={16} />}{" "}
                          {s.name}
                        </strong>
                        <p>
                          {s.minutes
                            ? s.minutes + " min visit"
                            : i
                              ? "End of trip"
                              : "Meeting point"}
                        </p>
                        {d.more?.includes("INR") && (
                          <p className="guide-fee">
                            {d.more
                              .split("/")
                              .find((part) => part.includes("INR"))
                              ?.trim()
                              .replace("INR ", "₹")}
                          </p>
                        )}
                        {shot?.label.includes("Area view") && (
                          <span className="illustrative">Area view</span>
                        )}
                        {shot?.label.startsWith("Food idea") && (
                          <small className="illustrative">
                            Illustrative food photo
                          </small>
                        )}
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
            <h3>Travel tips</h3>
            <p>{p.tip}</p>
          </div>
        </div>
        <div className="overview-wrap">
          <aside className="overview">
            <h3>{p.area}</h3>
            <p>
              {p.start} – {p.end} · {duration(p.minutes)} · {p.mode}
            </p>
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
            <h4>Good to know</h4>
            <p>
              {p.id < 14
                ? "Getting to the first stop and returning home are extra."
                : "Includes the return to the starting point."}{" "}
              Times and costs are estimates.
            </p>
          </aside>
          <div className="guide-actions">
            {" "}
            <button
              className="primary mine-start"
              onClick={() => customise(p.id)}
            >
              <WandSparkles size={18} />
              Customise Plan
            </button>
            <button
              className="primary copy-guide"
              title="Copy this plan to share"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  set("Copied");
                } catch {
                  set("manual");
                }
              }}
            >
              {status === "Copied" ? <Check /> : <Share2 size={17} />}{" "}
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
        </div>
      </div>
    </dialog>
  );
}
export function Discover({
  f,
  saved = false,
  initial = 0,
  customise,
}: {
  customise: (source: number) => void;
  f: Picks;
  saved?: boolean;
  initial?: number;
}) {
  const [filter, choose] = useState(initial),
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
            (filter === 3 && p.minutes <= 150) ||
            (filter === 5 && [1, 2, 12, 16, 17, 18, 19, 20].includes(p.id)) ||
            (filter === 6 &&
              [4, 5, 6, 10, 11, 13, 14, 15, 18, 19, 20, 21, 22].includes(
                p.id,
              )) ||
            (filter === 7 && [2, 3, 4, 5, 10, 13].includes(p.id))) &&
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
            <div className="discover-heading">
              <div>
                <h1>{food ? "Pune cafés" : "Discover Pune"}</h1>
                <p>
                  {food
                    ? "Find a break along your route."
                    : "From a two-hour city walk to a day in the hills."}
                </p>
              </div>
              <button
                className="primary"
                onClick={() => {
                  if (food) {
                    search(
                      shops[Math.floor(Math.random() * shops.length)][1].name,
                    );
                    expand(6);
                  } else show(items[Math.floor(Math.random() * items.length)]);
                }}
                disabled={!list.length}
              >
                <Sparkles size={17} />
                Surprise me
              </button>
            </div>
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
                filters.map((a, i) =>
                  i === 4 ? null : (
                    <button
                      key={a}
                      aria-pressed={filter === i}
                      onClick={() => {
                        choose(i);
                        expand(6);
                      }}
                    >
                      {a}
                    </button>
                  ),
                )
              )}
            </div>
          </div>
          <div className="found">
            <p role="status">
              {list.length}{" "}
              {food
                ? "food stops · Estimated spend for two · Food ideas are illustrative"
                : (items.length === 1 ? "plan" : "plans") +
                  " · Group of 4 · + means some costs are unknown"}
            </p>
            {(filter !== 0 || q) && (
              <button onClick={() => change(0)}>Reset filters</button>
            )}
          </div>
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
          ? shops
              .slice(0, limit)
              .map(([id, c]) => <CafeCard id={id} key={id} c={c} />)
          : items
              .slice(0, saved ? undefined : limit)
              .map((p) => <Card p={p} f={f} key={p.id} open={() => show(p)} />)}
      </div>
      {!saved && limit < list.length && (
        <button className="more-trips" onClick={() => expand(limit + 6)}>
          Show more {food ? "cafés" : "plans"} <ChevronRight size={17} />
        </button>
      )}
      {active && (
        <Detail
          customise={customise}
          p={active}
          f={f}
          close={() => show(undefined)}
        />
      )}
    </section>
  );
}

export function CafeCard({ id, c }: { id: string; c: Place }) {
  return (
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
  );
}
