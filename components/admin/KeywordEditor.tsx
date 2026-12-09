"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Pencil, Plus, Save, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";

export type Term = { id: string; term: string; synonyms: string[]; weight: number; replacement: string | null };

async function send(url: string, method: string, body?: object) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await res.json().catch(() => ({}));
  return res.ok ? { ok: true as const, json: j } : { ok: false as const, error: (j.error as string) ?? "That didn't work." };
}

const splitSyn = (s: string) => s.split(/[;,]/).map((x) => x.trim()).filter(Boolean);

function TermForm({ listId, term, replacementLabel, onDone }: { listId: string; term?: Term; replacementLabel: string | null; onDone: () => void }) {
  const router = useRouter();
  const [t, setT] = useState(term?.term ?? "");
  const [syn, setSyn] = useState(term?.synonyms.join("; ") ?? "");
  const [weight, setWeight] = useState(term?.weight ?? 1);
  const [rep, setRep] = useState(term?.replacement ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pre = term?.id ?? "new";
  return (
    <form className="grid gap-3 md:grid-cols-[1fr_1.4fr_110px] md:items-end" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      setError(null);
      const body = { term: t, synonyms: splitSyn(syn), weight, replacement: rep || null };
      const r = term ? await send(`/api/admin/keywords/terms/${term.id}`, "PATCH", body) : await send(`/api/admin/keywords/${listId}/terms`, "POST", body);
      setBusy(false);
      if (!r.ok) { setError(r.error); return; }
      if (!term) { setT(""); setSyn(""); setWeight(1); setRep(""); }
      onDone();
      router.refresh();
    }}>
      <div>
        <label htmlFor={`${pre}-term`} className="field-label">Term</label>
        <input id={`${pre}-term`} className="field" required maxLength={80} value={t} onChange={(e) => setT(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${pre}-syn`} className="field-label">Synonyms</label>
        <input id={`${pre}-syn`} className="field" aria-describedby={`${pre}-syn-tip`} value={syn} onChange={(e) => setSyn(e.target.value)} />
        <p id={`${pre}-syn-tip`} className="field-tip m-0">Separate with semicolons. A resume that uses any of these counts as a match.</p>
      </div>
      <div>
        <label htmlFor={`${pre}-w`} className="field-label">Weight</label>
        <select id={`${pre}-w`} className="field" value={weight} onChange={(e) => setWeight(Number(e.target.value))}>
          <option value={1}>1 (Normal)</option><option value={2}>2 (Important)</option><option value={3}>3 (Core)</option>
        </select>
      </div>
      {replacementLabel && (
        <div className="md:col-span-3">
          <label htmlFor={`${pre}-rep`} className="field-label">{replacementLabel}</label>
          <input id={`${pre}-rep`} className="field" maxLength={120} value={rep} onChange={(e) => setRep(e.target.value)} />
        </div>
      )}
      {error && <p role="alert" className="field-error m-0 md:col-span-3">{error}</p>}
      <div className="flex gap-2 md:col-span-3">
        <Button type="submit" size="sm" loading={busy}>{term ? <><Save size={16} aria-hidden="true" /> Save Term</> : <><Plus size={16} aria-hidden="true" /> Add Term</>}</Button>
        {term && <Button type="button" size="sm" variant="ghost" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

function ImportCsv({ listId }: { listId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => {
      e.preventDefault();
      const file = input.current?.files?.[0];
      if (!file) { setMsg({ ok: false, text: "Choose a CSV file first." }); return; }
      if (mode === "replace" && !window.confirm("Replace every term in this list with the file's contents?")) return;
      setBusy(true);
      setMsg(null);
      const r = await send(`/api/admin/keywords/${listId}/import`, "POST", { csv: await file.text(), mode });
      setBusy(false);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      setMsg({ ok: true, text: `Imported: ${r.json.added} added, ${r.json.updated} updated.` });
      if (input.current) input.current.value = "";
      router.refresh();
    }}>
      <div>
        <label htmlFor="csv-file" className="field-label">CSV File</label>
        <input id="csv-file" ref={input} type="file" accept=".csv,text/csv" className="field py-2!" aria-describedby="csv-tip" />
      </div>
      <fieldset className="m-0 flex gap-4 border-0 p-0">
        <legend className="field-label">Mode</legend>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="mode" checked={mode === "merge"} onChange={() => setMode("merge")} /> Merge</label>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="mode" checked={mode === "replace"} onChange={() => setMode("replace")} /> Replace List</label>
      </fieldset>
      <Button type="submit" size="sm" variant="secondary" loading={busy}><Upload size={16} aria-hidden="true" /> Import CSV</Button>
      <p id="csv-tip" className="field-tip m-0 w-full">Columns: term, synonyms (separated by semicolons), weight, replacement. Export first to get a template.</p>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "m-0 w-full font-semibold" : "field-error m-0 w-full"}>{msg.text}</p>}
    </form>
  );
}

export function KeywordEditor({ listId, terms, replacementLabel }: { listId: string; terms: Term[]; replacementLabel: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const shown = terms.filter((t) => !q || [t.term, ...t.synonyms].some((x) => x.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="add-term" className="bg-white p-5 shadow-sm">
        <h2 id="add-term" className="m-0 mb-3 text-xl!">Add a Term</h2>
        <TermForm listId={listId} replacementLabel={replacementLabel} onDone={() => {}} />
      </section>
      <section aria-labelledby="terms-h" className="bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 id="terms-h" className="m-0 text-xl!">Terms ({terms.length})</h2>
          <div>
            <label htmlFor="term-search" className="field-label">Search Terms</label>
            <input id="term-search" type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {error && <p role="alert" className="field-error">{error}</p>}
        <ul className="m-0 list-none p-0">
          {shown.map((t) => (
            <li key={t.id} className="border-b border-line-subtle py-3">
              {editing === t.id ? (
                <TermForm listId={listId} term={t} replacementLabel={replacementLabel} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 font-semibold text-heading">{t.term} {t.weight > 1 && <span className="tag tag-navy ml-1">Weight {t.weight}</span>}</p>
                    {t.synonyms.length > 0 && <p className="m-0 text-sm text-secondary">Also matches: {t.synonyms.join(", ")}</p>}
                    {t.replacement && <p className="m-0 text-sm text-secondary">{replacementLabel}: {t.replacement}</p>}
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" aria-label={`Edit ${t.term}`} onClick={() => setEditing(t.id)}><Pencil size={16} aria-hidden="true" /> Edit</Button>
                    <Button size="sm" variant="ghost" aria-label={`Delete ${t.term}`} onClick={async () => {
                      if (!window.confirm(`Delete "${t.term}" from this list?`)) return;
                      const r = await send(`/api/admin/keywords/terms/${t.id}`, "DELETE");
                      if (!r.ok) setError(r.error); else router.refresh();
                    }}><Trash2 size={16} aria-hidden="true" /> Delete</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
          {!shown.length && <li className="py-3 text-secondary">{terms.length ? "No terms match that search." : "This list has no terms yet."}</li>}
        </ul>
      </section>
      <section aria-labelledby="csv-h" className="bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="csv-h" className="m-0 text-xl!">Import and Export</h2>
          <a className="btn btn-secondary btn-sm" href={`/api/admin/keywords/${listId}/csv`} download><Download size={16} aria-hidden="true" /> Export CSV</a>
        </div>
        <ImportCsv listId={listId} />
      </section>
    </div>
  );
}

export function SuggestionQueue({ items, lists }: { items: Array<{ id: string; term: string; count: number; reason: string | null; targetListId: string | null; postings: string[] }>; lists: Array<{ id: string; name: string; group: string }> }) {
  const router = useRouter();
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const act = async (id: string, body: object) => {
    setBusy(id);
    setError(null);
    const r = await send(`/api/admin/suggestions/${id}`, "POST", body);
    setBusy(null);
    if (!r.ok) setError({ id, text: r.error }); else router.refresh();
  };
  if (!items.length) return <p className="m-0 text-secondary">No suggestions waiting. Refresh after more postings are analyzed.</p>;
  return (
    <ul className="m-0 list-none p-0">
      {items.map((s) => {
        const listId = choice[s.id] ?? s.targetListId ?? lists[0]?.id ?? "";
        return (
          <li key={s.id} className="flex flex-col gap-3 border-b border-line-subtle py-4">
            <div className="min-w-0">
              <p className="m-0 font-semibold text-heading">{s.term} <span className="tag ml-1 whitespace-nowrap">{s.count} posting{s.count === 1 ? "" : "s"}</span></p>
              {s.reason && <p className="m-0 text-sm text-secondary">{s.reason}</p>}
              {s.postings.length > 0 && <p className="m-0 text-sm text-secondary">Source postings: {s.postings.join("; ")}</p>}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor={`sg-${s.id}`} className="field-label">Add To</label>
                <select id={`sg-${s.id}`} className="field max-w-[320px]" value={listId} onChange={(e) => setChoice((c) => ({ ...c, [s.id]: e.target.value }))}>
                  {[...new Set(lists.map((l) => l.group))].map((g) => (
                    <optgroup key={g} label={g}>{lists.filter((l) => l.group === g).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
                  ))}
                </select>
              </div>
              <Button size="sm" loading={busy === s.id} aria-label={`Approve ${s.term}`} onClick={() => act(s.id, { action: "approve", listId })}>Approve</Button>
              <Button size="sm" variant="ghost" aria-label={`Dismiss ${s.term}`} onClick={() => act(s.id, { action: "dismiss" })}>Dismiss</Button>
            </div>
            {error?.id === s.id && <p role="alert" className="field-error m-0">{error.text}</p>}
          </li>
        );
      })}
    </ul>
  );
}
