"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus, Save, Scale, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SortableList } from "@/components/build/Sortable";
import type { CalibrationResult } from "@/lib/admin/rubric";
import { cn } from "@/lib/cn";
import { CATEGORIES, CATEGORY_INFO, type Category } from "@/lib/review/categories";

type Level = { level: number; label: string; descriptor: string };
type Crit = { id: string; key: string; name: string; description: string; weight: number; category: Category; levels: Level[] };
const LABELS = ["Beginning", "Developing", "Proficient", "Exemplary"];
let n = 0;
const tmpId = () => `c${Date.now().toString(36)}${n++}`;
const slug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "criterion";

export function RubricEditor({ rubric }: { rubric: { id: string; name: string; notes: string; appliesTo: string; version: number; criteria: Omit<Crit, "id">[] } }) {
  const router = useRouter();
  const [name, setName] = useState(rubric.name);
  const [notes, setNotes] = useState(rubric.notes);
  const [crit, setCrit] = useState<Crit[]>(() => rubric.criteria.map((c) => ({ ...c, id: tmpId() })));
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [cal, setCal] = useState<CalibrationResult | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [changeNote, setChangeNote] = useState("");

  const total = useMemo(() => crit.reduce((s, c) => s + (Number.isFinite(c.weight) ? c.weight : 0), 0), [crit]);
  const upd = (id: string, p: Partial<Crit>) => { setCrit((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c))); setDirty(true); };

  async function save(quiet = false) {
    setBusy("save");
    setMsg(null);
    const body = { name, notes, criteria: crit.map(({ id: _id, ...c }) => ({ ...c, weight: Math.round(c.weight || 0) })) };
    const res = await fetch(`/api/admin/rubric/${rubric.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(null);
    if (!res.ok) { setMsg({ kind: "err", text: (await res.json().catch(() => ({}))).error ?? "Couldn't save the draft." }); return false; }
    setDirty(false);
    if (!quiet) setMsg({ kind: "ok", text: "Draft saved." });
    return true;
  }

  async function runCalibration() {
    if (dirty && !(await save(true))) return;
    setBusy("cal");
    setMsg(null);
    const res = await fetch(`/api/admin/rubric/${rubric.id}/calibrate`, { method: "POST" });
    setBusy(null);
    if (!res.ok) { setMsg({ kind: "err", text: (await res.json().catch(() => ({}))).error ?? "Calibration failed." }); return; }
    setCal(await res.json());
  }

  async function doPublish() {
    if (!(await save(true))) return;
    setBusy("pub");
    const res = await fetch(`/api/admin/rubric/${rubric.id}/publish`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ changeNote }) });
    setBusy(null);
    if (!res.ok) { setMsg({ kind: "err", text: (await res.json().catch(() => ({}))).error ?? "Couldn't publish." }); return; }
    router.push("/admin/rubric?published=1");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="meta-h" className="grid gap-4 bg-white p-5 shadow-sm md:grid-cols-2">
        <h2 id="meta-h" className="sr-only">Rubric Details</h2>
        <div>
          <label htmlFor="r-name" className="field-label">Rubric Name</label>
          <input id="r-name" className="field" value={name} onChange={(e) => { setName(e.target.value); setDirty(true); }} />
        </div>
        <div>
          <label htmlFor="r-notes" className="field-label">Notes</label>
          <textarea id="r-notes" rows={2} className="field min-h-0!" value={notes} onChange={(e) => { setNotes(e.target.value); setDirty(true); }} />
        </div>
      </section>

      <section aria-labelledby="crit-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="crit-h" className="m-0 text-2xl!">Criteria</h2>
          <p className={cn("m-0 flex items-center gap-2 text-[15px] font-semibold", total === 100 ? "text-success-700" : "text-danger-500")} role="status" aria-live="polite">
            <Scale size={18} aria-hidden="true" /> Weights total {total} of 100{total !== 100 && (total < 100 ? ` (add ${100 - total})` : ` (remove ${total - 100})`)}
          </p>
        </div>
        <p className="m-0 mb-3 text-sm text-secondary">
          Each criterion counts toward one score category on the student&apos;s review.{" "}
          {CATEGORIES.map((cat, i) => {
            const w = crit.filter((c) => c.category === cat).reduce((s, c) => s + (Number.isFinite(c.weight) ? c.weight : 0), 0);
            return <span key={cat}>{i > 0 && ", "}<strong className="text-heading">{CATEGORY_INFO[cat].label}</strong> {w}</span>;
          })}
          .
        </p>
        <div className="flex flex-col gap-3">
          <SortableList items={crit} label="criteria" onReorder={(cs) => { setCrit(cs); setDirty(true); }} render={(c, i, handle) => (
            <div className="bg-white shadow-sm">
              <div className="flex flex-wrap items-center gap-2 p-3">
                {handle}
                <span className="w-6 text-sm text-secondary">{i + 1}.</span>
                <label className="sr-only" htmlFor={`${c.id}-name`}>Criterion {i + 1} name</label>
                <input id={`${c.id}-name`} className="field min-h-10! min-w-[200px] flex-1 py-1.5!" value={c.name} onChange={(e) => upd(c.id, { name: e.target.value })} />
                <label className="sr-only" htmlFor={`${c.id}-cat`}>Criterion {i + 1} category</label>
                <select id={`${c.id}-cat`} className="field min-h-10! w-auto py-1.5!" value={c.category} onChange={(e) => upd(c.id, { category: e.target.value as Category })}>
                  {CATEGORIES.map((cat) => <option key={cat} value={cat}>{CATEGORY_INFO[cat].label}</option>)}
                </select>
                <label className="flex items-center gap-2 text-sm font-semibold text-heading" htmlFor={`${c.id}-w`}>Weight</label>
                <input id={`${c.id}-w`} type="number" min={0} max={100} className="field min-h-10! w-20 py-1.5! text-right" value={Number.isFinite(c.weight) ? c.weight : ""} onChange={(e) => upd(c.id, { weight: e.target.value === "" ? NaN : Number(e.target.value) })} />
                <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open === c.id} aria-controls={`${c.id}-body`} onClick={() => setOpen((o) => (o === c.id ? null : c.id))}>
                  <ChevronDown size={16} aria-hidden="true" className={cn("transition-transform", open === c.id && "rotate-180")} /> {open === c.id ? "Close" : "Edit Details"}
                </button>
                <button type="button" className="btn btn-ghost btn-sm px-2!" aria-label={`Remove ${c.name || `criterion ${i + 1}`}`} onClick={() => { setCrit((cs) => cs.filter((x) => x.id !== c.id)); setDirty(true); }}><Trash2 size={16} aria-hidden="true" /></button>
              </div>
              {open === c.id && (
                <div id={`${c.id}-body`} className="grid gap-3 border-t border-line-subtle p-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label htmlFor={`${c.id}-d`} className="field-label">Description</label>
                    <textarea id={`${c.id}-d`} rows={2} className="field min-h-0!" value={c.description} onChange={(e) => upd(c.id, { description: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor={`${c.id}-k`} className="field-label">Key</label>
                    <input id={`${c.id}-k`} className="field max-w-[260px] font-mono text-sm" value={c.key} onChange={(e) => upd(c.id, { key: e.target.value })} aria-describedby={`${c.id}-k-tip`} />
                    <p id={`${c.id}-k-tip`} className="field-tip m-0">Calibration samples match counselor levels to criteria by key.</p>
                  </div>
                  {c.levels.map((l, li) => (
                    <div key={l.level}>
                      <label htmlFor={`${c.id}-l${l.level}`} className="field-label">Level {l.level}: {l.label}</label>
                      <textarea id={`${c.id}-l${l.level}`} rows={3} className="field min-h-0!" value={l.descriptor} onChange={(e) => upd(c.id, { levels: c.levels.map((x, xi) => (xi === li ? { ...x, descriptor: e.target.value } : x)) })} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )} />
        </div>
        <Button className="mt-3" variant="secondary" size="sm" onClick={() => {
          const id = tmpId();
          setCrit((cs) => [...cs, { id, key: slug(`criterion ${cs.length + 1}`), name: "New Criterion", description: "", weight: 0, category: "GENERAL", levels: LABELS.map((label, i) => ({ level: i + 1, label, descriptor: "Describe what this level looks like." })) }]);
          setOpen(id);
          setDirty(true);
        }}><Plus size={16} aria-hidden="true" /> Add a Criterion</Button>
      </section>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 border-t-4 border-wu-yellow bg-white px-4 py-3 shadow-lg">
        <Button variant="secondary" loading={busy === "save"} onClick={() => void save()}><Save size={18} aria-hidden="true" /> Save Draft</Button>
        <Button variant="secondary" loading={busy === "cal"} onClick={() => void runCalibration()}><Scale size={18} aria-hidden="true" /> Calibrate</Button>
        <Button onClick={() => setPublishing(true)} disabled={total !== 100}><Send size={18} aria-hidden="true" /> Publish</Button>
        {dirty && <span className="text-sm text-secondary">Unsaved changes</span>}
        {msg && <span role={msg.kind === "err" ? "alert" : "status"} className={msg.kind === "err" ? "field-error m-0" : "text-sm font-semibold text-success-700"}>{msg.text}</span>}
        <Button variant="ghost" className="ml-auto" onClick={async () => { if (!window.confirm(`Delete draft version ${rubric.version}? Its changes will be lost.`)) return; await fetch(`/api/admin/rubric/${rubric.id}`, { method: "DELETE" }); router.push("/admin/rubric"); router.refresh(); }}><Trash2 size={16} aria-hidden="true" /> Delete Draft</Button>
      </div>

      {publishing && (
        <section aria-labelledby="pub-h" className="border-l-4 border-navy bg-white p-5 shadow-sm">
          <h2 id="pub-h" className="m-0 text-xl!">Publish Version {rubric.version}?</h2>
          <p className="m-0 mt-1 text-[15px]">New reviews will use this version right away. Past reviews keep the version they were scored with, and the current version is archived but stays viewable.</p>
          <label htmlFor="pub-note" className="field-label mt-4">What Changed (required)</label>
          <textarea id="pub-note" rows={2} className="field min-h-0!" value={changeNote} onChange={(e) => setChangeNote(e.target.value)} />
          <div className="mt-3 flex gap-2">
            <Button loading={busy === "pub"} disabled={changeNote.trim().length < 5} onClick={() => void doPublish()}>Yes, Publish Version {rubric.version}</Button>
            <Button variant="ghost" onClick={() => setPublishing(false)}>Cancel</Button>
          </div>
        </section>
      )}

      {cal && <CalibrationTable cal={cal} />}
    </div>
  );
}

function CalibrationTable({ cal }: { cal: CalibrationResult }) {
  const worst = [...cal.rows].sort((a, b) => b.gap - a.gap).slice(0, 3);
  return (
    <section aria-labelledby="cal-h" className="bg-white p-5 shadow-sm">
      <h2 id="cal-h" className="m-0 text-2xl!">Calibration Results</h2>
      <p className="m-0 mt-1 text-[15px] text-secondary">AI level vs counselor level for each sample and criterion ({cal.compared} comparisons).</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="border-t-4 border-wu-blue bg-sunken p-4"><div className="stat-number text-3xl">{cal.exact ?? "–"}%</div><div className="text-sm">exact agreement</div></div>
        <div className="border-t-4 border-wu-blue bg-sunken p-4"><div className="stat-number text-3xl">{cal.within1 ?? "–"}%</div><div className="text-sm">within one level</div></div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">AI level / counselor level per sample and criterion. Cells more than one level apart are marked.</caption>
          <thead>
            <tr className="border-b-2 border-navy">
              <th scope="col" className="px-2 py-2 font-semibold text-heading">Sample</th>
              {cal.criteria.map((c) => <th key={c.key} scope="col" className="px-2 py-2 text-center font-semibold text-heading">{c.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {cal.rows.map((r) => (
              <tr key={r.id} className="border-b border-line-subtle">
                <th scope="row" className="px-2 py-2 font-normal">{r.label}</th>
                {r.cells.map((c) => {
                  const off = c.counselor != null && Math.abs(c.ai - c.counselor) > 1;
                  return (
                    <td key={c.key} className={cn("px-2 py-2 text-center tabular-nums", off && "bg-yellow-100 font-semibold")}>
                      {c.ai} / {c.counselor ?? "–"}{off && <span className="sr-only"> (more than one level apart)</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr className="border-t-2 border-navy">
              <th scope="row" className="px-2 py-2 font-semibold text-heading">Exact / within 1</th>
              {cal.perCriterion.map((p) => <td key={p.key} className="px-2 py-2 text-center text-xs">{p.exact ?? "–"}% / {p.within1 ?? "–"}%</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <h3 className="m-0 mt-5 text-lg!">Largest Disagreements</h3>
      <ol className="m-0 mt-2 pl-5 text-[15px]">
        {worst.map((w) => <li key={w.id}>{w.label}: {w.gap} level{w.gap === 1 ? "" : "s"} apart in total</li>)}
      </ol>
    </section>
  );
}
