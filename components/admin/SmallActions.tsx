"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

/**
 * Button that POSTs JSON and then refreshes, or navigates to `goTo` with "{id}" replaced by the response's id.
 * (Server pages render this, so it takes strings, not callbacks.)
 */
export function PostButton({ url, body, children, goTo, variant = "primary", size }: { url: string; body?: object; children: ReactNode; goTo?: string; variant?: "primary" | "secondary" | "ghost"; size?: "sm" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button variant={variant} size={size} loading={busy} onClick={async () => {
        setBusy(true);
        setError(null);
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
        const j = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) { setError(j.error ?? "That didn't work."); return; }
        if (goTo) router.push(goTo.replace("{id}", String(j.id ?? "")));
        router.refresh();
      }}>{children}</Button>
      {error && <span role="alert" className="field-error m-0">{error}</span>}
    </span>
  );
}
