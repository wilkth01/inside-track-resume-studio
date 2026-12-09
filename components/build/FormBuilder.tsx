"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus, Trash2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BuildShell } from "./BuildShell";
import { BulletEditor } from "./BulletEditor";
import { SortableList } from "./Sortable";
import { useDraft, type Draft } from "./useDraft";
import { CV_SECTIONS, CV_SECTION_LABELS, EXPERIENCE_KINDS, EXPERIENCE_KIND_LABELS, newId, type Education, type Entry, type Experience, type ResumeData } from "@/lib/resume/types";
import { cn } from "@/lib/cn";

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const PHONE_OK = /^(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;

function Text({ label, tip, value, onChange, error, required, type = "text", placeholder, autoComplete, className }: {
  label: string; tip?: string; value: string | undefined; onChange: (v: string) => void; error?: string | null; required?: boolean; type?: string; placeholder?: string; autoComplete?: string; className?: string;
}) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const showErr = touched && error;
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}{required && <span className="text-danger-500" aria-hidden="true"> *</span>}</label>
      <input
        id={id}
        type={type}
        className="field"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={showErr ? true : undefined}
        aria-describedby={[tip ? `${id}-tip` : "", showErr ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined}
        aria-required={required || undefined}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      {showErr && <p id={`${id}-err`} className="field-error">{error}</p>}
      {tip && <p id={`${id}-tip`} className="field-tip">{tip}</p>}
    </div>
  );
}

function ListText({ label, tip, value, onChange, className }: { label: string; tip?: string; value: string[] | undefined; onChange: (v: string[]) => void; className?: string }) {
  const [raw, setRaw] = useState((value ?? []).join(", "));
  return <Text label={label} tip={tip} value={raw} className={className} onChange={(v) => { setRaw(v); onChange(v.split(",").map((s) => s.trim()).filter(Boolean)); }} />;
}

function Card({ title, children, actions, id }: { title: string; children: ReactNode; actions?: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="bg-white p-5 shadow-sm md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="m-0 text-xl!">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function FormBuilder({ initial }: { initial: Draft }) {
  const { draft, setData, flush, save } = useDraft(initial, { pathway: "FORM" });
  const d = draft.data;
  const set = (fn: (d: ResumeData) => ResumeData) => setData(fn);
  const contact = (k: keyof ResumeData["contact"], v: string) => set((x) => ({ ...x, contact: { ...x.contact, [k]: v } }));
  const updEdu = (id: string, patch: Partial<Education>) => set((x) => ({ ...x, education: x.education.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  const updExp = (id: string, patch: Partial<Experience>) => set((x) => ({ ...x, experience: x.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  const [openCv, setOpenCv] = useState(CV_SECTIONS.some((s) => (d[s]?.length ?? 0) > 0));

  const nameErr = !d.contact.name.trim() ? "Add your name. It's the first thing an employer reads." : null;
  const emailErr = d.contact.email && !EMAIL_OK.test(d.contact.email.trim()) ? "Check this email address. It should look like name@example.edu." : !d.contact.email ? "Add an email address so employers can reach you." : null;
  const phoneErr = d.contact.phone && !PHONE_OK.test(d.contact.phone.trim()) ? "Check this phone number. Use 10 digits, like 610-555-0100." : null;

  return (
    <BuildShell draft={draft} save={save} flush={flush} pathway="FORM" title="Fill It In">
      <div className="flex flex-col gap-6">
        <p className="m-0 text-secondary">Fill in what applies to you and skip the rest. Your preview updates as you type, and everything saves automatically.</p>

        <Card title="Contact" id="sec-contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Full Name" required value={d.contact.name} onChange={(v) => contact("name", v)} error={nameErr} autoComplete="name" className="sm:col-span-2" tip="Use the name you want employers to call you." />
            <Text label="Email" type="email" required value={d.contact.email} onChange={(v) => contact("email", v)} error={emailErr} autoComplete="email" tip="Your Widener email or a simple personal one." />
            <Text label="Phone" type="tel" value={d.contact.phone} onChange={(v) => contact("phone", v)} error={phoneErr} autoComplete="tel" tip="Make sure your voicemail greeting sounds professional." />
            <Text label="City, State" value={d.contact.location} onChange={(v) => contact("location", v)} tip="City and state is enough. Leave off your street address." />
            <Text label="LinkedIn" value={d.contact.linkedin} onChange={(v) => contact("linkedin", v)} placeholder="linkedin.com/in/your-name" tip="Customize your LinkedIn URL before you add it." />
            <Text label="Portfolio or Website" value={d.contact.website} onChange={(v) => contact("website", v)} className="sm:col-span-2" tip="Optional. Add it if it shows work related to your goal." />
          </div>
        </Card>

        <Card title="Target and Summary" id="sec-summary">
          <Text label="Target Role" value={d.targetRole} onChange={(v) => set((x) => ({ ...x, targetRole: v }))} placeholder="Marketing Intern, Registered Nurse, Research Assistant" tip="Optional. The Professional and Creative templates show this under your name." />
          <div className="mt-4">
            <label htmlFor="summary" className="field-label">Summary</label>
            <textarea id="summary" className="field" value={d.summary ?? ""} onChange={(e) => set((x) => ({ ...x, summary: e.target.value }))} aria-describedby="summary-tip" />
            <p id="summary-tip" className="field-tip">Optional. Two lines on what you bring and what you&apos;re looking for. Most first- and second-year students can skip it.</p>
          </div>
        </Card>

        <Card title="Education" id="sec-edu" actions={<Button size="sm" variant="secondary" onClick={() => set((x) => ({ ...x, education: [...x.education, { id: newId("edu"), school: "Widener University", degree: "" }] }))}><Plus size={16} aria-hidden="true" /> Add Education</Button>}>
          {d.education.length === 0 && <p className="m-0 text-sm text-secondary">Add your school, even if you&apos;re a first-year student.</p>}
          <div className="flex flex-col gap-4">
            <SortableList items={d.education} label="education" onReorder={(education) => set((x) => ({ ...x, education }))} render={(e, i, handle) => (
              <fieldset className="m-0 border border-line-subtle p-4">
                <legend className="sr-only">Education {i + 1}</legend>
                <div className="mb-2 flex items-center gap-2">{handle}<span className="font-semibold text-heading">{e.school || `School ${i + 1}`}</span>
                  <button type="button" className="btn btn-ghost btn-sm ml-auto px-2!" onClick={() => set((x) => ({ ...x, education: x.education.filter((y) => y.id !== e.id) }))} aria-label={`Remove ${e.school || "this education entry"}`}><Trash2 size={16} aria-hidden="true" /></button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Text label="School" value={e.school} onChange={(v) => updEdu(e.id, { school: v })} className="sm:col-span-2" />
                  <Text label="Degree" value={e.degree} onChange={(v) => updEdu(e.id, { degree: v })} placeholder="B.S., B.A., B.S.N." tip="Spell it the way your program does." />
                  <Text label="Major" value={e.major} onChange={(v) => updEdu(e.id, { major: v })} />
                  <Text label="Minor" value={e.minor} onChange={(v) => updEdu(e.id, { minor: v })} />
                  <Text label="Graduation Date" value={e.gradDate} onChange={(v) => updEdu(e.id, { gradDate: v })} placeholder="May 2027" tip="Use your expected date if you haven't graduated." />
                  <Text label="GPA" value={e.gpa} onChange={(v) => updEdu(e.id, { gpa: v })} tip="Include it if it's 3.0 or higher." />
                  <ListText label="Honors" value={e.honors} onChange={(v) => updEdu(e.id, { honors: v })} tip="Separate with commas: Dean's List, Honors College." />
                  <ListText label="Relevant Coursework" value={e.coursework} onChange={(v) => updEdu(e.id, { coursework: v })} className="sm:col-span-2" tip="Separate with commas. Pick 3 to 6 courses that match your goal." />
                  <Text label="Study Abroad" value={e.studyAbroad} onChange={(v) => updEdu(e.id, { studyAbroad: v })} className="sm:col-span-2" />
                </div>
              </fieldset>
            )} />
          </div>
        </Card>

        <Card title="Experience" id="sec-exp" actions={<Button size="sm" variant="secondary" onClick={() => set((x) => ({ ...x, experience: [...x.experience, { id: newId("exp"), kind: "job", title: "", org: "", bullets: [{ id: newId("b"), text: "", competencies: [] }] }] }))}><Plus size={16} aria-hidden="true" /> Add Experience</Button>}>
          {d.experience.length === 0 && <p className="m-0 text-sm text-secondary">Jobs, internships, research, clubs, volunteering, athletics and class projects all count.</p>}
          <div className="flex flex-col gap-4">
            <SortableList items={d.experience} label="experience" onReorder={(experience) => set((x) => ({ ...x, experience }))} render={(e, i, handle) => {
              const current = /present|current/i.test(e.end ?? "");
              return (
                <fieldset className="m-0 border border-line-subtle p-4">
                  <legend className="sr-only">Experience {i + 1}</legend>
                  <div className="mb-3 flex items-center gap-2">{handle}<span className="font-semibold text-heading">{[e.title, e.org].filter(Boolean).join(", ") || `Experience ${i + 1}`}</span>
                    <button type="button" className="btn btn-ghost btn-sm ml-auto px-2!" onClick={() => set((x) => ({ ...x, experience: x.experience.filter((y) => y.id !== e.id) }))} aria-label={`Remove ${e.title || "this experience"}`}><Trash2 size={16} aria-hidden="true" /></button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`kind-${e.id}`} className="field-label">Type</label>
                      <select id={`kind-${e.id}`} className="field" value={e.kind} onChange={(ev) => updExp(e.id, { kind: ev.target.value as Experience["kind"] })}>
                        {EXPERIENCE_KINDS.map((k) => <option key={k} value={k}>{EXPERIENCE_KIND_LABELS[k]}</option>)}
                      </select>
                      <p className="field-tip">Decides which section it appears in.</p>
                    </div>
                    <Text label="Title or Role" value={e.title} onChange={(v) => updExp(e.id, { title: v })} placeholder="Shift Lead, Treasurer, Research Assistant" />
                    <Text label="Organization" value={e.org} onChange={(v) => updExp(e.id, { org: v })} />
                    <Text label="Location" value={e.location} onChange={(v) => updExp(e.id, { location: v })} placeholder="Chester, PA" />
                    <Text label="Start" value={e.start} onChange={(v) => updExp(e.id, { start: v })} placeholder="Sept 2025" tip="Month and year, in the same style throughout." />
                    <div>
                      <Text label="End" value={current ? "Present" : e.end} onChange={(v) => updExp(e.id, { end: v })} placeholder="May 2026" />
                      <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--wu-dark-blue)]" checked={current} onChange={(ev) => updExp(e.id, { end: ev.target.checked ? "Present" : "" })} /> I&apos;m still doing this</label>
                    </div>
                    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[var(--wu-dark-blue)]" checked={e.relevant ?? ["internship", "coop", "externship", "research", "job"].includes(e.kind)} onChange={(ev) => updExp(e.id, { relevant: ev.target.checked })} /> Relevant to my goal (Professional template lists it under Relevant Experience)</label>
                  </div>
                  <div className="mt-4">
                    <p className="field-label m-0">What You Did</p>
                    <p className="field-tip mt-0 mb-2">One accomplishment per bullet. {current ? "Use present tense for a current role." : "Use past tense."} Lead with what you did, then the result.</p>
                    <div className="flex flex-col gap-2">
                      <SortableList items={e.bullets} label={`bullets for ${e.title || "this experience"}`} onReorder={(bullets) => updExp(e.id, { bullets })} render={(b, bi, bh) => (
                        <BulletEditor bullet={b} exp={e} index={bi} handle={bh}
                          onChange={(nb) => updExp(e.id, { bullets: e.bullets.map((x) => (x.id === b.id ? nb : x)) })}
                          onRemove={() => updExp(e.id, { bullets: e.bullets.filter((x) => x.id !== b.id) })} />
                      )} />
                    </div>
                    <Button size="sm" variant="ghost" className="mt-2" onClick={() => updExp(e.id, { bullets: [...e.bullets, { id: newId("b"), text: "", competencies: [] }] })}><Plus size={16} aria-hidden="true" /> Add a Bullet</Button>
                  </div>
                </fieldset>
              );
            }} />
          </div>
        </Card>

        <Card title="Skills" id="sec-skills">
          <div className="grid gap-4 sm:grid-cols-2">
            <ListText label="Technical" value={d.skills.technical} onChange={(v) => set((x) => ({ ...x, skills: { ...x.skills, technical: v } }))} tip="Software, tools, lab or clinical skills. Separate with commas." />
            <ListText label="Languages" value={d.skills.languages} onChange={(v) => set((x) => ({ ...x, skills: { ...x.skills, languages: v } }))} tip="Include your level: Spanish (conversational)." />
            <ListText label="Certifications" value={d.skills.certifications} onChange={(v) => set((x) => ({ ...x, skills: { ...x.skills, certifications: v } }))} tip="CPR, ServSafe, Google Analytics and so on." />
            <ListText label="Other" value={d.skills.other} onChange={(v) => set((x) => ({ ...x, skills: { ...x.skills, other: v } }))} tip="Skip soft skills like teamwork. Show those in your bullets instead." />
          </div>
        </Card>

        <section aria-labelledby="sec-cv" className="bg-white shadow-sm">
          <h2 id="sec-cv" className="m-0 text-xl!">
            <button type="button" aria-expanded={openCv} onClick={() => setOpenCv((o) => !o)} className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent p-5 text-left font-headline text-xl font-extrabold text-heading md:p-6">
              Academic CV Sections <span className="flex items-center gap-2 font-sans text-sm font-normal text-secondary">Optional <ChevronDown size={18} className={cn("transition-transform", openCv && "rotate-180")} aria-hidden="true" /></span>
            </button>
          </h2>
          {openCv && (
            <div className="flex flex-col gap-5 px-5 pb-6 md:px-6">
              <p className="m-0 text-sm text-secondary">For graduate school, research or fellowship applications. These appear in the Academic CV template.</p>
              {CV_SECTIONS.map((s) => {
                const list = (d[s] ?? []) as Entry[];
                const setList = (next: Entry[]) => set((x) => ({ ...x, [s]: next }));
                return (
                  <fieldset key={s} className="m-0 border border-line-subtle p-4">
                    <legend className="px-1 font-semibold text-heading">{CV_SECTION_LABELS[s]}</legend>
                    {list.map((en, i) => (
                      <div key={en.id} className="mb-3 grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
                        <Text label={i === 0 ? "Entry" : `Entry ${i + 1}`} value={en.text} onChange={(v) => setList(list.map((y) => (y.id === en.id ? { ...y, text: v } : y)))} placeholder={s === "publications" ? "Author, A. (Year). Title. Journal." : ""} />
                        <Text label="Date" value={en.date} onChange={(v) => setList(list.map((y) => (y.id === en.id ? { ...y, date: v } : y)))} />
                        <button type="button" className="btn btn-ghost btn-sm px-2!" onClick={() => setList(list.filter((y) => y.id !== en.id))} aria-label={`Remove ${CV_SECTION_LABELS[s]} entry ${i + 1}`}><Trash2 size={16} aria-hidden="true" /></button>
                      </div>
                    ))}
                    <Button size="sm" variant="ghost" onClick={() => setList([...list, { id: newId("cv"), text: "" }])}><Plus size={16} aria-hidden="true" /> Add to {CV_SECTION_LABELS[s]}</Button>
                  </fieldset>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </BuildShell>
  );
}
