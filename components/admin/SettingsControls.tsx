"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

async function post(url: string, body: object) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  return res.ok ? { ok: true as const, json: j } : { ok: false as const, error: (j.error as string) ?? "That didn't work." };
}

export function ResetDemo() {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="grid gap-3" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      setMsg(null);
      const r = await post("/api/admin/reset", { confirm: typed });
      setBusy(false);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      setTyped("");
      setMsg({ ok: true, text: "Demo data reset. Every student, review and setting is back to the seeded state." });
      router.refresh();
    }}>
      <p className="m-0">Deletes everything, including any resumes, reviews, rubric drafts and keyword changes made since the last reset, then reloads the fictional demo. This can&apos;t be undone.</p>
      <div className="max-w-[280px]">
        <label htmlFor="reset-confirm" className="field-label">Type RESET to Confirm</label>
        <input id="reset-confirm" className="field" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "m-0 font-semibold" : "field-error m-0"}>{msg.text}</p>}
      <div><Button type="submit" variant="secondary" loading={busy} disabled={typed !== "RESET"}><RotateCcw size={18} aria-hidden="true" /> Reset Demo Data</Button></div>
    </form>
  );
}

type Counts = { reviews: number; resumes: number; events: number; students: number; postings: number; documents: number };

export function Retention() {
  const router = useRouter();
  const [days, setDays] = useState("30");
  const [preview, setPreview] = useState<{ days: number; counts: Counts } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const n = Number(days);
  const valid = Number.isInteger(n) && n >= 1 && n <= 3650;
  const describe = (c: Counts) => `${c.reviews} reviews, ${c.resumes} resumes, ${c.students} student accounts, ${c.postings} student-pasted postings and ${c.documents} uploaded files; ${c.events} usage events lose their link to a student`;
  return (
    <div className="grid gap-3">
      <p className="m-0">Removes student reviews, resumes and uploaded files not changed in the last N days, then accounts left empty. Dashboard totals keep their counts but no longer point to a person. Rubrics, keyword lists and sample postings are kept.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) { setMsg({ ok: false, text: "Enter a whole number of days from 1 to 3650." }); return; }
        setBusy(true);
        setMsg(null);
        const r = await post("/api/admin/retention", { days: n, dryRun: true });
        setBusy(false);
        if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
        setPreview({ days: n, counts: r.json.counts });
      }}>
        <div className="w-[140px]">
          <label htmlFor="ret-days" className="field-label">Days to Keep</label>
          <input id="ret-days" className="field" inputMode="numeric" value={days} onChange={(e) => { setDays(e.target.value); setPreview(null); }} />
        </div>
        <Button type="submit" variant="secondary" loading={busy && !preview}>Preview</Button>
      </form>
      {preview && (
        <div className="border-l-4 border-wu-yellow bg-sunken p-4" role="status">
          <p className="m-0 font-semibold">Older than {preview.days} days: {describe(preview.counts)}.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="primary" loading={busy} onClick={async () => {
              setBusy(true);
              const r = await post("/api/admin/retention", { days: preview.days, dryRun: false });
              setBusy(false);
              setPreview(null);
              if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
              setMsg({ ok: true, text: `Deleted ${describe(r.json.counts)}.` });
              router.refresh();
            }}><Trash2 size={18} aria-hidden="true" /> Delete Student Data Older Than {preview.days} Days</Button>
            <Button variant="ghost" onClick={() => setPreview(null)}>Cancel</Button>
          </div>
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "m-0 font-semibold" : "field-error m-0"}>{msg.text}</p>}
    </div>
  );
}
