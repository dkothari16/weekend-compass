import type { Plan } from "../planner/planner";
import { StopPhotos } from "./Photos";
import { Icon } from "./Icon";
export const money = (v: number) => "₹" + v.toLocaleString("en-IN");
export function PlanCard({
  plan: p,
  saved,
  inLibrary = false,
  toggle,
}: {
  plan: Plan;
  saved: boolean;
  inLibrary?: boolean;
  toggle: () => void;
}) {
  const variant = `${p.group} ${p.group === 1 ? "person" : "people"} · ${p.transport}`;
  return (
    <article className="card">
      <StopPhotos stops={p.stops} theme={p.theme} />
      <div className="cardbody">
        <div className="area">
          <Icon name="pin" />
          {p.area}
        </div>
        <h3>{p.title}</h3>
        <button
          type="button"
          className={"bookmark " + (saved ? "active" : "")}
          aria-label={(saved ? "Unsave " : "Save ") + p.title + ", " + variant}
          aria-pressed={saved}
          onClick={toggle}
        >
          <Icon name="save" />
        </button>
        <p className="stopnames">{p.stops.map((s) => s.title).join("  ›  ")}</p>
        <p className="stopnames">{variant}</p>
        {inLibrary && <small>Current estimates</small>}
        <div className="metrics">
          <span>
            <Icon name="clock" />
            {p.minutes} min
          </span>
          <span>
            <Icon name="wallet" />
            {money(p.total)} group
          </span>
        </div>
      </div>
      <details>
        <summary>Itinerary details</summary>
        <div className="details">
          <h4>Stops &amp; timing</h4>
          <ol>
            {p.stops.map((s, i) => (
              <li key={s.id}>
                {i > 0 && (
                  <small>
                    {p.legMinutes} min by {p.transport.toLowerCase()} from the
                    previous stop
                  </small>
                )}
                {s.title} · {s.minutes} min visit
                <small>
                  Group entry {money(s.entry * p.group)} · food{" "}
                  {money(s.food * p.group)}
                </small>
              </li>
            ))}
          </ol>
          <p>
            {p.visit} min visiting + {p.travel} min travelling ={" "}
            <b>{p.minutes} min</b>
          </p>
          <h4>
            Group costs · {p.group} {p.group === 1 ? "person" : "people"}
          </h4>
          <p>
            Entry {money(p.entry)} + food {money(p.food)} + transport{" "}
            {money(p.transportCost)} = <b>{money(p.total)}</b>
          </p>
          <h4>Why this outing?</h4>
          <p>
            {p.stops.length === 2
              ? "Two stops in one neighbourhood"
              : "A short, single-stop option"}{" "}
            for {p.theme.toLowerCase()}.{" "}
            {inLibrary
              ? "Times and costs use the current dataset."
              : "Fits your time and group budget."}
          </p>
          <h4>Assumptions</h4>
          <p>
            Start at the first stop and finish at the last. Arrival and return
            journeys are extra. Demo entry and food estimates are per person.{" "}
            {p.transport === "Bus"
              ? "Bus costs ₹15 per person per leg, with 20 min allowed."
              : p.transport === "Walking"
                ? "Walking is free, with 15 min per leg."
                : "Allow 10 min per leg and ₹60 per auto, with up to three people per auto."}
          </p>
        </div>
      </details>
    </article>
  );
}
