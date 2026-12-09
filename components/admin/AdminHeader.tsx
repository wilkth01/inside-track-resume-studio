import type { ReactNode } from "react";

/** Compact page header for staff pages: title, one-line deck and actions. Demo data is always labelled. */
export function AdminHeader({ title, deck, actions }: { title: string; deck?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="container-page flex flex-wrap items-end justify-between gap-4 pt-8 pb-6">
      <div>
        <h1 className="m-0 text-3xl! md:text-4xl!">{title}</h1>
        {deck && <p className="m-0 mt-2 max-w-[760px] text-secondary">{deck}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function DemoBadge() {
  return <span className="tag tag-warn">Demo data</span>;
}
