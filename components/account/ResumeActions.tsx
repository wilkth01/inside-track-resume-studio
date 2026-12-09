"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Two-step delete without a browser dialog. */
export function DeleteResume({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!confirm) return <Button variant="ghost" size="sm" onClick={() => setConfirm(true)} aria-label={`Delete ${title}`}><Trash2 size={16} aria-hidden="true" /> Delete</Button>;
  return (
    <span className="flex flex-wrap items-center gap-2" role="group" aria-label={`Confirm deleting ${title}`}>
      <span className="text-sm font-semibold text-heading">Delete this resume?</span>
      <Button variant="danger" size="sm" loading={busy} autoFocus onClick={async () => {
        setBusy(true);
        const res = await fetch(`/api/resume/${id}`, { method: "DELETE" });
        if (res.ok) router.refresh();
        else { setError("We couldn't delete it. Try again."); setBusy(false); }
      }}>Yes, Delete</Button>
      <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>Keep It</Button>
      {error && <span role="alert" className="field-error m-0">{error}</span>}
    </span>
  );
}
