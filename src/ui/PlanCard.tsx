import { useLayoutEffect, useRef } from "react";
import {
  Heart,
  Clock3,
  Dices,
  MapPin,
  Route,
  X,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import type { Plan } from "../planner/planner";
import { StopImage, StopPhotos } from "./Photos";
import { CopyPlan } from "./CopyPlan";
import { activityIcons } from "./Filters";
import { duration, money, people } from "./format";

type PlanActions = {
  plan: Plan;
  saved: boolean;
  inLibrary: boolean;
  toggle: () => void;
};

function BookmarkButton({
  plan,
  saved,
  toggle,
  withText = false,
}: Omit<PlanActions, "inLibrary"> & { withText?: boolean }) {
  const variant = people(plan.group) + " · " + plan.transport;
  return (
    <button
      type="button"
      className={`${withText ? "save-action" : "bookmark"} ${saved ? "active" : ""}`}
      aria-label={(saved ? "Unsave " : "Save ") + plan.title + ", " + variant}
      aria-pressed={saved}
      onClick={toggle}
    >
      <Heart size={19} fill={saved ? "currentColor" : "none"} />
      {withText && (saved ? "Saved" : "Save plan")}
    </button>
  );
}

export function PlanCard({
  plan: p,
  saved,
  inLibrary,
  toggle,
  open,
}: PlanActions & { open: () => void }) {
  const first = p.stops[0];
  const Icon = activityIcons[first.theme];
  return (
    <article className="card">
      <div className="picture">
        <StopPhotos stops={p.stops} />
        <span className={"tag " + first.theme.toLowerCase()}>
          <Icon size={15} />
          {p.theme}
        </span>
        <BookmarkButton plan={p} saved={saved} toggle={toggle} />
      </div>
      <div className="cardbody">
        <div className="area">
          <MapPin size={15} />
          {p.area}
          <span>·</span>
          {p.stops.length} {p.stops.length === 1 ? "stop" : "stops"}
        </div>
        <h3>
          <button type="button" onClick={open}>
            {p.title}
          </button>
        </h3>
        <p className="stopnames">
          {p.stops.length === 1
            ? first.theme + " in " + first.city
            : p.stops.map((s) => s.title).join("  ›  ")}
        </p>
        {!inLibrary && (
          <small className="group-estimate">
            {money(p.total)} total for {people(p.group)}
          </small>
        )}
        {inLibrary && (
          <p className="saved-info">
            {people(p.group)} · {p.transport} <small>Current estimates</small>
          </p>
        )}
        <div className="metrics">
          <span>
            <Clock3 size={17} />
            {duration(p.minutes)}
          </span>
          <span className="price">
            {p.total === 0 ? "Free" : money(p.total / p.group)}
            {p.total > 0 && <small>/ person</small>}
          </span>
          <button
            className="open-plan"
            type="button"
            onClick={open}
            aria-label={"View itinerary for " + p.title}
          >
            View plan <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

function Timing({ plan: p }: { plan: Plan }) {
  return (
    <ol className="stops">
      {p.stops.map((s, index) => (
        <li key={s.id}>
          {index > 0 && (
            <div className="leg">
              <Route size={16} />
              {p.legMinutes} min{" "}
              {p.transport === "Walking"
                ? "walk"
                : "by " + p.transport.toLowerCase()}{" "}
              from the previous stop
            </div>
          )}
          <div className="visit">
            <StopImage stop={s} thumbnail />
            <div>
              <strong>{s.title}</strong>
              <small>
                Entry {money(s.entry * p.group)} · Food{" "}
                {money(s.food * p.group)} for the group
              </small>
            </div>
            <b>{s.minutes} min</b>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PlanDialog({
  plan: p,
  saved,
  inLibrary,
  toggle,
  close,
  random,
  roll,
  notice,
}: PlanActions & {
  close: () => void;
  random: boolean;
  notice: string;
  roll?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="route-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="plan-sheet">
        <div className="sheet-top">
          <span>
            {random ? <Sparkles size={18} /> : <MapPin size={18} />}
            {random ? "Your surprise pick" : p.area + ", " + p.stops[0].city}
          </span>
          <button
            className="close"
            type="button"
            onClick={close}
            aria-label="Close itinerary"
          >
            <X size={21} />
          </button>
        </div>
        <div key={p.id} className="route-content">
          <h2 id="route-title" aria-live="polite">
            {p.title}
          </h2>
          <p className="route-context">
            {people(p.group)} · {p.transport} · {duration(p.minutes)} total
          </p>
          <Timing plan={p} />
          <div className="bill">
            <h3>
              Split the cost{" "}
              <strong>
                {money(p.total / p.group)} <small>each</small>
              </strong>
            </h3>
            <dl>
              <div>
                <dt>Entry</dt>
                <dd>{money(p.entry)}</dd>
              </div>
              <div>
                <dt>Food</dt>
                <dd>{money(p.food)}</dd>
              </div>
              <div>
                <dt>Travel</dt>
                <dd>{money(p.transportCost)}</dd>
              </div>
              <div>
                <dt>Group total</dt>
                <dd>{money(p.total)}</dd>
              </div>
            </dl>
          </div>
          <p className="why">
            {p.stops.length === 1
              ? "A short stop for " + p.theme.toLowerCase()
              : "Two " + p.theme.toLowerCase() + " stops in one neighbourhood"}
            .{" "}
            {inLibrary
              ? "These are current estimates."
              : "Fits your time and group budget."}
          </p>
          <details className="assumptions">
            <summary>How the demo estimates work</summary>
            <p>
              {p.visit} min visiting + {p.travel} min travelling. Demo times and
              costs cover the first stop through the last. Getting there and
              back is extra.
            </p>
            <p>
              Entry and food scale with group size.{" "}
              {p.transport === "Bus"
                ? "Allow 20 min and ₹15 per person for each bus trip."
                : p.transport === "Walking"
                  ? "Allow 15 min for each walk, at no cost."
                  : "Allow 10 min and ₹60 per auto per trip, with up to three people per auto."}
            </p>
          </details>
        </div>
        {notice && (
          <p role="alert" className="notice">
            {notice}
          </p>
        )}
        <div className="sheet-actions">
          <BookmarkButton plan={p} saved={saved} toggle={toggle} withText />
          <CopyPlan key={p.id} plan={p} />
        </div>
        {random && roll && (
          <button
            className="reroll"
            type="button"
            onClick={() => {
              roll();
              dialog.current?.scrollTo(0, 0);
            }}
          >
            <Dices size={19} />
            Pick another plan
          </button>
        )}
      </div>
    </dialog>
  );
}
