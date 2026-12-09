import { cn } from "@/lib/cn";
import { Check } from "lucide-react";

/** Horizontal track progress: navy filled when done, yellow ring when current, outline when upcoming. */
export function TrackProgress({ steps, current, className, label = "Progress" }: { steps: string[]; current: number; className?: string; label?: string }) {
  return (
    <nav aria-label={label} className={cn("w-full", className)}>
      <ol className="m-0 flex list-none items-start p-0">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "upcoming";
          return (
            <li key={s} className="relative flex flex-1 flex-col items-center text-center" aria-current={state === "current" ? "step" : undefined}>
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-[11px] right-1/2 h-[3px] w-full"
                  style={{ background: i <= current ? "var(--wu-dark-blue)" : "var(--neutral-200)" }}
                />
              )}
              <span
                aria-hidden="true"
                className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full"
                style={
                  state === "done"
                    ? { background: "var(--wu-dark-blue)" }
                    : state === "current"
                      ? { background: "var(--wu-dark-blue)", boxShadow: "0 0 0 4px var(--wu-yellow), 0 0 0 5px var(--wu-dark-blue)" }
                      : { background: "var(--neutral-0)", border: "2px solid var(--neutral-400)" }
                }
              >
                {state === "done" && <Check size={14} strokeWidth={3} color="white" />}
              </span>
              <span className={cn("mt-3 px-1 text-xs leading-tight", state === "upcoming" ? "text-secondary" : "font-semibold text-heading")}>
                {s}
                <span className="sr-only"> ({state === "done" ? "done" : state === "current" ? "current step" : "upcoming"})</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Loading state: a short track segment drawing in a loop. Never a generic spinner. */
export function TrackLoader({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex flex-col items-center gap-3 py-8", className)}>
      <svg className="track-loader" width="160" height="40" viewBox="0 0 160 40" aria-hidden="true">
        <path d="M4 30 H60 V10 H156" fill="none" stroke="var(--neutral-200)" strokeWidth="3" strokeDasharray="2 5" />
        <path className="seg" d="M4 30 H60 V10 H156" fill="none" stroke="var(--wu-blue)" strokeWidth="3" pathLength={200} />
        <circle cx="156" cy="10" r="4" fill="var(--wu-dark-blue)" />
      </svg>
      <span className="text-sm font-semibold text-heading">{label}</span>
    </div>
  );
}

/** Empty state: line-art station box with a dashed track leading off-frame. */
export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="dot-grid flex flex-col items-center gap-4 border border-line-subtle px-6 py-12 text-center">
      <svg width="220" height="70" viewBox="0 0 220 70" aria-hidden="true">
        <path d="M0 35 H70" stroke="var(--wu-blue)" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
        <rect x="72" y="10" width="76" height="50" rx="5" fill="white" stroke="var(--wu-dark-blue)" strokeWidth="4" />
        <path d="M150 35 H220" stroke="var(--wu-blue)" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
      </svg>
      <div className="bg-white px-3">
        <h3 className="mb-1 text-xl!">{title}</h3>
        {body && <p className="m-0 max-w-md text-secondary">{body}</p>}
      </div>
      {action}
    </div>
  );
}
