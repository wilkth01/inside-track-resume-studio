"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Sample = { id: string; label: string; resumeText: string; counselorScores: Record<string, number>; notes: string };
type Crit = { key: string; name: string };

function SampleForm({ sample, criteria, onDone }: { sample?: Sample; criteria: Crit[]; onDone: () => void }) {
  const router = useRouter();
  const [label, setLabel] = useState(sample?.label ?? "");
  const [text, setText] = useState(sample?.resumeText ?? "");
  const [notes, setNotes] = useState(sample?.notes ?? "");
  const [scores, setScores] = useState<Record<string, number>>(sample?.counselorScores ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pre = sample?.id ?? "new";
  return (
    <form className="grid gap-3" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      setError(null);
      const res = await fetch(sample ? `/api/admin/calibration/${sample.id}` : "/api/admin/calibration", { method: sample ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label, resumeText: text, notes, counselorScores: scores }) });
      setBusy(false);
      if (!res.ok) { setError((await res.json().catch(() => ({}))).error ?? "Couldn't save."); return; }
      onDone();
      router.refresh();
    }}>
      <div>
        <label htmlFor={`${pre}-label`} className="field-label">Label</label>
        <input id={`${pre}-label`} className="field" value={label} onChange={(e) => setLabel(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${pre}-text`} className="field-label">Resume Text</label>
        <textarea id={`${pre}-text`} rows={8} className="field font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <fieldset className="m-0 border border-line-subtle p-3">
        <legend className="px-1 text-sm font-semibold text-heading">Counselor Levels (1-4; leave blank to skip a criterion)</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {criteria.map((c) => (
            <div key={c.key}>
              <label htmlFor={`${pre}-${c.key}`} className="field-label">{c.name}</label>
              <select id={`${pre}-${c.key}`} className="field" value={scores[c.key] ?? ""} onChange={(e) => setScores((s) => { const n = { ...s }; if (e.target.value) n[c.key] = Number(e.target.value); else delete n[c.key]; return n; })}>
                <option value="">Not scored</option>
                {[1, 2, 3, 4].map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor={`${pre}-notes`} className="field-label">Counselor Notes</label>
        <textarea id={`${pre}-notes`} rows={2} className="field min-h-0!" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {error && <p role="alert" className="field-error m-0">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" loading={busy}><Save size={18} aria-hidden="true" /> {sample ? "Save Sample" : "Add Sample"}</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

export function SamplesEditor({ samples, criteria }: { samples: Sample[]; criteria: Crit[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      {editing === "new" ? (
        <section aria-label="New calibration sample" className="bg-white p-5 shadow-sm"><SampleForm criteria={criteria} onDone={() => setEditing(null)} /></section>
      ) : (
        <div><Button onClick={() => setEditing("new")}><Plus size={18} aria-hidden="true" /> Add a Sample</Button></div>
      )}
      {samples.map((s) => (
        <section key={s.id} aria-labelledby={`s-${s.id}`} className="bg-white p-5 shadow-sm">
          {editing === s.id ? <SampleForm sample={s} criteria={criteria} onDone={() => setEditing(null)} /> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={`s-${s.id}`} className="m-0 text-lg!">{s.label}</h2>
                <span className="flex gap-1">
                  <Button variant="secondary" size="sm" onClick={() => setEditing(s.id)} aria-label={`Edit ${s.label}`}>Edit</Button>
                  <Button variant="ghost" size="sm" aria-label={`Delete ${s.label}`} onClick={async () => { await fetch(`/api/admin/calibration/${s.id}`, { method: "DELETE" }); router.refresh(); }}><Trash2 size={16} aria-hidden="true" /> Delete</Button>
                </span>
              </div>
              {s.notes && <p className="m-0 mt-1 text-sm text-secondary">{s.notes}</p>}
              <p className="m-0 mt-2 flex flex-wrap gap-1.5 text-sm">
                {criteria.filter((c) => s.counselorScores[c.key]).map((c) => <span key={c.key} className="tag">{c.name}: {s.counselorScores[c.key]}</span>)}
              </p>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
