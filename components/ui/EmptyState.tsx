import type { ReactNode } from "react";

/** Empty state: a small line-art station box with a dashed track leading off-frame, plus a verb-first action. */
export function EmptyState({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="bracket-box flex flex-col items-center gap-3 px-6 py-10 text-center">
      <svg width="180" height="64" viewBox="0 0 180 64" aria-hidden="true" className="overflow-visible">
        <path d="M0 32 H52" fill="none" stroke="var(--neutral-400)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.1 7" />
        <rect x="56" y="10" width="68" height="44" rx="6" fill="#fff" stroke="var(--wu-blue)" strokeWidth="3" />
        <path d="M70 26 H110 M70 36 H98" stroke="var(--blue-200)" strokeWidth="3" strokeLinecap="round" />
        <path d="M128 32 H180" fill="none" stroke="var(--neutral-400)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.1 7" />
      </svg>
      <h3 className="m-0 text-xl!">{title}</h3>
      {body && <p className="m-0 max-w-[460px] text-[15px] text-secondary">{body}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
