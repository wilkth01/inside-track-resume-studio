"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus, Sparkles, Trash2, X, Check, ArrowRight, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { COMPETENCIES, COMPETENCY_LABELS, EXPERIENCE_KIND_LABELS, newId, type Competency, type Education, type Experience, type ResumeData } from "@/lib/resume/types";
import type { Station } from "@/lib/insideTrack/map";
import { completeBlocker, draftSummary, entriesFor, statusOf } from "@/lib/insideTrack/stations";
import type { PolishResult } from "@/lib/llm/prompts/polishEntry";
import { cn } from "@/lib/cn";

type SetData = (fn: (d: ResumeData) => ResumeData) => void;

function Field({ label, tip, value, onChange, type = "text", placeholder, autoComplete, optional }: { label: string; tip?: string; value: string | undefined; onChange: (v: string) => void; type?: string; placeholder?: string; autoComplete?: string; optional?: boolean }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label} {optional && <span className="font-normal text-secondary">(optional)</span>}</label>
      <input id={id} type={type} className="field" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} aria-describedby={tip ? `${id}-tip` : undefined} />
      {tip && <p id={`${id}-tip`} className="field-tip m-0">{tip}</p>}
    </div>
  );
}

function Area({ label, tip, value, onChange, rows = 4, placeholder }: { label: string; tip?: string; value: string | undefined; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <textarea id={id} rows={rows} className="field min-h-0! resize-y" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-describedby={tip ? `${id}-tip` : undefined} maxLength={3000} />
      {tip && <p id={`${id}-tip`} className="field-tip m-0">{tip}</p>}
    </div>
  );
}

function ListField({ label, tip, value, onChange }: { label: string; tip?: string; value: string[] | undefined; onChange: (v: string[]) => void }) {
  const [raw, setRaw] = useState((value ?? []).join(", "));
  return <Field label={label} tip={tip} value={raw} optional onChange={(v) => { setRaw(v); onChange(v.split(",").map((s) => s.trim()).filter(Boolean)); }} />;
}

function setNote(d: ResumeData, key: string, notes: string): ResumeData {
  const prev = d.meta.insideTrack[key];
  return { ...d, meta: { ...d.meta, insideTrack: { ...d.meta.insideTrack, [key]: { status: prev?.status === "done" ? "done" : "started", notes } } } };
}

/** Marks a station as started the first time the student types in it. */
function touch(d: ResumeData, id: string): ResumeData {
  if (d.meta.insideTrack[id]?.status) return d;
  return { ...d, meta: { ...d.meta, insideTrack: { ...d.meta.insideTrack, [id]: { status: "started" } } } };
}

/** Skill chips for one bullet: suggested chips are highlighted, but only a click confirms them. */
function SkillChips({ bullet, suggested, onToggle }: { bullet: { text: string; competencies: Competency[] }; suggested: Competency[]; onToggle: (c: Competency) => void }) {
  const [more, setMore] = useState(false);
  const shown = more ? COMPETENCIES : COMPETENCIES.filter((c) => suggested.includes(c) || bullet.competencies.includes(c));
  return (
    <div className="mt-2">
      <p className="m-0 mb-1 text-xs text-secondary">{suggested.some((c) => !bullet.competencies.includes(c)) ? "Suggested skills are dashed. Select the ones this bullet really shows." : "Skills this bullet shows"}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Skills for: ${bullet.text.slice(0, 60)}`}>
        {shown.map((c) => (
          <button key={c} type="button" className={cn("tag", suggested.includes(c) && "tag-suggested")} aria-pressed={bullet.competencies.includes(c)} onClick={() => onToggle(c)}>
            {bullet.competencies.includes(c) && <Check size={14} aria-hidden="true" className="mr-1" />}
            {COMPETENCY_LABELS[c]}
          </button>
        ))}
        <button type="button" className="text-sm font-semibold text-link underline" onClick={() => setMore((m) => !m)} aria-expanded={more}>{more ? "Fewer Skills" : "More Skills"}</button>
      </div>
    </div>
  );
}

function EntryEditor({ station, exp, index, data, setData, onSkill }: { station: Station; exp: Experience; index: number; data: ResumeData; setData: SetData; onSkill: () => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PolishResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<Record<string, Competency[]>>({});
  const noteKey = `note:${exp.id}`;
  const notes = data.meta.insideTrack[noteKey]?.notes ?? "";
  const current = (exp.end ?? "").toLowerCase() === "present";

  const patch = (p: Partial<Experience>) => setData((d) => touch({ ...d, experience: d.experience.map((e) => (e.id === exp.id ? { ...e, ...p } : e)) }, station.id));

  async function phrase() {
    setError(null);
    if (notes.trim().length < 8) { setError("Write a sentence or two about what you did first."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/assist/polish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ station: station.title, title: exp.title, org: exp.org, current, notes }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "We couldn't phrase that right now. Try again in a moment.");
      setResult(body as PolishResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't phrase that right now.");
    } finally {
      setBusy(false);
    }
  }

  function addBullet(text: string, comps: Competency[]) {
    const id = newId("b");
    setSuggested((s) => ({ ...s, [id]: comps }));
    patch({ bullets: [...exp.bullets, { id, text, competencies: [] }] });
    setResult((r) => (r ? { ...r, bullets: r.bullets.filter((b) => b.text !== text) } : r));
  }

  function toggleSkill(bid: string, c: Competency) {
    const b = exp.bullets.find((x) => x.id === bid);
    if (!b) return;
    const on = b.competencies.includes(c);
    if (!on) onSkill();
    patch({ bullets: exp.bullets.map((x) => (x.id === bid ? { ...x, competencies: on ? x.competencies.filter((k) => k !== c) : [...x.competencies, c] } : x)) });
  }

  return (
    <fieldset className="m-0 border-0 border-l-4 border-blue-200 p-0 pl-4">
      <legend className="mb-3 flex w-full items-center justify-between gap-2 p-0 text-base font-semibold text-heading">
        <span>Entry {index + 1}{exp.title || exp.org ? `: ${[exp.title, exp.org].filter(Boolean).join(", ")}` : ""}</span>
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {station.kinds!.length > 1 && (
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor={`${exp.id}-kind`}>Type</label>
            <select id={`${exp.id}-kind`} className="field" value={exp.kind} onChange={(e) => patch({ kind: e.target.value as Experience["kind"] })}>
              {station.kinds!.map((k) => <option key={k} value={k}>{EXPERIENCE_KIND_LABELS[k]}</option>)}
            </select>
          </div>
        )}
        <Field label="Title or Role" value={exp.title} onChange={(v) => patch({ title: v })} placeholder={station.id === "research" ? "Research Assistant" : ""} />
        <Field label="Organization" value={exp.org} onChange={(v) => patch({ org: v })} />
        <Field label="Start" value={exp.start} onChange={(v) => patch({ start: v })} placeholder="Sep 2024" optional />
        <div>
          <Field label="End" value={current ? "Present" : exp.end} onChange={(v) => patch({ end: v })} placeholder="May 2025" optional />
          <label className="mt-1 flex items-center gap-2 text-sm"><input type="checkbox" checked={current} onChange={(e) => patch({ end: e.target.checked ? "Present" : "" })} /> I still do this</label>
        </div>
      </div>
      <div className="mt-3">
        <Area label="Notes in Your Own Words" tip="Write it the way you'd tell a friend. Nothing here prints until you add a bullet." value={notes} rows={4} onChange={(v) => setData((d) => touch(setNote(d, noteKey, v), station.id))} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" loading={busy} onClick={() => void phrase()}><Sparkles size={16} aria-hidden="true" /> Help Me Phrase This</Button>
        <Button variant="ghost" size="sm" onClick={() => setData((d) => ({ ...d, experience: d.experience.filter((e) => e.id !== exp.id) }))}><Trash2 size={16} aria-hidden="true" /> Remove Entry</Button>
      </div>
      {error && <p role="alert" className="field-error m-0 mt-2">{error}</p>}
      {result && (
        <div className="fade-in mt-3 bg-sunken p-3" aria-live="polite">
          <h4 className="m-0 mb-2 text-sm! font-semibold">Bullet Options From Your Notes</h4>
          {result.bullets.length === 0 ? <p className="m-0 text-sm">Every option is already on your resume.</p> : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {result.bullets.map((b) => (
                <li key={b.text} className="flex flex-wrap items-start justify-between gap-2 bg-white p-2.5">
                  <span className="min-w-0 flex-1 text-[15px]">{b.text}</span>
                  <Button size="sm" onClick={() => addBullet(b.text, b.competencies)} aria-label={`Add bullet: ${b.text}`}><Plus size={16} aria-hidden="true" /> Add</Button>
                </li>
              ))}
            </ul>
          )}
          {result.followUpQuestions.length > 0 && (
            <div className="mt-3">
              <p className="m-0 text-sm font-semibold text-heading">To make it stronger, add to your notes:</p>
              <ul className="m-0 mt-1 pl-5 text-sm">{result.followUpQuestions.map((q) => <li key={q}>{q}</li>)}</ul>
            </div>
          )}
          <p className="m-0 mt-2 text-xs text-secondary">Replace any [#] or [%] with your real number before you send this resume.</p>
        </div>
      )}
      {exp.bullets.length > 0 && (
        <div className="mt-4">
          <h4 className="m-0 mb-2 text-sm! font-semibold">On Your Resume</h4>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {exp.bullets.map((b, bi) => (
              <li key={b.id} className="bg-white p-3 shadow-sm">
                <div className="flex items-start gap-2">
                  <label htmlFor={`${b.id}-t`} className="sr-only">Bullet {bi + 1}</label>
                  <textarea id={`${b.id}-t`} rows={2} className="field min-h-0! flex-1 resize-y text-[15px]" value={b.text} onChange={(e) => patch({ bullets: exp.bullets.map((x) => (x.id === b.id ? { ...x, text: e.target.value } : x)) })} />
                  <Button variant="ghost" size="sm" aria-label={`Remove bullet ${bi + 1}`} onClick={() => patch({ bullets: exp.bullets.filter((x) => x.id !== b.id) })}><X size={16} aria-hidden="true" /></Button>
                </div>
                <SkillChips bullet={b} suggested={suggested[b.id] ?? []} onToggle={(c) => toggleSkill(b.id, c)} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </fieldset>
  );
}

function Section({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4">{children}</div>;
}

export function StationPanel({ station, data, setData, industries, onSkill, onComplete, onSkip, isLast, headingRef }: {
  station: Station; data: ResumeData; setData: SetData; industries: { id: string; name: string }[]; onSkill: () => void;
  onComplete: () => void; onSkip: () => void; isLast: boolean; headingRef?: React.Ref<HTMLHeadingElement>;
}) {
  const [blocker, setBlocker] = useState<string | null>(null);
  const status = statusOf(data, station.id);
  const edu: Education = data.education[0] ?? { id: "edu_main", school: "", degree: "" };
  const setEdu = (p: Partial<Education>) => setData((d) => touch({ ...d, education: d.education.length ? d.education.map((e, i) => (i === 0 ? { ...e, ...p } : e)) : [{ ...edu, ...p }] }, "major"));
  const setContact = (p: Partial<ResumeData["contact"]>) => setData((d) => touch({ ...d, contact: { ...d.contact, ...p } }, "name"));
  const stationNote = data.meta.insideTrack[station.id]?.notes ?? "";

  function complete() {
    const b = completeBlocker(data, station);
    setBlocker(b);
    if (!b) onComplete();
  }

  let body: ReactNode;
  if (station.kinds) {
    const list = entriesFor(data, station);
    body = (
      <Section>
        {list.length === 0 && <p className="m-0 text-[15px]">Nothing here yet. Add an entry, or skip this station if it doesn&apos;t apply to you yet.</p>}
        {list.map((e, i) => <EntryEditor key={e.id} station={station} exp={e} index={i} data={data} setData={setData} onSkill={onSkill} />)}
        <div>
          <Button variant="secondary" size="sm" onClick={() => setData((d) => touch({ ...d, experience: [...d.experience, { id: newId("exp"), kind: station.kinds![0], title: "", org: "", bullets: [] }] }, station.id))}>
            <Plus size={16} aria-hidden="true" /> {list.length ? "Add Another" : "Add an Entry"}
          </Button>
        </div>
      </Section>
    );
  } else if (station.id === "name") {
    body = (
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Full Name" value={data.contact.name} onChange={(v) => setContact({ name: v })} autoComplete="name" /></div>
        <Field label="Email" type="email" value={data.contact.email} onChange={(v) => setContact({ email: v })} autoComplete="email" tip="Use one you check every day." />
        <Field label="Phone" type="tel" value={data.contact.phone} onChange={(v) => setContact({ phone: v })} autoComplete="tel" optional />
        <Field label="City and State" value={data.contact.location} onChange={(v) => setContact({ location: v })} optional placeholder="Chester, PA" />
        <Field label="LinkedIn" value={data.contact.linkedin} onChange={(v) => setContact({ linkedin: v })} optional placeholder="linkedin.com/in/yourname" />
      </div>
    );
  } else if (station.id === "major") {
    body = (
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="School" value={edu.school} onChange={(v) => setEdu({ school: v })} placeholder="Widener University" /></div>
        <Field label="Degree" value={edu.degree} onChange={(v) => setEdu({ degree: v })} placeholder="Bachelor of Science" />
        <Field label="Major" value={edu.major} onChange={(v) => setEdu({ major: v })} />
        <Field label="Minor" value={edu.minor} onChange={(v) => setEdu({ minor: v })} optional />
        <Field label="Graduation Date" value={edu.gradDate} onChange={(v) => setEdu({ gradDate: v })} placeholder="May 2027" />
        <Field label="GPA" value={edu.gpa} onChange={(v) => setEdu({ gpa: v })} optional tip="Include it if it's 3.0 or higher." />
        <ListField label="Honors" value={edu.honors} onChange={(v) => setEdu({ honors: v })} tip="Separate with commas." />
        <div className="sm:col-span-2"><ListField label="Relevant Coursework" value={edu.coursework} onChange={(v) => setEdu({ coursework: v })} tip="Separate with commas. Pick courses that match your goal." /></div>
      </div>
    );
  } else if (station.id === "exploring") {
    body = (
      <Section>
        <Field label="A Role You're Aiming For" value={data.targetRole} onChange={(v) => setData((d) => touch({ ...d, targetRole: v }, "exploring"))} placeholder="Marketing Coordinator" tip="It's fine to be unsure. This helps us suggest keywords." />
        <div>
          <label htmlFor="it-industry" className="field-label">Field <span className="font-normal text-secondary">(optional)</span></label>
          <select id="it-industry" className="field" value={data.industryListId ?? ""} onChange={(e) => setData((d) => touch({ ...d, industryListId: e.target.value || undefined }, "exploring"))}>
            <option value="">Not sure yet</option>
            {industries.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <p className="field-tip m-0">Used for keyword checks. It doesn&apos;t print on your resume.</p>
        </div>
        <Area label="Other Things You're Curious About" value={stationNote} rows={3} onChange={(v) => setData((d) => setNote(d, "exploring", v))} />
      </Section>
    );
  } else if (station.id === "short-term") {
    const draft = draftSummary(data);
    body = (
      <Section>
        <Area label="What's Next for You" value={stationNote} rows={3} onChange={(v) => setData((d) => setNote(d, "short-term", v))} placeholder="A first job in marketing, or a summer internship" />
        <Field label="Target Role" value={data.targetRole} onChange={(v) => setData((d) => ({ ...d, targetRole: v }))} optional />
        <div>
          <Area label="Summary" value={data.summary} rows={2} onChange={(v) => setData((d) => ({ ...d, summary: v }))} tip="Optional. Most undergraduate resumes don't need one." />
          {draft && draft !== data.summary && (
            <Button className="mt-2" variant="secondary" size="sm" onClick={() => setData((d) => ({ ...d, summary: draft }))}>Use a Summary From My Plans</Button>
          )}
        </div>
      </Section>
    );
  } else {
    body = (
      <Section>
        <Area label="Where You'd Love to Be" value={data.meta.longTermPlans} rows={5} onChange={(v) => setData((d) => touch({ ...d, meta: { ...d.meta, longTermPlans: v } }, "long-term"))} />
        <p className="m-0 text-sm text-secondary">This is a reflection for you and your career coach. It doesn&apos;t print on your resume.</p>
      </Section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="label-caps m-0 text-secondary">Station {station.n} of 12{status === "done" ? " · Complete" : ""}</p>
        <h2 ref={headingRef} tabIndex={-1} className="m-0 mt-1 text-2xl!">{station.title}</h2>
        {station.subtitle && <p className="m-0 mt-1 text-[15px] text-secondary">{station.subtitle}</p>}
      </header>
      <div className="border-l-4 border-wu-yellow bg-sunken px-4 py-3">
        <p className="m-0 mb-1 text-sm font-semibold text-heading">Think About</p>
        <ul className="m-0 pl-5 text-[15px]">{station.prompts.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
      {body}
      {blocker && <p role="alert" className="field-error m-0">{blocker}</p>}
      <div className="sticky bottom-0 -mx-5 flex flex-wrap gap-2 border-t border-line-subtle bg-white px-5 py-3 md:-mx-6 md:px-6">
        <Button onClick={complete}><Check size={18} aria-hidden="true" /> {isLast ? "Complete This Station" : "Complete and Continue"} {!isLast && <ArrowRight size={18} aria-hidden="true" />}</Button>
        {!isLast && <Button variant="ghost" onClick={onSkip}><SkipForward size={18} aria-hidden="true" /> Skip This Station</Button>}
      </div>
    </div>
  );
}
