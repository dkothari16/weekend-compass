import { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Leaf,
  Landmark,
  Coffee,
  Mountain,
  Sun,
  ArrowRight,
  Clock3,
  Users,
  SlidersHorizontal,
  Plus,
  ArrowLeftRight,
  Route,
  Search,
  X,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  saturday,
  recommend,
  interests,
  valid,
  defaults,
  choices,
  improvements,
  type Request,
} from "../planner/smart";
import { areas, zone, places } from "../planner/catalog";
import { calculate, type Mine } from "../planner/itinerary";
import { stopPhoto } from "./stopPhotos";
import { duration, money, people } from "./format";
import gallery from "../data/gallery.json";
import "./smart.css";
const photos: Record<number, { src: string; label: string }[]> = gallery.trips;
export function cover(source: number) {
  if (source === 2003) return photos[3][1];
  return source > 1000 && source < 2000
    ? stopPhoto("C" + (source - 1000))!
    : photos[source % 1000][0];
}
const icons = [Leaf, Landmark, Coffee, Mountain, Sun];
export function Smart({
  q,
  set,
  open,
}: {
  q: Request;
  set: (s: Request) => void;
  open: (m: Mine) => void;
}) {
  const [page, paginate] = useState(0);
  function patch(s: Partial<Request>) {
    show(false);
    set({ ...q, ...s });
    paginate(0);
  }
  const matches = recommend(q, saturday());
  const complete = matches.filter((r) => !r.c.missing),
    pending = matches.filter((r) => r.c.missing);
  const [review, show] = useState(false);
  const list = review && pending.length ? pending : complete;
  const offset = page * 3 < list.length ? page * 3 : 0;
  const number = (
    k: "minutes" | "budget" | "group",
    label: string,
    min: number,
    max: number,
    Icon: typeof Clock3,
  ) => (
    <label>
      <span>
        <Icon />
        {label}
      </span>
      <input
        aria-label={label}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isNaN(q[k]) ? "" : q[k]}
        onChange={(e) => patch({ [k]: e.target.valueAsNumber })}
      />
    </label>
  );
  return (
    <section className="smart">
      <div className="smart-lead">
        <div>
          <span className="smart-kicker">
            <Sparkles size={16} />
            Smart planner
          </span>
          <h1>Make a day of it.</h1>
          <p>
            Start with a neighbourhood, then pick what you’re in the mood for.
          </p>
        </div>
        <button
          onClick={() => {
            set(defaults);
            paginate(0);
            show(false);
          }}
        >
          <SlidersHorizontal size={16} />
          Reset
        </button>
      </div>
      <div className="smart-filters">
        <div className="smart-fields">
          <label>
            <span>
              <MapPin />
              Start area
            </span>
            <input
              list="starts"
              placeholder="All Pune"
              aria-label="Start area"
              value={q.area}
              onFocus={(e) => e.target.select()}
              onChange={(e) => patch({ area: e.target.value })}
            />
            <datalist id="starts">
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </datalist>
          </label>
          {number("minutes", "Time (min)", 1, 1440, Clock3)}
          {number("budget", "Group budget (₹)", 0, 1000000, Wallet)}
          {number("group", "People", 1, 100, Users)}
          <label>
            <span>
              <Route />
              Transport
            </span>
            <select
              aria-label="Transport"
              value={q.mode}
              onChange={(e) => patch({ mode: e.target.value })}
            >
              {["Any", "Walk", "Cab", "Car"].map((m) => (
                <option value={m} key={m}>
                  {m === "Walk" ? "Walking" : m}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="smart-moods">
          <strong>Interests</strong>
          {interests.map((name, i) => {
            const Icon = icons[i],
              on = q.interests.includes(name);
            return (
              <button
                key={name}
                aria-pressed={on}
                onClick={() =>
                  patch({
                    interests: on
                      ? q.interests.filter((v) => v !== name)
                      : [...q.interests, name],
                  })
                }
              >
                <Icon size={17} />
                {name}
              </button>
            );
          })}
        </div>
      </div>
      {!valid(q) ? (
        <p role="alert" className="smart-error">
          Use whole numbers for 1–1,440 minutes, ₹0–10,00,000 and 1–100 people.
        </p>
      ) : (
        <>
          <div className="smart-results">
            <h2 aria-live="polite">
              {list === pending
                ? "Check these estimates"
                : complete.length +
                  " " +
                  (complete.length === 1 ? "match" : "matches") +
                  " for you"}
            </h2>
            {pending.length > 0 && (
              <button
                aria-pressed={list === pending}
                onClick={() => {
                  show(!review);
                  paginate(0);
                }}
              >
                {list === pending
                  ? "Back to matches"
                  : pending.length + " need a price check"}{" "}
                <ArrowRight size={17} />
              </button>
            )}
          </div>
          <p className="smart-hint">
            {list === pending
              ? "These guides have unconfirmed costs or transport. They may exceed your budget."
              : "Estimates start at the first stop. Getting there is extra. All selected interests must match."}
          </p>
          {!list.length ? (
            <div className="empty">
              <Search />
              <h3>No complete match</h3>
              <p>
                Try fewer interests, a bigger budget or a longer outing. For day
                trips, start at Pune Station.
              </p>
              <button
                className="primary"
                onClick={() => {
                  set(defaults);
                  show(false);
                  paginate(0);
                }}
              >
                Explore all Pune
              </button>
            </div>
          ) : (
            <div className="deck smart-deck">
              {list.slice(offset, offset + 3).map(({ p, c, t, tags, area }) => {
                const shot = cover(p.source);
                return (
                  <article key={p.source} className="card smart-card">
                    <div className="smart-picture">
                      <img
                        src={"./photos/" + shot.src + ".jpg"}
                        alt={shot.label}
                      />
                      <span>
                        {shot.label.startsWith("Food idea")
                          ? "Illustrative photo"
                          : t.id >= 3000
                            ? "Free visit"
                            : t.id >= 2000
                              ? "Short route"
                              : t.id >= 1000
                                ? "Café break"
                                : t.mode === "Walk"
                                  ? "City walk"
                                  : t.mode + " trip"}
                      </span>
                    </div>
                    <div className="smart-body">
                      <small>
                        <MapPin size={15} />
                        {area} · {duration(c.elapsed)} · {t.steps.length}{" "}
                        {t.steps.length === 1 ? "stop" : "stops"}
                      </small>
                      <h3>{p.name}</h3>
                      <p>
                        {t.steps.length === 1
                          ? places[t.steps[0].id].area
                          : t.steps.map((s) => s.name).join(" → ")}
                      </p>
                      <div className="smart-why">
                        {tags.length ? tags.join(" + ") + " · " : ""}
                        {c.missing
                          ? t.extra || "Confirm the group fare"
                          : duration(c.spare!) + " spare"}
                      </div>
                      <div className="smart-price">
                        <div>
                          <strong>
                            {money(c.total)}
                            {c.missing ? " +" : ""}
                          </strong>{" "}
                          for {people(q.group)}
                          <small>
                            {money(c.total / q.group)}
                            {c.missing ? " +" : ""} each
                          </small>
                        </div>
                        <button
                          className="primary"
                          aria-label={"Edit " + p.name}
                          onClick={() =>
                            open({ ...p, id: crypto.randomUUID() })
                          }
                        >
                          Edit trip <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {list.length > 3 && (
            <div className="smart-pages">
              <button disabled={!offset} onClick={() => paginate(page - 1)}>
                Previous
              </button>
              {offset + 1}–{Math.min(offset + 3, list.length)} of {list.length}
              <button
                disabled={offset + 3 >= list.length}
                onClick={() => paginate(page + 1)}
              >
                Next <ArrowRight size={15} />
              </button>
            </div>
          )}
        </>
      )}
      <p className="smart-hint">
        Pune demo · Based on local guides and café listings. Opening hours,
        bookings and traffic aren’t checked. Dates are editable. Friday skywatch
        uses the Friday after the suggested Saturday.
      </p>
    </section>
  );
}
export function Suggestions({
  plan,
  apply,
}: {
  plan: Mine;
  apply: (p: Mine) => void;
}) {
  const tips = improvements(plan);
  if (!tips.length) return null;
  return (
    <section className="smart-tips">
      <strong>
        <Sparkles size={17} />
        Ways to adjust
      </strong>
      {tips.map((tip, i) => (
        <div key={i}>
          <p>
            <b>{tip.text}</b> · {tip.note}
          </p>
          <button onClick={() => apply(tip.plan)}>Apply</button>
        </div>
      ))}
    </section>
  );
}
export type Selection = { at: number; replace: boolean; coffee: boolean };
export function StopPicker({
  plan,
  choice,
  close,
  apply,
}: {
  plan: Mine;
  choice: Selection;
  close: () => void;
  apply: (p: Mine) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [at, position] = useState(choice.at),
    [term, search] = useState(""),
    [coffee, filter] = useState(choice.coffee);
  const c = calculate(plan);
  const list = choices(plan, at, choice.replace, coffee, term);
  return (
    <dialog
      className="stop-picker"
      ref={ref}
      onClose={close}
      aria-label="Find a stop"
    >
      <div className="picker-controls">
        <div>
          <h2>
            {choice.replace ? "Replace " + c.timeline[at].name : "Add a stop"}
          </h2>
          <button aria-label="Close stop picker" onClick={close}>
            <X />
          </button>
        </div>
        {!choice.replace && (
          <label>
            Position
            <select value={at} onChange={(e) => position(+e.target.value)}>
              <option value={0}>First stop</option>
              {c.timeline.map((s, i) => (
                <option key={s.index} value={i + 1}>
                  After {i + 1}. {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div>
          <input
            aria-label="Search stops"
            placeholder="Search by place or area"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <button aria-pressed={coffee} onClick={() => filter(!coffee)}>
            <Coffee size={16} />
            Cafés
          </button>
        </div>
        <p>
          Same-area suggestions first. Check travel for new connections. Café
          prices are half the listed cost for two.
        </p>
      </div>
      {!list.length && (
        <p className="smart-hint">
          No other stops match. Try a different area or clear the café filter.
        </p>
      )}
      {list.map(({ id, local, next, price, duration: mins, after }) => {
        const shot = stopPhoto(id),
          place = places[id];
        return (
          <div className="picker-option" key={id}>
            {shot ? (
              <img
                loading="lazy"
                src={"./photos/" + shot.src + ".jpg"}
                alt={shot.label}
              />
            ) : (
              <span>
                <MapPin />
              </span>
            )}
            <div>
              <small>
                {local ? "Same area · " : ""}
                {zone(id)}
                {shot?.label.startsWith("Food idea")
                  ? " · Illustrative photo"
                  : ""}
              </small>
              <h3>{place.name}</h3>
              <p>
                {mins ? duration(mins) : "Set visit time"} ·{" "}
                {price === null ? "Check price" : money(price) + " each"}
              </p>
              <small>
                {after.left !== null && after.left < 0 ? "Over budget · " : ""}
                {after.spare !== null && after.spare < 0 ? "Over time · " : ""}
                {after.missing ? "Review costs" : money(after.total) + " group"}
                {after.unknown ? " · Travel TBD" : ""}
              </small>
              <details>
                <summary>About this stop</summary>
                <p>
                  {place.detail} {place.more}
                </p>
                <a href={place.url} target="_blank" rel="noreferrer">
                  Open map ↗
                </a>
              </details>
            </div>
            <button
              aria-label={
                (choice.replace ? "Use " : "Add ") +
                place.name +
                " " +
                place.area
              }
              onClick={() => apply(next)}
            >
              {choice.replace ? <ArrowLeftRight /> : <Plus />}
            </button>
          </div>
        );
      })}
    </dialog>
  );
}
