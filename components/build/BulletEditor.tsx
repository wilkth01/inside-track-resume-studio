"use client";

import { useState } from "react";
import { Check, X, Sparkles, Trash2, SearchCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Bullet, Experience } from "@/lib/resume/types";
import { CompetencyTags } from "@/components/review/parts";
import { cn } from "@/lib/cn";

type Checks = { startsWithActionVerb: boolean; hasNumber: boolean; wordCount: number; lengthOk: boolean; firstPerson: boolean; weakPhrases: Array<{ term: string; replacement?: string }> };
type Rewrite = { text: string; competencies: string[] };

/** One bullet with Check This Bullet (deterministic) and an optional AI rewrite that only rephrases the student's words. */
export function BulletEditor({ bullet, exp, index, onChange, onRemove, handle }: {
  bullet: Bullet; exp: Experience; index: number; onChange: (b: Bullet) => void; onRemove: () => void; handle: React.ReactNode;
}) {
  const [checks, setChecks] = useState<Checks | null>(null);
  const [rewrites, setRewrites] = useState<Rewrite[] | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [busy, setBusy] = useState<"check" | "ai" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = `bullet-${bullet.id}`;

  async function run(ai: boolean) {
    setBusy(ai ? "ai" : "check");
    setError(null);
    try {
      const res = await fetch("/api/assist/bullet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: bullet.text, kind: exp.kind, title: exp.title, org: exp.org, current: /present|current/i.test(exp.end ?? ""), ai }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setChecks(json.checks);
      if (ai) { setRewrites(((json.rewrites ?? []) as Rewrite[]).filter((r) => r.text.trim().toLowerCase() !== bullet.text.trim().toLowerCase())); setQuestions(json.followUpQuestions ?? []); }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That check didn't run. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const items = checks
    ? [
        { ok: checks.startsWithActionVerb, good: "Starts with an action verb", bad: "Start with an action verb (Organized, Trained, Built...)" },
        { ok: checks.hasNumber, good: "Includes a number", bad: "Add a number if you have one: how many, how often, how much" },
        { ok: checks.lengthOk, good: `Good length (${checks.wordCount} words)`, bad: checks.wordCount < 6 ? `A bit short (${checks.wordCount} words). Say what you did and why it mattered.` : `Long (${checks.wordCount} words). Aim for one line.` },
        { ok: !checks.firstPerson, good: "No first-person pronouns", bad: "Drop I, me and my. Resumes are written without them." },
        ...(checks.weakPhrases.length ? [{ ok: false, good: "", bad: `Replace "${checks.weakPhrases[0].term}"${checks.weakPhrases[0].replacement ? ` (try "${checks.weakPhrases[0].replacement}")` : ""}` }] : []),
      ]
    : [];

  return (
    <div className="border-l-2 border-line-subtle bg-white py-1 pl-1">
      <div className="flex items-start gap-1">
        {handle}
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="sr-only">Bullet {index + 1}</label>
          <textarea
            id={id}
            rows={2}
            className="field min-h-0! resize-y py-2! text-[15px]!"
            value={bullet.text}
            onChange={(e) => { onChange({ ...bullet, text: e.target.value.replace(/\n/g, " ") }); setChecks(null); }}
            placeholder="Start with an action verb: Organized, Trained, Built, Led..."
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" loading={busy === "check"} disabled={!bullet.text.trim()} onClick={() => void run(false)}><SearchCheck size={16} aria-hidden="true" /> Check This Bullet</Button>
            {checks && <Button size="sm" variant="ghost" loading={busy === "ai"} onClick={() => void run(true)}><Sparkles size={16} aria-hidden="true" /> Suggest a Rewrite</Button>}
            <button type="button" onClick={onRemove} className="btn btn-ghost btn-sm ml-auto px-2!" aria-label={`Remove bullet ${index + 1}`}><Trash2 size={16} aria-hidden="true" /></button>
          </div>
          {error && <p role="alert" className="field-error">{error}</p>}
          {checks && (
            <ul className="m-0 mt-2 list-none space-y-1 p-0 text-sm" aria-label={`Check results for bullet ${index + 1}`}>
              {items.map((i, n) => (
                <li key={n} className="flex items-start gap-2">
                  <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center", i.ok ? "bg-wu-blue" : "bg-wu-yellow shadow-[inset_0_0_0_1.5px_var(--wu-dark-blue)]")} aria-hidden="true">
                    {i.ok ? <Check size={11} strokeWidth={3.5} color="white" /> : <X size={11} strokeWidth={3.5} color="var(--wu-dark-blue)" />}
                  </span>
                  <span className={i.ok ? "text-body" : "font-semibold text-heading"}><span className="sr-only">{i.ok ? "Pass: " : "Fix: "}</span>{i.ok ? i.good : i.bad}</span>
                </li>
              ))}
            </ul>
          )}
          {checks && items.every((i) => i.ok) && !rewrites && <p className="m-0 mt-2 text-sm font-semibold text-heading">This bullet passes every check.</p>}
          {rewrites && (
            <div className="mt-3 border border-line-subtle bg-sunken p-3" aria-live="polite">
              <p className="label-caps m-0 mb-2 text-secondary">Rewrite Options</p>
              {rewrites.length === 0 && <p className="m-0 text-sm text-secondary">We couldn&apos;t find a better way to say this without adding facts. It may already be fine.</p>}
              <ul className="m-0 list-none space-y-2 p-0">
                {rewrites.map((r, n) => (
                  <li key={n} className="flex flex-wrap items-start gap-2 bg-white p-2">
                    <span className="min-w-0 flex-1 text-[15px]">{r.text}</span>
                    <Button size="sm" onClick={() => { onChange({ ...bullet, text: r.text, competencies: r.competencies as Bullet["competencies"] }); setRewrites(null); setChecks(null); }}>Use This</Button>
                    <div className="basis-full"><CompetencyTags items={r.competencies} /></div>
                  </li>
                ))}
              </ul>
              {questions.length > 0 && (
                <div className="mt-2 text-sm text-body">
                  <p className="m-0 font-semibold text-heading">To make it stronger, think about:</p>
                  <ul className="m-0 mt-1 list-disc pl-5">{questions.map((q) => <li key={q}>{q}</li>)}</ul>
                </div>
              )}
              <p className="m-0 mt-2 text-xs text-secondary">Replace any [#] or [result] with your real details, or delete it.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
