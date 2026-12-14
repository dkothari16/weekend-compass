import { useEffect, useRef, useState } from "react";
import type { Plan } from "../planner/planner";

function groupMessage(plan: Plan) {
  const route = plan.stops
    .map((stop) => `${stop.title} (${stop.minutes} min)`)
    .join(` → ${plan.legMinutes} min → `);
  const split = (plan.total / plan.group).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
  return [
    `${plan.title} · ${plan.stops[0].city}`,
    route,
    `${plan.minutes} min total · ${plan.transport} · ${plan.group} ${plan.group === 1 ? "person" : "people"}`,
    `₹${plan.total.toLocaleString("en-IN")} total · ₹${split} per person`,
    "Demo estimates cover the first stop through the last.",
  ].join("\n");
}

export function CopyPlan({ plan }: { plan: Plan }) {
  return <CopyText message={groupMessage(plan)} />;
}
export function CopyText({
  message,
  label = "Copy plan",
}: {
  message: string;
  label?: string;
}) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  const manualText = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setStatus("ready"), [message]);

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("ready"), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (status === "manual") {
      manualText.current?.focus();
      manualText.current?.select();
    }
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus("copied");
    } catch {
      setStatus("manual");
      manualText.current?.select();
    }
  }

  const copied = status === "copied";
  return (
    <div className="copy-plan">
      <button type="button" className="copy-plan-button" onClick={copy}>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {copied ? (
            <path d="m4 12 5 5L20 6" />
          ) : (
            <>
              <rect x="8" y="8" width="13" height="13" rx="3" />
              <path d="M15 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2" />
            </>
          )}
        </svg>
        {copied ? "Copied!" : label}
      </button>
      <span className="sr" role="status">
        {copied && "Plan copied to clipboard."}
      </span>
      {status === "manual" && (
        <label className="copy-plan-fallback">
          Copy this text for your group chat
          <textarea ref={manualText} rows={6} readOnly value={message} />
        </label>
      )}
    </div>
  );
}
