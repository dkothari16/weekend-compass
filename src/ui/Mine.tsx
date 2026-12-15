import { cover, Suggestions, StopPicker, type Selection } from "./Smart";
import { Plus, Coffee, ArrowLeftRight } from "lucide-react";
import { stopPhoto } from "./stopPhotos";
import { useState, useEffect } from "react";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Trash2,
  Undo2,
  RotateCcw,
  Bookmark,
  Copy,
  Pencil,
  Clock3,
  Wallet,
  Route,
  Check,
  AlertCircle,
  MapPin,
} from "lucide-react";
import {
  calculate,
  guide,
  initial,
  reorder,
  time,
  type Mine,
} from "../planner/itinerary";
import { readMine, writeMine, mineKey } from "./mineStorage";
import { CopyText } from "./CopyPlan";
import { duration, money, people } from "./format";
import { saturday } from "../planner/smart";
import data from "../data/discovery.json";
import "./mine.css";

function load() {
  try {
    return { items: readMine(localStorage), warning: "" };
  } catch {
    return {
      items: [] as Mine[],
      warning:
        "Cannot read personal itineraries. Existing storage will be preserved.",
    };
  }
}
export function useMine() {
  const [collection, set] = useState(load);
  const [active, edit] = useState<Mine | null>(null);
  const [base, baseline] = useState<Mine | null>(null);
  const dirty = !!active && JSON.stringify(active) !== JSON.stringify(base);
  useEffect(() => {
    function refresh(e: StorageEvent) {
      if (!e.key || e.key === mineKey) set(load());
    }
    function unload(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("storage", refresh);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("beforeunload", unload);
    };
  }, [dirty]);
  function leave() {
    if (dirty && !confirm("Discard unsaved itinerary changes?")) return false;
    edit(null);
    return true;
  }
  function open(item: Mine | number) {
    if (!leave()) return false;
    const p =
      typeof item === "number"
        ? initial(item, crypto.randomUUID(), saturday())
        : item;
    edit(p);
    baseline(p);
    return true;
  }
  function save(p: Mine, remove = false) {
    try {
      const items = writeMine(localStorage, p, remove);
      set({ items, warning: "" });
      if (active?.id === p.id) baseline(p);
      return true;
    } catch {
      set({
        ...collection,
        warning:
          "Could not update local storage. Check available space and browser permissions.",
      });
      return false;
    }
  }
  return { ...collection, active, edit, leave, open, save, dirty };
}
type Library = ReturnType<typeof useMine>;
type Shot = { label: string; src: string };
const photo = (s: Shot) => "./photos/" + s.src + ".jpg";
function message(p: Mine) {
  const c = calculate(p),
    t = guide(p.source);
  return [
    p.name + " · " + p.date,
    people(+p.group) + " · " + t.mode + " · Finish by " + p.finish,
    ...c.timeline.map(
      (s, i) =>
        (i
          ? (s.travel === "" ? "Travel TBD" : s.travel + " min travel") + " → "
          : "") +
        time(s.arrival) +
        "–" +
        time(s.departure) +
        " " +
        s.name +
        " (" +
        s.visit +
        " min)",
    ),
    (c.unknown ? "At least " : "") +
      duration(c.elapsed) +
      " · " +
      (c.unknown
        ? "Travel incomplete"
        : c.spare! < 0
          ? "Over time"
          : "On schedule"),
    (c.missing ? "Incomplete estimate" : "Estimate") +
      " " +
      money(c.total) +
      " · " +
      money(c.total / +p.group) +
      " each · Budget " +
      money(+p.budget) +
      (c.left! < 0 ? " (over budget)" : ""),
    c.missing ? "Check blank costs before deciding." : "",
    t.extra ? "Check " + t.extra + " against your estimates." : "",
    c.review ? "Recheck transport allowance." : "",
    "Weekend Compass · Pune · Verify opening hours and prices.",
  ]
    .filter(Boolean)
    .join("\n");
}
export function MyTrips({
  mine,
  open,
}: {
  mine: Library;
  open: (p: Mine) => void;
}) {
  return (
    <div className="mine my-list">
      <h2>My Itineraries</h2>
      {mine.warning && <p role="alert">{mine.warning}</p>}
      {!mine.items.length && (
        <p>Choose Customise Plan in Discover to save a personal itinerary.</p>
      )}
      {mine.items.map((p) => (
        <article className="my-row" key={p.id}>
          <img alt="" src={photo(cover(p.source))} />
          <div>
            <h3>{p.name}</h3>
            <small>
              {p.date} · {people(+p.group)} · {p.stops.length}{" "}
              {p.stops.length === 1 ? "stop" : "stops"}
            </small>
          </div>
          <div className="mine-actions">
            <button onClick={() => open(p)}>
              <Pencil />
              Edit
            </button>
            <button
              onClick={() => {
                const name = prompt("Rename itinerary", p.name)?.trim();
                if (name && name.length <= 80) mine.save({ ...p, name });
                else if (name) alert("Use at most 80 characters.");
              }}
            >
              Rename
            </button>
            <button
              onClick={() =>
                mine.save({
                  ...p,
                  id: crypto.randomUUID(),
                  name: p.name.slice(0, 73) + " (copy)",
                })
              }
            >
              <Copy />
              Duplicate
            </button>
            <button
              onClick={() => {
                if (confirm("Delete “" + p.name + "”?")) mine.save(p, true);
              }}
            >
              <Trash2 />
              Delete
            </button>
            <CopyText message={message(p)} label="Copy for WhatsApp" />
          </div>
        </article>
      ))}
    </div>
  );
}
function Field({
  label,
  value,
  on,
  type = "number",
  min = 0,
  step = "1",
  max,
}: {
  label: string;
  value: string;
  on: (s: string) => void;
  type?: string;
  min?: number;
  step?: string;
  max?: number;
}) {
  return (
    <label className="mine-field">
      {label}
      <input
        type={type}
        value={value}
        min={type === "number" ? min : undefined}
        max={max}
        step={type === "number" ? step : undefined}
        placeholder="TBD"
        onChange={(e) => on(e.target.value)}
      />
    </label>
  );
}
function Signal({ state, text }: { state: string; text: string }) {
  const Icon = state === "ok" ? Check : AlertCircle;
  return (
    <span className={"signal " + state}>
      <Icon size={16} />
      {text}
    </span>
  );
}
export function Editor({
  mine,
  plan: p,
  back,
}: {
  mine: Library;
  plan: Mine;
  back: () => void;
}) {
  const [choice, pick] = useState<Selection | null>(null);
  const [history, stack] = useState<Mine[]>([]);
  const [saved, notify] = useState(false);
  const [editing, select] = useState<number | null>(null);
  const t = guide(p.source),
    c = calculate(p);
  const initialDate = useState(saturday)[0];
  useEffect(() => {
    document
      .querySelector<HTMLElement>(".mine-banner h1")
      ?.focus({ preventScroll: true });
  }, []);
  function change(patch: Partial<Mine>) {
    stack([...history.slice(-49), p]);
    mine.edit({ ...p, ...patch });
    notify(false);
  }
  function undo() {
    if (history.length) {
      mine.edit(history.at(-1)!);
      stack(history.slice(0, -1));
      notify(false);
      select(null);
    }
  }
  function save() {
    if (!c.errors.length) notify(mine.save(p));
  }
  const canSave = !c.errors.length;
  const budgetLabel =
    c.left === null
      ? "Enter budget"
      : c.left < 0
        ? money(-c.left) + " over"
        : c.missing
          ? "Check costs"
          : money(c.left) + " left";
  const timeLabel =
    c.spare === null
      ? "Check times"
      : c.spare < 0
        ? duration(-c.spare) + " over"
        : c.unknown
          ? "Travel missing"
          : duration(c.spare) + " spare";
  const button = (
    <button className="primary mine-save" disabled={!canSave} onClick={save}>
      {saved ? <Check /> : <Bookmark />}
      {saved ? "Saved to My Itineraries" : "Save itinerary"}
    </button>
  );
  return (
    <section className="mine editor">
      <div className="mine-actions mine-top">
        <button onClick={back}>
          <ArrowLeft />
          Planner
        </button>
        <button disabled={!history.length} onClick={undo}>
          <Undo2 />
          Undo
        </button>
        <button
          onClick={() => {
            change(
              initial(p.source, p.id, p.source === 8 ? p.date : initialDate),
            );
            select(null);
          }}
        >
          <RotateCcw />
          Reset
        </button>
      </div>
      <div className="mine-banner">
        <img alt={cover(p.source).label} src={photo(cover(p.source))} />
        <div>
          <span>
            <MapPin size={15} />
            {t.area} · MAKE IT MINE
          </span>
          <h1 tabIndex={-1}>
            <input
              aria-label="Itinerary name"
              maxLength={80}
              value={p.name}
              onChange={(e) => change({ name: e.target.value })}
            />
            <Pencil size={19} />
          </h1>
        </div>
      </div>
      <div className="mine-settings">
        <Field
          label="Outing date"
          type="date"
          value={p.date}
          on={(date) => change({ date })}
        />
        <Field
          label="Start"
          type="time"
          value={p.start}
          on={(start) => change({ start })}
        />
        <Field
          label="Finish by"
          type="time"
          value={p.finish}
          on={(finish) => change({ finish })}
        />
        <Field
          label="People"
          min={1}
          max={100}
          value={p.group}
          on={(group) => change({ group, confirmed: false })}
        />
        <Field
          label="Group budget (₹)"
          value={p.budget}
          step=".01"
          on={(budget) => change({ budget })}
        />
      </div>
      {c.errors.length > 0 && (
        <p className="mine-error" role="alert">
          {c.errors.join(" ")}
        </p>
      )}
      {mine.warning && <p role="alert">{mine.warning}</p>}
      <Suggestions
        plan={p}
        apply={(plan) => {
          change(plan);
          select(null);
        }}
      />
      {choice && (
        <StopPicker
          plan={p}
          choice={choice}
          close={() => pick(null)}
          apply={(next) => {
            pick(null);
            select(null);
            change(next);
          }}
        />
      )}
      <div className="mine-grid">
        <div>
          <div className="mine-heading">
            <h2>Your timeline</h2>
            <span>
              {p.stops.length} {p.stops.length === 1 ? "stop" : "stops"} ·{" "}
              {t.mode}
            </span>
          </div>
          <div className="insert-tools">
            <button
              onClick={() =>
                pick({ at: p.stops.length, replace: false, coffee: false })
              }
            >
              <Plus size={17} />
              Add stop
            </button>
            <button
              onClick={() =>
                pick({
                  at: Math.min(1, p.stops.length),
                  replace: false,
                  coffee: true,
                })
              }
            >
              <Coffee size={17} />
              Café break
            </button>
          </div>
          <ol className="mine-stops">
            {c.timeline.map((s, i) => {
              const shot = stopPhoto(s.id);
              const place = (data.places as Record<string, { more: string }>)[
                s.id
              ];
              const edit = (patch: Partial<(typeof p.stops)[number]>) =>
                change({
                  stops: p.stops.map((row, j) =>
                    i === j ? { ...row, ...patch } : row,
                  ),
                });
              const expanded = editing === s.index;
              const price = place?.more
                ?.split("/")
                .find((v) => v.includes("INR"))
                ?.trim()
                .replace("INR ", "₹");
              return (
                <li key={s.index}>
                  {i > 0 && (
                    <label className="mine-leg">
                      <Route size={16} />
                      {t.mode}
                      <input
                        aria-label={"Travel to " + s.name + " (min)"}
                        type="number"
                        min="0"
                        max="1440"
                        placeholder="TBD"
                        value={s.travel}
                        onChange={(e) => edit({ travel: e.target.value })}
                      />
                      min {s.travel === "" && <b>Enter travel time</b>}
                    </label>
                  )}
                  <div className="mine-stop">
                    <span className="mine-num">{i + 1}</span>
                    {shot ? (
                      <img alt={shot.label} src={photo(shot)} />
                    ) : (
                      <div className="mine-icon">
                        <MapPin />
                      </div>
                    )}
                    <div className="mine-info">
                      <strong>
                        {time(s.arrival)} – {time(s.departure)}
                      </strong>
                      <h3>{s.name}</h3>
                      <small>
                        {s.visit || "—"} min visit{price ? " · " + price : ""}
                        {shot?.label.startsWith("Food idea")
                          ? " · Illustrative photo"
                          : shot?.label.includes("Area view")
                            ? " · Area view"
                            : ""}
                      </small>
                    </div>
                    <div className="mine-actions">
                      <button
                        aria-label={"Move " + s.name + " up"}
                        disabled={!i}
                        onClick={() => change(reorder(p, i, -1))}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        aria-label={"Move " + s.name + " down"}
                        disabled={i === p.stops.length - 1}
                        onClick={() => change(reorder(p, i, 1))}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        aria-label={"Edit " + s.name}
                        aria-expanded={expanded}
                        onClick={() => select(expanded ? null : s.index)}
                      >
                        <Pencil />
                        Edit
                      </button>
                      <button
                        aria-label={"Remove " + s.name}
                        disabled={p.stops.length === 1}
                        onClick={() => change(reorder(p, i, null))}
                      >
                        <Trash2 />
                      </button>
                    </div>
                    <div className="stop-tools">
                      <button
                        onClick={() =>
                          pick({
                            at: i,
                            replace: true,
                            coffee: s.id.startsWith("C"),
                          })
                        }
                        aria-label={"Replace " + s.name}
                      >
                        <ArrowLeftRight size={15} />
                        Replace
                      </button>
                      <button
                        onClick={() =>
                          pick({ at: i + 1, replace: false, coffee: false })
                        }
                        aria-label={"Add after " + s.name}
                      >
                        <Plus size={15} />
                        Add after
                      </button>
                      {place &&
                        "url" in place &&
                        typeof place.url === "string" &&
                        place.url && (
                          <a href={place.url} target="_blank" rel="noreferrer">
                            Map ↗
                          </a>
                        )}
                    </div>
                    {expanded && (
                      <div className="mine-detail">
                        <Field
                          label="Visit duration (min)"
                          value={s.visit}
                          max={1440}
                          on={(visit) => edit({ visit })}
                        />
                        <p>
                          Guide estimate ·{" "}
                          {place?.more || "No separate price listed"}. Costs are
                          entered for the outing.
                        </p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="route-note">
            New legs need travel times. Check the map before setting minutes.
            Review admission and meal costs after changes.
          </p>
          <details className="mine-notes">
            <summary>Original guide notes</summary>
            <p>
              {t.notes} {t.tip}
            </p>
          </details>
        </div>
        <aside
          id="mine-totals"
          className="mine-summary"
          aria-label="Outing summary"
        >
          <h2>Plan summary</h2>
          <div aria-live="polite">
            <div className="mine-line">
              <span>
                <Clock3 />
                Finish · {time(c.end)}
              </span>
              <Signal state={c.timeStatus} text={timeLabel} />
            </div>
            <p>
              {c.unknown ? "At least " : ""}
              {duration(c.elapsed)} total
              {c.unknown ? " · New legs need times" : ""}
            </p>
            <div className="mine-line">
              <span>
                <Wallet />
                {money(c.total)}
                {c.missing ? " +" : ""}
              </span>
              <Signal state={c.budgetStatus} text={budgetLabel} />
            </div>
            <p>
              {c.group
                ? money(c.total / c.group) +
                  (c.missing ? " + per person" : " per person")
                : "Check group size"}
              {c.missing
                ? " · Incomplete estimate" +
                  (c.left !== null && c.left >= 0
                    ? " · " + money(c.left) + " before adjustments"
                    : "")
                : ""}
            </p>
          </div>
          <div className="mine-costs">
            <Field
              label="Entry each (₹)"
              value={p.entry}
              step=".01"
              on={(entry) => change({ entry })}
            />
            <Field
              label="Food each (₹)"
              value={p.food}
              step=".01"
              on={(food) => change({ food })}
            />
            <Field
              label="Transport total (₹)"
              value={p.fare}
              step=".01"
              on={(fare) => change({ fare, confirmed: false })}
            />
            <Field
              label="Other total (₹)"
              value={p.extras}
              step=".01"
              on={(extras) => change({ extras })}
            />
          </div>
          <p>
            Entry and food are per person. Café estimates use half the cost for
            two. Transport stays fixed. Blank costs are unknown.
          </p>
          {t.extra && (
            <p className="mine-alert">
              Guide reminder · Check {t.extra}. Fill blank fields or enter zero
              if an item no longer applies.
            </p>
          )}
          {c.review && (
            <label className="mine-alert">
              <input
                type="checkbox"
                onChange={() => change({ confirmed: true })}
              />{" "}
              Confirm transport covers this group and route
            </label>
          )}
          {button}
          {canSave && (
            <CopyText message={message(p)} label="Copy for WhatsApp" />
          )}
        </aside>
      </div>
      <div className="mine-dock">
        <a
          className={
            (c.left !== null && c.left < 0) || (c.spare !== null && c.spare < 0)
              ? "danger"
              : c.unknown || c.missing
                ? "pending"
                : ""
          }
          href="#mine-totals"
        >
          {c.unknown || c.missing ? "Check summary" : "Summary"} · {time(c.end)}{" "}
          · {money(c.total)}
          {c.missing ? " +" : ""}
        </a>
        {button}
      </div>
    </section>
  );
}
