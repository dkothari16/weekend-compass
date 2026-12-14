import { useEffect, useRef, useState } from "react";
import { Vote, X } from "lucide-react";
import type { Inputs, Plan } from "../planner/planner";
import { money, duration } from "./format";
import { StopImage } from "./Photos";

type Poll = {
  id: string;
  group: number;
  plans: Plan[];
  turn: number;
  counts?: number[];
};
const key = "weekend-compass.poll";
function previous() {
  try {
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}
export function GroupVote({
  draft,
  canStart,
  openPlan,
}: {
  draft: Inputs;
  canStart: boolean;
  openPlan: (plan: Plan) => void;
}) {
  const [id, setId] = useState(previous);
  const [poll, setPoll] = useState<Poll | null>(null);
  const [busy, setBusy] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!poll) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    heading.current?.focus();
  }, [poll, handoff]);

  function remember(value: string) {
    setId(value);
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* In-memory voting still works. */
    }
  }
  async function request(action: "start" | "resume" | "vote", choice?: number) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const payload = action === "start" ? draft : { turn: poll?.turn, choice };
      const response = await fetch(
        "/api/polls" + (action === "start" ? "" : "/" + id),
        action === "resume"
          ? {}
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            },
      );
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 404) {
          remember("");
          dialog.current?.close();
          setPoll(null);
        }
        setError(result.error || "Could not load this vote.");
        return;
      }
      remember(result.id);
      setPoll(result);
      setHandoff(action === "vote" && !result.counts);
    } catch {
      setError("Cannot reach the local server. Try again.");
    } finally {
      setBusy(false);
    }
  }
  if (!canStart && !id && !error) return null;
  const high = poll?.counts ? Math.max(...poll.counts) : 0;
  const winners = poll?.counts?.filter((n) => n === high).length;
  const problem = error && <p role="alert">{error}</p>;
  return (
    <>
      <div className="vote-strip">
        <Vote aria-hidden="true" />
        <div>
          <strong>Let the group decide</strong>
          <p>
            Take turns on this device. Results stay hidden until everyone votes.
          </p>
        </div>
        {id && (
          <button disabled={busy} onClick={() => request("resume")}>
            Last poll
          </button>
        )}
        {canStart && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => request("start")}
          >
            Start a vote
          </button>
        )}
        {!poll && problem}
      </div>
      <dialog
        ref={dialog}
        className="vote-sheet"
        aria-labelledby="vote-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          setPoll(null);
          setError("");
        }}
      >
        {poll && (
          <>
            <button
              aria-label="Close poll"
              className="vote-close"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
            <p>Group vote · {poll.group} people</p>
            <progress
              aria-label="Votes cast"
              max={poll.group}
              value={poll.turn}
            />
            <h2
              key={poll.turn + String(handoff)}
              id="vote-title"
              tabIndex={-1}
              ref={heading}
            >
              {poll.counts
                ? winners === 1
                  ? "Your group’s pick"
                  : "It’s a tie!"
                : handoff
                  ? "Pass to person " + (poll.turn + 1)
                  : "Person " + (poll.turn + 1) + " of " + poll.group}
            </h2>
            {handoff ? (
              <>
                <p>
                  Vote counted. Hand over the device without revealing your
                  pick.
                </p>
                <button className="primary" onClick={() => setHandoff(false)}>
                  Ready to vote
                </button>
              </>
            ) : (
              <>
                <p>
                  {poll.counts
                    ? "Open any plan to see the details."
                    : "Tap one outing to cast your vote."}
                </p>
                {poll.plans.map((p, i) => {
                  const votes = poll.counts?.[i];
                  return (
                    <button
                      key={p.id}
                      className="vote-option"
                      data-winner={votes === high}
                      disabled={busy}
                      onClick={() => {
                        if (!poll.counts) return request("vote", i);
                        dialog.current?.close();
                        openPlan(p);
                      }}
                    >
                      <StopImage stop={p.stops[0]} thumbnail />
                      <span>
                        <strong>{p.title}</strong>
                        <br />
                        {duration(p.minutes)} · {money(p.total / p.group)} each
                        {votes !== undefined && (
                          <b>
                            {votes === high ? "Top pick · " : ""}
                            {votes} {votes === 1 ? "vote" : "votes"}
                          </b>
                        )}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
            {problem}
            {error && (
              <button disabled={busy} onClick={() => request("resume")}>
                Refresh poll
              </button>
            )}
            <small>Local poll · Available for 24 hours · Demo estimates</small>
          </>
        )}
      </dialog>
    </>
  );
}
