import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Eyebrow({ children, className, inverse }: { children: ReactNode; className?: string; inverse?: boolean }) {
  return <p className={cn("eyebrow m-0 mb-2", className)} style={inverse ? { color: "var(--text-eyebrow-inverse)" } : undefined}>{children}</p>;
}

/** Title Case heading with the signature 4px yellow rule beneath. */
export function SectionHeading({ eyebrow, title, deck, as: As = "h2", className, rule = true }: { eyebrow?: string; title: ReactNode; deck?: ReactNode; as?: "h1" | "h2" | "h3"; className?: string; rule?: boolean }) {
  return (
    <div className={cn("mb-6", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <As className="m-0 inline-block">{title}</As>
      {rule && <div className="mt-3 h-1 w-16 bg-wu-yellow" aria-hidden="true" />}
      {deck && <p className="mt-4 mb-0 max-w-[760px] text-secondary">{deck}</p>}
    </div>
  );
}
