import { useEffect, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  MapPin,
  Map,
  Compass,
  Info,
  Sparkles,
} from "lucide-react";
import { Discover, usePicks } from "./Discover";
import { CalendarDays } from "lucide-react";
import { GroupVote } from "./GroupVote";
import { demoProvider, serverProvider } from "../data/provider";
import { defaults, planOutings, validate } from "../planner/planner";
import type { Inputs, Place, Plan } from "../planner/planner";
import { readSaved, changeBookmark, savedKey } from "./saved";
import { DestinationCover, PhotoCredits } from "./Photos";
import { PlanCard, PlanDialog } from "./PlanCard";
import { Filters, Activities } from "./Filters";
import { ThemeSwitch } from "./ThemeSwitch";

const backend = !!document.querySelector('meta[name="weekend-api"]');
const provider = backend ? serverProvider : demoProvider;

export default function App() {
  const [discover, setDiscover] = useState(true);
  const picks = usePicks();
  const [places, setPlaces] = useState<Place[]>([]);
  const [load, setLoad] = useState<"loading" | "ready" | "failed">("loading");
  const [unavailable, setUnavailable] = useState(0);
  const [submission, setSubmission] = useState(0);
  const [draft, setDraft] = useState<Inputs>(defaults);
  const [saved, setSaved] = useState<Plan[]>([]);
  const count = picks.ids.length + saved.length;
  const [library, setLibrary] = useState(false);
  const [notice, setNotice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [selection, setSelection] = useState<{
    plan: Plan;
    random: boolean;
  } | null>(null);
  useEffect(() => {
    let current = true;
    provider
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
    setDiscover(false);
    setLibrary(show);
    requestAnimationFrame(() =>
      document
        .getElementById(show ? "saved-heading" : "results")
        ?.focus({ preventScroll: true }),
    );
  }

  function editField(field: string) {
    setDiscover(false);
    setLibrary(false);
    requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLDetailsElement>(".filters");
      if (panel) panel.open = true;
      document.getElementById(field)?.focus();
    });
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
      if (library && !add) {
        setSelection(null);
        requestAnimationFrame(() => {
          const buttons =
            document.querySelectorAll<HTMLButtonElement>(".library .bookmark");
          (
            buttons[Math.min(index, buttons.length - 1)] ??
            document.getElementById("saved-heading")
          )?.focus();
        });
      }
    } catch {
      setNotice(
        "This browser could not save the change. Check available storage or browser permissions.",
      );
    }
  }
  const plans = planOutings(places, draft);
  const firstError = Object.keys(validate(draft))[0];
  function surprise() {
    const choices = plans.filter((p) => p.id !== selection?.plan.id);
    if (choices.length === 0) return;
    setSelection({
      plan: choices[Math.floor(Math.random() * choices.length)],
      random: true,
    });
  }
  function renderCards(items: Plan[]) {
    return (
      <div className="deck">
        {items.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            inLibrary={library}
            saved={saved.some((x) => x.id === p.id)}
            toggle={() => toggle(p)}
            open={() => setSelection({ plan: p, random: false })}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <header>
        <div className="bar">
          <a
            className="brand"
            href="#planner"
            aria-label="Weekend Compass"
            onClick={() => {
              setLibrary(false);
              setDiscover(true);
            }}
          >
            <span className="brand-mark">
              <Compass size={30} strokeWidth={2.2} />
            </span>
            <span>
              Weekend <b>Compass</b>
            </span>
          </a>
          <nav aria-label="Main">
            <button
              aria-label="Discover"
              aria-current={discover ? "page" : undefined}
              onClick={() => {
                setLibrary(false);
                setDiscover(true);
              }}
            >
              <Map size={19} />
              Discover
            </button>
            <button
              aria-label="Planner"
              aria-current={!discover && !library ? "page" : undefined}
              onClick={() => showLibrary(false)}
            >
              <CalendarDays size={19} />
              Planner
            </button>
            <button
              aria-label={"Saved plans " + count}
              aria-current={library ? "page" : undefined}
              onClick={() => showLibrary(true)}
            >
              <Bookmark size={18} />
              Saved
              <span className="count">{count}</span>
            </button>
          </nav>
          <div className="tools">
            {discover ? (
              <span className="city-label">
                <MapPin size={17} />
                Pune
              </span>
            ) : (
              <button
                className="location"
                aria-label={
                  "Edit city or area, " + (draft.location.trim() || "Pune")
                }
                onClick={() => editField("area")}
              >
                <MapPin size={18} />
                <span>{draft.location.trim() || "Pune"}</span>
                <ChevronDown size={15} />
              </button>
            )}
            <ThemeSwitch />
          </div>
        </div>
      </header>
      <main id="planner">
        {notice && !selection && (
          <p className="notice" role="alert">
            {notice}
          </p>
        )}
        <div className="sr" role="status">
          {announcement}
        </div>
        {discover ? (
          <Discover key="discover" f={picks} />
        ) : library ? (
          <section className="library">
            <h1 id="saved-heading" tabIndex={-1}>
              Saved plans
            </h1>
            <p>Bookmarked on this browser · Demo estimates</p>
            {unavailable > 0 && (
              <p>
                {unavailable} stored{" "}
                {unavailable === 1 ? "entry is" : "entries are"} unavailable and
                preserved in this browser.
              </p>
            )}
            {!!picks.ids.length && <Discover key="saved" saved f={picks} />}
            {count === 0 ? (
              <div className="empty">
                <Bookmark />
                <h2>Save an outing for later</h2>
                <p>Tap the bookmark on a plan to keep it here.</p>
                <button className="primary" onClick={() => showLibrary(false)}>
                  Explore itineraries
                </button>
              </div>
            ) : (
              renderCards(saved)
            )}
          </section>
        ) : (
          <>
            <div className="planner-panel">
              <DestinationCover surprise={surprise} disabled={!plans.length} />
              <Filters
                ready={load === "ready"}
                draft={draft}
                change={setDraft}
                areas={["Pune", ...new Set(places.map((p) => p.area))]}
                submit={() => {
                  setSubmission((n) => n + 1);
                  document.getElementById("results")?.focus();
                }}
              />
            </div>
            <section
              id="results"
              aria-labelledby="result-heading"
              tabIndex={-1}
            >
              <div className="resulthead">
                <h2 id="result-heading">
                  Plans for you <Sparkles size={24} aria-hidden="true" />
                </h2>
                <Activities
                  value={draft.preference}
                  select={(preference) => setDraft({ ...draft, preference })}
                />
              </div>
              <div role="status" className="sr" aria-atomic="true">
                <span key={submission}>
                  {load === "ready" && !firstError
                    ? `${plans.length} ${plans.length === 1 ? "itinerary" : "itineraries"} found.`
                    : ""}
                </span>
              </div>
              {backend && load === "ready" && (
                <GroupVote
                  draft={draft}
                  canStart={plans.length >= 2 && draft.group >= 2}
                  openPlan={(plan) => setSelection({ plan, random: false })}
                />
              )}
              {load === "failed" ? (
                <p role="alert">
                  Demo places could not be loaded. Refresh to try again.
                </p>
              ) : load === "loading" ? (
                <p>Loading demo places…</p>
              ) : firstError ? (
                <div className="empty">
                  <h3>Check your outing details</h3>
                  <p>
                    Enter a valid time, budget and group size to see matching
                    plans.
                  </p>
                  <button onClick={() => editField(firstError)}>
                    Edit details
                  </button>
                </div>
              ) : plans.length ? (
                renderCards(plans)
              ) : (
                <div className="empty">
                  <MapPin />
                  <h3>No outings fit this search</h3>
                  <p>
                    Try Pune, Old City, Saras Baug or Deccan. Select All plans,
                    allow more time or increase the group budget.
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      setDraft(defaults);
                      setAnnouncement("Pune demo itineraries restored.");
                      document.getElementById("results")?.focus();
                    }}
                  >
                    Show Pune demo plans
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <footer>
        <span>
          <Info size={15} />
          Pune demo · Prices and times are estimates
        </span>
        <PhotoCredits />
      </footer>
      {selection && (
        <PlanDialog
          plan={selection.plan}
          saved={saved.some((p) => p.id === selection.plan.id)}
          inLibrary={library}
          toggle={() => toggle(selection.plan)}
          close={() => setSelection(null)}
          notice={notice}
          random={selection.random}
          roll={plans.length > 1 ? surprise : undefined}
        />
      )}
    </>
  );
}
