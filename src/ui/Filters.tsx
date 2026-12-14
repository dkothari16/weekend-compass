import { useRef, useState } from "react";
import {
  Clock3,
  Wallet,
  Users,
  Footprints,
  Bus,
  CarFront,
  SlidersHorizontal,
  Compass,
  Landmark,
  Trees,
  Coffee,
  CircleCheck,
  MapPin,
  ChevronDown,
  RotateCcw,
  Minus,
  Plus,
} from "lucide-react";
import { defaults, modes, themes, validate } from "../planner/planner";
import type { Inputs, Theme } from "../planner/planner";
import { duration, money, people } from "./format";

export const activityIcons = {
  Anything: Compass,
  Heritage: Landmark,
  Outdoors: Trees,
  Food: Coffee,
};
const transportIcons = { Walking: Footprints, Bus, "Auto-rickshaw": CarFront };

export function Activities({
  value,
  select,
}: {
  value: Theme;
  select: (value: Theme) => void;
}) {
  return (
    <fieldset className="activities">
      <legend className="sr">Activity preference</legend>
      {themes.map((theme) => {
        const Icon = activityIcons[theme];
        return (
          <label key={theme}>
            <input
              type="radio"
              name="activity"
              value={theme}
              checked={value === theme}
              onChange={() => select(theme)}
            />
            <span>
              {theme !== "Anything" && <Icon aria-hidden="true" size={17} />}
              {theme === "Anything" ? "All plans" : theme}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

type FilterProps = {
  draft: Inputs;
  change: (draft: Inputs) => void;
  areas: string[];
  submit: () => void;
  ready: boolean;
};

export function Filters({ draft, change, areas, submit, ready }: FilterProps) {
  const [touched, setTouched] = useState<
    Partial<Record<keyof Inputs, boolean>>
  >({});
  const panel = useRef<HTMLDetailsElement>(null);
  const TransportIcon = transportIcons[draft.transport];
  function update(patch: Partial<Inputs>) {
    change({ ...draft, ...patch });
  }

  function numberField(key: "minutes" | "budget" | "group", label: string) {
    const group = key === "group";
    const error = touched[key] && issues[key];
    return (
      <div className="number-field">
        <label htmlFor={key}>{label}</label>
        <div className={group ? "stepper" : "field"}>
          {group && (
            <button
              type="button"
              aria-label="Remove one person"
              disabled={!(draft.group > 1)}
              onClick={() => update({ group: draft.group - 1 })}
            >
              <Minus size={17} />
            </button>
          )}
          <input
            type="number"
            inputMode="numeric"
            id={key}
            value={Number.isNaN(draft[key]) ? "" : draft[key]}
            onChange={(e) => update({ [key]: e.target.valueAsNumber })}
            onBlur={() =>
              setTouched((current) => ({ ...current, [key]: true }))
            }
            aria-invalid={!!error}
            aria-describedby={error ? key + "Error" : undefined}
          />
          {group && (
            <button
              type="button"
              aria-label="Add one person"
              disabled={!(draft.group < 100)}
              onClick={() => update({ group: draft.group + 1 })}
            >
              <Plus size={17} />
            </button>
          )}
        </div>
        {error && (
          <small className="error" id={key + "Error"}>
            {error}
          </small>
        )}
      </div>
    );
  }
  const issues = validate(draft);
  return (
    <details className="filters" ref={panel}>
      <summary>
        <span className="summary-field">
          <Clock3 />
          <span>
            Time available
            <b>{issues.minutes ? "Check time" : duration(draft.minutes)}</b>
          </span>
        </span>
        <span className="summary-field">
          <Wallet />
          <span>
            Group budget
            <b>{issues.budget ? "Check budget" : money(draft.budget)}</b>
          </span>
        </span>
        <span className="summary-field">
          <Users />
          <span>
            Group size<b>{issues.group ? "Check size" : people(draft.group)}</b>
          </span>
        </span>
        <span className="summary-field">
          <TransportIcon />
          <span>
            Transport<b>{draft.transport}</b>
          </span>
        </span>
        <span className="edit">
          <SlidersHorizontal size={18} />
          <span>Edit filters</span>
        </span>
      </summary>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTouched({ minutes: true, budget: true, group: true });
          const first = Object.keys(issues)[0];
          if (first) {
            document.getElementById(first)?.focus();
            return;
          }
          if (panel.current) panel.current.open = false;
          submit();
        }}
      >
        <div className="form-fields">
          <div>
            <label htmlFor="area">
              City or area <span className="optional">(optional)</span>
            </label>
            <div className="field">
              <MapPin aria-hidden="true" size={18} />
              <input
                id="area"
                value={draft.location}
                placeholder="Pune"
                list="areas"
                autoComplete="off"
                onChange={(e) => update({ location: e.target.value })}
              />
            </div>
            <datalist id="areas">
              {areas.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          {numberField("minutes", "Available time (min)")}
          {numberField("budget", "Group budget (₹)")}
          {numberField("group", "Group size")}
          <div>
            <label htmlFor="mode">Transport</label>
            <div className="field mode">
              <select
                id="mode"
                value={draft.transport}
                onChange={(e) =>
                  update({ transport: e.target.value as Inputs["transport"] })
                }
              >
                {modes.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" size={18} />
            </div>
          </div>
        </div>
        <div className="presets">
          <span>Quick picks</span>
          <button type="button" onClick={() => update({ minutes: 180 })}>
            3 hours
          </button>
          <button type="button" onClick={() => update({ budget: 2000 })}>
            ₹2,000 total
          </button>
          <button type="button" onClick={() => update({ minutes: 60 })}>
            1-hour break
          </button>
          <button
            type="button"
            disabled={!!issues.group}
            onClick={() => update({ budget: draft.group * 100 })}
          >
            ₹100 each
          </button>
          <button type="button" onClick={() => update({ budget: 0 })}>
            Free plans
          </button>
          <button
            className="reset"
            type="button"
            onClick={() => {
              change(defaults);
              setTouched({});
            }}
          >
            <RotateCcw size={15} />
            Reset
          </button>
          <button className="primary" disabled={!ready}>
            <CircleCheck size={18} /> View itineraries
          </button>
        </div>
      </form>
    </details>
  );
}
