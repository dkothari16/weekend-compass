import { useEffect, useState } from "react";
import { demoProvider } from "../data/provider";
import {
  defaults,
  modes,
  planOutings,
  themes,
  validate,
} from "../planner/planner";
import type { Inputs, Place, Plan } from "../planner/planner";
import { readSaved, changeBookmark, savedKey } from "./saved";
import { DestinationCover, PhotoCredits } from "./Photos";
import { Icon } from "./Icon";
import { PlanCard, money } from "./PlanCard";

import { ThemeSwitch } from "./ThemeSwitch";
const activityIcons = {
  Anything: "compass",
  Heritage: "arch",
  Outdoors: "tree",
  Food: "cafe",
} as const;
export default function App() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [load, setLoad] = useState<"loading" | "ready" | "failed">("loading");
  const [unavailable, setUnavailable] = useState(0);
  const [submission, setSubmission] = useState(0);
  const [draft, setDraft] = useState<Inputs>(defaults);
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({});
  const [saved, setSaved] = useState<Plan[]>([]),
    [library, setLibrary] = useState(false);
  const [notice, setNotice] = useState(""),
    [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    let current = true;
    demoProvider
      .listPlaces()
      .then((rows) => {
        if (!current) return;
        setPlaces(rows);
        setLoad("ready");
      })
      .catch(() => {
        if (current) setLoad("failed");
      });
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (load !== "ready") return;
    function refresh() {
      try {
        const snapshot = readSaved(places);
        setSaved(snapshot.plans);
        setUnavailable(snapshot.unavailable);
        setNotice("");
      } catch {
        setNotice(
          "Saved plans could not be read. A new save requires a backup of unreadable data first.",
        );
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === savedKey || event.key === null) refresh();
    }
    refresh();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [load, places]);

  function showLibrary(show: boolean) {
    setLibrary(show);
    requestAnimationFrame(() =>
      document.getElementById(show ? "saved-heading" : "results")?.focus(),
    );
  }
  function update<K extends keyof Inputs>(key: K, value: Inputs[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (errors[key]) setErrors({ ...errors, [key]: validate(next)[key] });
  }
  async function toggle(p: Plan) {
    const index = saved.findIndex((x) => x.id === p.id);
    const add = index < 0;
    try {
      const write = () => changeBookmark(places, p, add);
      const next = navigator.locks
        ? await navigator.locks.request(savedKey, write)
        : write();
      setSaved(next.plans);
      setUnavailable(next.unavailable);
      setNotice(
        next.backupKey
          ? "Previous unreadable bookmarks were backed up in this browser under " +
              next.backupKey
          : "",
      );
      setAnnouncement(add ? "Plan saved." : "Plan removed.");
      if (library && !add)
        requestAnimationFrame(() => {
          const buttons =
            document.querySelectorAll<HTMLButtonElement>(".library .bookmark");
          (
            buttons[Math.min(index, buttons.length - 1)] ??
            document.getElementById("saved-heading")
          )?.focus();
        });
    } catch {
      setNotice(
        "This browser could not save the change. Check available storage or browser permissions.",
      );
    }
  }
  const plans = planOutings(places, draft);
  const valid = Object.keys(validate(draft)).length === 0;
  const numberField = (
    key: "minutes" | "budget" | "group",
    label: string,
    unit?: string,
  ) => (
    <div>
      <label htmlFor={key}>
        {label}
        {unit ? " (" + unit + ")" : ""}
      </label>
      <span className="field">
        <input
          id={key}
          type="number"
          inputMode="numeric"
          value={Number.isNaN(draft[key]) ? "" : draft[key]}
          onChange={(e) => update(key, e.target.valueAsNumber)}
          onBlur={() =>
            setErrors((current) => ({
              ...current,
              [key]: validate(draft)[key],
            }))
          }
          aria-invalid={!!errors[key]}
          aria-describedby={errors[key] ? key + "Error" : undefined}
        />
        {unit && <span>{unit}</span>}
      </span>
      {errors[key] && (
        <small className="error" id={key + "Error"}>
          {errors[key]}
        </small>
      )}
    </div>
  );
  return (
    <>
      <header>
        <div className="bar">
          <a
            className="brand"
            href="#planner"
            onClick={() => showLibrary(false)}
          >
            <b>
              <Icon name="compass" />
            </b>
            Weekend Compass
          </a>
          <nav aria-label="Main">
            <button
              aria-current={!library ? "page" : undefined}
              className={!library ? "selected" : ""}
              onClick={() => showLibrary(false)}
            >
              Planner
            </button>
            <button
              aria-current={library ? "page" : undefined}
              className={library ? "selected" : ""}
              onClick={() => showLibrary(true)}
            >
              <Icon name="save" />
              Saved plans <i>{saved.length}</i>
            </button>
            <ThemeSwitch />
          </nav>
        </div>
      </header>
      <main id="planner">
        <DestinationCover />
        {notice && <p role="alert">{notice}</p>}
        <div className="sr" role="status">
          {announcement}
        </div>
        {library ? (
          <section className="library">
            <h2 id="saved-heading" tabIndex={-1}>
              Saved plans
            </h2>
            {unavailable > 0 && (
              <p>
                {unavailable} stored{" "}
                {unavailable === 1 ? "entry is" : "entries are"} unavailable and
                preserved in this browser.
              </p>
            )}
            <p>Outings saved on this browser.</p>
            {saved.length === 0 ? (
              <div className="empty">
                <Icon name="save" />
                <h3>Your saved list is empty</h3>
                <p>Use the bookmark on an itinerary to keep it here.</p>
                <button onClick={() => showLibrary(false)}>
                  Explore itineraries
                </button>
              </div>
            ) : (
              saved.map((p) => (
                <PlanCard
                  key={p.id}
                  plan={p}
                  saved
                  inLibrary
                  toggle={() => toggle(p)}
                />
              ))
            )}
          </section>
        ) : (
          <div className="workspace">
            <aside>
              <details className="filters">
                <summary>
                  <span>
                    <Icon name="sliders" />
                    Customize your outing
                  </span>
                  <small>
                    {draft.location.trim() || "Pune"} · {draft.transport}
                  </small>
                </summary>
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    const issues = validate(draft);
                    setErrors(issues);
                    const first = Object.keys(issues)[0];
                    if (first) {
                      document.getElementById(first)?.focus();
                      return;
                    }

                    setSubmission((n) => n + 1);
                    document.getElementById("results")?.focus();
                  }}
                >
                  <label>
                    City or area <span className="optional">optional</span>
                    <span className="field">
                      <Icon name="pin" />
                      <input
                        list="areas"
                        placeholder="Pune"
                        value={draft.location}
                        onChange={(e) => update("location", e.target.value)}
                      />
                    </span>
                  </label>
                  <datalist id="areas">
                    {["Pune", ...new Set(places.map((s) => s.area))].map(
                      (s) => (
                        <option key={s}>{s}</option>
                      ),
                    )}
                  </datalist>
                  <div className="two">
                    {numberField("minutes", "Available time", "min")}
                    {numberField("budget", "Group budget", "₹")}
                  </div>
                  <fieldset className="activities">
                    <legend>Activity preference</legend>
                    <div>
                      {themes.map((t) => (
                        <label key={t}>
                          <input
                            type="radio"
                            name="activity"
                            value={t}
                            checked={draft.preference === t}
                            onChange={() => update("preference", t)}
                          />
                          <span>
                            <Icon name={activityIcons[t]} />
                            {t}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="two">
                    {numberField("group", "Group size")}
                    <label>
                      Transport
                      <select
                        value={draft.transport}
                        onChange={(e) =>
                          update(
                            "transport",
                            e.target.value as Inputs["transport"],
                          )
                        }
                      >
                        {modes.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <button className="primary" disabled={load !== "ready"}>
                    <Icon name="compass" />
                    View itineraries
                  </button>
                </form>
              </details>
              <p className="dataset">
                Real Pune locations · Demo prices and travel times.
              </p>
            </aside>
            <section
              className="results"
              aria-labelledby="result-heading"
              id="results"
              tabIndex={-1}
            >
              <div className="resulthead">
                <h2 id="result-heading">Your itineraries</h2>
                <span aria-hidden="true">
                  {plans.length} {plans.length === 1 ? "match" : "matches"}
                </span>
              </div>
              <div role="status" className="sr" aria-atomic="true">
                <span key={submission}>
                  {load === "ready" && valid
                    ? `${plans.length} ${plans.length === 1 ? "itinerary" : "itineraries"} found.`
                    : ""}
                </span>
              </div>
              {valid && (
                <p className="criteria">
                  {draft.location.trim() || "Pune"} · {draft.minutes} min ·{" "}
                  {money(draft.budget)} budget · {draft.group}{" "}
                  {draft.group === 1 ? "person" : "people"}
                </p>
              )}
              {load === "failed" ? (
                <p role="alert">
                  Demo places could not be loaded. Refresh to try again.
                </p>
              ) : load === "loading" ? (
                <p>Loading demo places…</p>
              ) : !valid ? (
                <div className="empty">
                  <h3>Check your outing details</h3>
                  <p>
                    Enter a valid time, budget and group size to see matching
                    plans.
                  </p>
                </div>
              ) : plans.length ? (
                <div className="deck">
                  {plans.map((p) => (
                    <PlanCard
                      key={p.id}
                      plan={p}
                      saved={saved.some((x) => x.id === p.id)}
                      toggle={() => toggle(p)}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <Icon name="route" />
                  <h3>No outings fit this search</h3>
                  <p>
                    Try Pune, Old City, Saras Baug or Deccan. Pick “Anything”
                    for more options, allow more time or increase the group
                    budget.
                  </p>
                  <button
                    onClick={() => {
                      setDraft(defaults);

                      setErrors({});
                      setAnnouncement("Pune demo itineraries restored.");
                    }}
                  >
                    Show Pune demo plans
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <footer>
        Weekend Compass <PhotoCredits />
      </footer>
    </>
  );
}
