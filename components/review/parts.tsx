"use client";

import { Fragment } from "react";
import { wordDiff } from "@/lib/diff";
import { cn } from "@/lib/cn";
import { COMPETENCY_LABELS, type Competency } from "@/lib/resume/types";

export type Severity = "strength" | "suggestion" | "issue";

export const SEVERITY_LABEL: Record<Severity, string> = { strength: "Strength", suggestion: "Suggestion", issue: "Fix This" };

/** Gutter marker: strength blue, suggestion light blue, issue yellow with a navy outline (never yellow text). */
export function Marker({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-3.5 w-3.5 shrink-0", className)}
      style={
        severity === "strength"
          ? { background: "var(--wu-blue)" }
          : severity === "suggestion"
            ? { background: "var(--wu-light-blue)", boxShadow: "inset 0 0 0 1px var(--blue-500)" }
            : { background: "var(--wu-yellow)", boxShadow: "inset 0 0 0 2px var(--wu-dark-blue)" }
      }
    />
  );
}

/** Highlights [#] / [%] placeholders so the student sees what to fill in. */
export function WithPlaceholders({ text }: { text: string }) {
  const parts = text.split(/(\[(?:#|%|\$|[A-Za-z ]{1,20})\])/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\[(?:#|%|\$|[A-Za-z ]{1,20})\]$/.test(p) ? (
          <mark key={i} className="mx-px border border-navy bg-yellow-100 px-0.5 font-semibold text-navy" title="Replace with your real number">{p}</mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function DiffText({ from, to }: { from: string; to: string }) {
  const parts = wordDiff(from, to);
  return (
    <p className="m-0 leading-relaxed">
      {parts.map((p, i) =>
        p.type === "same" ? (
          <Fragment key={i}><WithPlaceholders text={p.text} /></Fragment>
        ) : p.type === "del" ? (
          <del key={i} className="mr-1 bg-neutral-100 text-secondary decoration-neutral-500">
            <span className="sr-only">removed: </span>{p.text}
          </del>
        ) : (
          <ins key={i} className="bg-blue-50 text-blue-800 no-underline shadow-[inset_0_-2px_0_var(--wu-blue)]">
            <span className="sr-only">added: </span><WithPlaceholders text={p.text} />
          </ins>
        ),
      )}
    </p>
  );
}

export function CompetencyTags({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Competencies this line shows">
      {items.map((c) => <li key={c} className="tag tag-navy">{COMPETENCY_LABELS[c as Competency] ?? c}</li>)}
    </ul>
  );
}

/** 4-level meter: filled navy segments, current level in WU Blue. */
export function LevelMeter({ level, label }: { level: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1" role="img" aria-label={`Level ${level} of 4: ${label}`}>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className="h-2.5 w-7" style={{ background: n <= level ? "var(--wu-dark-blue)" : "var(--neutral-200)" }} />
        ))}
      </div>
      <span className="text-xs font-semibold text-heading">{label}</span>
    </div>
  );
}
