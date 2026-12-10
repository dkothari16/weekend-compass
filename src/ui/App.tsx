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
import { readSaved, storeSaved } from "./saved";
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
  const [ready, setReady] = useState(false);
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
        setReady(true);
        try {
          setSaved(readSaved(rows));
        } catch {
          setNotice("Saved plans could not be loaded from this browser.");
        }
      })
      .catch(() => {
        if (current)
          setNotice("Demo places could not be loaded. Refresh to try again.");
      });
    return () => {
      current = false;
    };
  }, []);
  function update<K extends keyof Inputs>(key: K, value: Inputs[K]) {
    setDraft({ ...draft, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  }
  function toggle(p: Plan) {
    const next = saved.some((x) => x.id === p.id)
      ? saved.filter((x) => x.id !== p.id)
      : [...saved, p];
    try {
      storeSaved(next);
      setSaved(next);
      setNotice("");
      setAnnouncement(
        next.length > saved.length ? "Plan saved." : "Plan removed.",
      );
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
    <label>
      {label}
      <span className="field">
        <input
          id={key}
          type="number"
          inputMode="numeric"
          value={Number.isNaN(draft[key]) ? "" : draft[key]}
          onChange={(e) => update(key, e.target.valueAsNumber)}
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
    </label>
  );
  return (
    <>
      <header>
        <div className="bar">
          <a
            className="brand"
            href="#planner"
            onClick={() => setLibrary(false)}
          >
            <b>
              <Icon name="compass" />
            </b>
            Weekend Compass
          </a>
          <nav aria-label="Main">
            <button
              className={!library ? "selected" : ""}
              onClick={() => setLibrary(false)}
            >
              Planner
            </button>
            <button
              className={library ? "selected" : ""}
              onClick={() => setLibrary(true)}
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
            <h2>Saved plans</h2>
            <p>Outings saved on this browser.</p>
            {saved.length === 0 ? (
              <div className="empty">
                <Icon name="save" />
                <h3>Your saved list is empty</h3>
                <p>Use the bookmark on an itinerary to keep it here.</p>
                <button onClick={() => setLibrary(false)}>
                  Explore itineraries
                </button>
              </div>
            ) : (
              saved.map((p) => (
                <PlanCard key={p.id} plan={p} saved toggle={() => toggle(p)} />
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

                    setAnnouncement(
                      `${planOutings(places, draft).length} itineraries found.`,
                    );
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
                  <button className="primary" disabled={!ready}>
                    <Icon name="compass" />
                    View itineraries
                  </button>
                </form>
              </details>
              <p className="dataset">
                Real Pune locations · Demo prices and travel times.
              </p>
            </aside>
            <section className="results" id="results" tabIndex={-1}>
              <div className="resulthead">
                <h2>Your itineraries</h2>
                <span>
                  {plans.length} {plans.length === 1 ? "match" : "matches"}
                </span>
              </div>
              {valid && (
                <p className="criteria">
                  {draft.location.trim() || "Pune"} · {draft.minutes} min ·{" "}
                  {money(draft.budget)} budget · {draft.group}{" "}
                  {draft.group === 1 ? "person" : "people"}
                </p>
              )}
              {!ready ? (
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
