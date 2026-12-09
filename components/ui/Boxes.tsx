import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Dashed bracket-corner box: secondary panels and empty states. */
export function BracketBox({ children, className, as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "aside" }) {
  return <As className={cn("bracket-box p-6", className)}>{children}</As>;
}

export function Panel({ children, className, title, actions }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode }) {
  return (
    <section className={cn("card p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="m-0 text-xl!">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ value, label, source, className }: { value: ReactNode; label: ReactNode; source?: ReactNode; className?: string }) {
  return (
    <div className={cn("border-t-4 border-wu-blue bg-white p-5", className)}>
      <div className="stat-number text-3xl">{value}</div>
      <div className="mt-2 text-sm text-body leading-snug">{label}</div>
      {source && <div className="mt-2 text-xs text-secondary">{source}</div>}
    </div>
  );
}
