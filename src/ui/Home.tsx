import { useState } from "react";
import {
  ArrowRight,
  Clock3,
  MapPin,
  Wallet,
  Users,
  Search,
  Dices,
  Coffee,
  Leaf,
  Landmark,
  Pizza,
  Mountain,
  Timer,
  ChevronDown,
} from "lucide-react";
import {
  Card,
  Detail,
  CafeCard,
  cafes,
  tripPhotos,
  type Trip,
  type Picks,
} from "./Discover";
import { defaults, type Inputs } from "../planner/planner";
import data from "../data/discovery.json";
const moods = [
  { name: "Cafés", filter: 4, Icon: Coffee },
  { name: "Nature", filter: 6, Icon: Leaf },
  { name: "Heritage", filter: 5, Icon: Landmark },
  { name: "Food", filter: 7, Icon: Pizza },
  { name: "Day trips", filter: 2, Icon: Mountain },
  { name: "Quick breaks", filter: 3, Icon: Timer },
];
const scenery = [15, 22, 10];
const sections = [
  { title: "Explore Pune", ids: [1, 2, 3], filter: 0 },
  { title: "Weekend café hopping", ids: [], filter: 4 },
  { title: "Quick escapes", ids: [10, 4], filter: 3 },
  { title: "Beyond the city", ids: [22, 18, 16], filter: 2 },
];
export const homeDefaults = {
  ...defaults,
  minutes: 300,
  budget: 2000,
  group: 4,
};
export function Home({
  f,
  browse,
  customise,
  input,
  update,
  plan,
  areas,
  ready,
}: {
  f: Picks;
  browse: (i: number) => void;
  customise: (id: number) => void;
  input: Inputs;
  update: (i: Inputs) => void;
  plan: (random: boolean) => void;
  areas: string[];
  ready: "loading" | "ready" | "failed";
}) {
  const [active, open] = useState<Trip>();
  const [slide, change] = useState(0);
  const scene = scenery[slide],
    shot = tripPhotos[scene][0];
  const [number, focus] = useState("");
  return (
    <div className="home">
      <section className="horizon">
        <img
          key={scene}
          className="scenery"
          src={"./photos/" + shot.src + ".jpg"}
          alt={shot.label}
          fetchPriority="high"
        />
        <h1>
          Your weekend,{" "}
          <em>
            sorted.
            <svg
              viewBox="0 0 200 16"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M4 13Q76 -2 195 8Q107 4 6 15"
                stroke="currentColor"
                strokeWidth="3"
                fill="currentColor"
                strokeLinecap="round"
              />
            </svg>
          </em>
        </h1>
        <p>Discover more. Spend less. Explore together.</p>
        <form
          className="finder"
          onSubmit={(e) => {
            e.preventDefault();
            plan((e.nativeEvent as SubmitEvent).submitter?.id === "lucky");
          }}
        >
          <div className="query">
            <label>
              <MapPin />
              <span>Where</span>
              <input
                aria-label="Where are you?"
                placeholder="Pune"
                list="local-areas"
                value={input.location}
                onChange={(e) => update({ ...input, location: e.target.value })}
              />
              <datalist id="local-areas">
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </datalist>
            </label>
            <label>
              <Clock3 />
              <span>Available time</span>
              <select
                aria-label="Available time"
                value={input.minutes}
                onChange={(e) => update({ ...input, minutes: +e.target.value })}
              >
                {[
                  30, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600, 720, 1440,
                ].map((n) => (
                  <option key={n} value={n}>
                    {n % 60
                      ? n + " min"
                      : n / 60 + (n === 60 ? " hour" : " hours")}
                  </option>
                ))}
              </select>
              <ChevronDown className="caret" />
            </label>
            {(["budget", "group"] as const).map((k) => {
              const isBudget = k === "budget",
                value = input[k];
              return (
                <label key={k}>
                  {isBudget ? <Wallet /> : <Users />}
                  <span>{isBudget ? "Group budget" : "Group size"}</span>
                  <input
                    type="number"
                    required
                    inputMode="numeric"
                    min={isBudget ? 0 : 1}
                    max={isBudget ? 1000000 : 100}
                    aria-label={isBudget ? "Total budget in INR" : "Group size"}
                    value={Number.isNaN(value) ? "" : value}
                    onFocus={() => focus(k)}
                    onBlur={() => focus("")}
                    onChange={(e) =>
                      update({ ...input, [k]: e.target.valueAsNumber })
                    }
                  />
                  {number !== k && !Number.isNaN(value) && (
                    <b aria-hidden="true">
                      {isBudget
                        ? "₹" + value.toLocaleString("en-IN")
                        : value + (value === 1 ? " person" : " people")}
                    </b>
                  )}
                </label>
              );
            })}
            <button type="submit" className="go" disabled={ready !== "ready"}>
              <Search size={20} />
              Search
            </button>
          </div>
          <button id="lucky" type="submit" disabled={ready !== "ready"}>
            <Dices size={19} />
            Surprise me
          </button>
        </form>
        <div className="scenes">
          {scenery.map((id, i) => (
            <button
              key={id}
              aria-label={"Show " + tripPhotos[id][0].label}
              aria-pressed={slide === i}
              onClick={() => change(i)}
            />
          ))}
        </div>
        <button
          className="scenic-link"
          onClick={() => open(data.trips[scene - 1])}
        >
          <MapPin size={15} />
          {shot.label}
        </button>
      </section>
      {ready === "loading" && (
        <p className="skeleton" role="status">
          Loading demo places…
        </p>
      )}
      {ready === "failed" && (
        <p role="alert">
          Demo places could not be loaded. Refresh to try again or browse the
          guides below.
        </p>
      )}
      <section className="moods">
        <h2>Explore by mood</h2>
        <div>
          {moods.map(({ Icon, name, filter }) => (
            <button key={name} onClick={() => browse(filter)}>
              <Icon size={20} />
              {name}
            </button>
          ))}
        </div>
      </section>
      {f.warning && (
        <p role="alert">
          Bookmarks are temporary because storage is unavailable.
        </p>
      )}
      {sections.map(({ title, ids, filter }) => (
        <section className="collection" key={title}>
          <div className="shelf-title">
            <h2>{title}</h2>
            <button
              aria-label={"View all " + title}
              onClick={() => browse(filter)}
            >
              View all <ArrowRight size={17} />
            </button>
          </div>
          <div className={filter === 3 ? "deck duo" : "deck"}>
            {filter === 4
              ? cafes
                  .slice(0, 3)
                  .map(([id, c]) => <CafeCard key={id} id={id} c={c} />)
              : ids.map((id) => {
                  const p = data.trips[id - 1];
                  return <Card key={id} p={p} f={f} open={() => open(p)} />;
                })}
          </div>
        </section>
      ))}
      {active && (
        <Detail
          p={active}
          f={f}
          customise={customise}
          close={() => open(undefined)}
        />
      )}
    </div>
  );
}
