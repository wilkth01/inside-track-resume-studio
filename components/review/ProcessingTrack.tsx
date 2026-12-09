"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

const STATIONS = ["Reading", "Scoring", "Checking Keywords", "Line-by-Line"];

/** Branded processing state: a track line drawing through the review stations. */
export function ProcessingTrack({ stage }: { stage: number }) {
  const pct = Math.max(0, Math.min(stage, STATIONS.length - 1)) / (STATIONS.length - 1);
  const done = stage >= STATIONS.length;
  return (
    <div className="mx-auto max-w-[720px] px-2">
      <div className="relative mx-6 h-[6px] bg-neutral-100">
        <div className="absolute inset-y-0 left-0 bg-navy transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${(done ? 1 : pct) * 100}%` }} />
        {STATIONS.map((s, i) => {
          const state = stage > i || done ? "done" : stage === i ? "current" : "upcoming";
          return (
            <div key={s} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${(i / (STATIONS.length - 1)) * 100}%` }}>
              <span
                className={cn("flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 motion-reduce:transition-none", state === "upcoming" && "border-[3px] border-neutral-300 bg-white")}
                style={state === "done" ? { background: "var(--wu-dark-blue)" } : state === "current" ? { background: "var(--wu-dark-blue)", boxShadow: "0 0 0 5px var(--wu-yellow), 0 0 0 6px var(--wu-dark-blue)" } : undefined}
              >
                {state === "done" && <Check size={16} color="white" strokeWidth={3} aria-hidden="true" />}
              </span>
            </div>
          );
        })}
      </div>
      <ol className="m-0 mt-8 grid list-none grid-cols-4 p-0 text-center">
        {STATIONS.map((s, i) => (
          <li key={s} className={cn("px-1 font-condensed text-sm font-extrabold tracking-wide uppercase", stage >= i ? "text-heading" : "text-muted")}>{s}</li>
        ))}
      </ol>
      <p className="sr-only" role="status" aria-live="polite">
        {done ? "Review ready." : stage >= 0 ? `${STATIONS[Math.min(stage, 3)]}...` : ""}
      </p>
    </div>
  );
}
