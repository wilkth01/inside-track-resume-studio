"use client";

import { useMemo } from "react";
import { COMPETENCIES, COMPETENCY_LABELS, competencyCounts, type ResumeData } from "@/lib/resume/types";
import { cn } from "@/lib/cn";

/** Running tally of confirmed competencies across every bullet. Shared by Coach Me and the Inside Track. */
export function SkillsTray({ data, pulse, className }: { data: ResumeData; pulse: number; className?: string }) {
  const counts = useMemo(() => competencyCounts(data), [data]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <section aria-labelledby="tray-h" className={cn("border-t-4 border-wu-yellow bg-white px-4 py-3 shadow-lg", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id="tray-h" className="m-0 flex items-center gap-2 text-base!">
          Skills Shown
          <span key={pulse} className={cn("inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-navy px-1.5 text-xs text-white", pulse > 0 && "tray-pulse")} aria-label={`${total} confirmed`}>{total}</span>
        </h2>
        {total === 0 ? (
          <p className="m-0 text-sm text-secondary">Skills appear here as you add bullets.</p>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {COMPETENCIES.filter((c) => counts[c] > 0).map((c) => (
              <li key={c} className="tag tag-navy fade-in">{COMPETENCY_LABELS[c]} <span className="ml-1 font-bold text-wu-yellow">{counts[c]}</span></li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
