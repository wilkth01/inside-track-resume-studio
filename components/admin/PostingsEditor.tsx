"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

export type PostingRow = { id: string; title: string; org: string; sample: boolean; created: string; reviews: number; required: string[]; preferred: string[]; keywords: string[]; level: string };

async function send(url: string, method: string, body?: object) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await res.json().catch(() => ({}));
  return res.ok ? { ok: true as const, json: j } : { ok: false as const, error: (j.error as string) ?? "That didn't work." };
}

export function AddPosting() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="grid gap-3" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      setMsg(null);
      const r = await send("/api/admin/postings", "POST", { text });
      setBusy(false);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      setText("");
      setMsg({ ok: true, text: `Added "${r.json.title}". Students can now choose it on the review page.` });
      router.refresh();
    }}>
      <div>
        <label htmlFor="posting-text" className="field-label">Posting Text</label>
        <textarea id="posting-text" rows={8} className="field text-sm" aria-describedby="posting-tip" value={text} onChange={(e) => setText(e.target.value)} />
        <p id="posting-tip" className="field-tip m-0">Paste the whole posting, starting with the job title, then the employer. It is analyzed once when you add it.</p>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "m-0 font-semibold" : "field-error m-0"}>{msg.text}</p>}
      <div><Button type="submit" loading={busy}><Plus size={18} aria-hidden="true" /> Analyze and Add Posting</Button></div>
    </form>
  );
}

export function PostingList({ rows }: { rows: PostingRow[] }) {
  const router = useRouter();
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const act = async (id: string, method: string, body?: object) => {
    setBusy(id);
    setError(null);
    const r = await send(`/api/admin/postings/${id}`, method, body);
    setBusy(null);
    if (!r.ok) setError({ id, text: r.error }); else router.refresh();
  };
  if (!rows.length) return <p className="m-0 text-secondary">No postings yet.</p>;
  return (
    <ul className="m-0 list-none p-0">
      {rows.map((p) => (
        <li key={p.id} className="border-b border-line-subtle py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="m-0 font-semibold text-heading">{p.title}</p>
              <p className="m-0 text-sm text-secondary">{p.org} · Added {p.created} · Used in {p.reviews} review{p.reviews === 1 ? "" : "s"} {p.sample ? <span className="tag tag-navy ml-1 whitespace-nowrap">Student Sample</span> : <span className="tag ml-1 whitespace-nowrap">Pasted by a Student</span>}</p>
            </div>
            <div className="flex flex-wrap gap-1">
              <Button size="sm" variant="ghost" loading={busy === p.id} onClick={() => act(p.id, "PATCH", { savedByAdmin: !p.sample })}>{p.sample ? "Remove From Samples" : "Offer as Sample"}</Button>
              <Button size="sm" variant="ghost" aria-label={`Delete ${p.title}`} onClick={() => {
                if (window.confirm(`Delete "${p.title}"? Reviews that used it keep their results.`)) act(p.id, "DELETE");
              }}><Trash2 size={16} aria-hidden="true" /> Delete</Button>
            </div>
          </div>
          <details className="mt-2">
            <summary className="cursor-pointer text-sm font-semibold">Show Analysis</summary>
            <dl className="m-0 mt-2 grid gap-2 text-sm sm:grid-cols-[160px_1fr]">
              <dt className="font-semibold">Level</dt><dd className="m-0">{p.level}</dd>
              <dt className="font-semibold">Required</dt><dd className="m-0">{p.required.join("; ") || "None found"}</dd>
              <dt className="font-semibold">Preferred</dt><dd className="m-0">{p.preferred.join("; ") || "None found"}</dd>
              <dt className="font-semibold">Keywords</dt><dd className="m-0">{p.keywords.join(", ") || "None found"}</dd>
            </dl>
          </details>
          {error?.id === p.id && <p role="alert" className="field-error m-0 mt-2">{error.text}</p>}
        </li>
      ))}
    </ul>
  );
}
