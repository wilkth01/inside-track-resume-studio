"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Printer, Send, Save, Check, PencilLine } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/Typography";
import { ResumePreview } from "@/components/templates/ResumePreview";
import { ResumeDocument } from "@/components/templates/ResumeDocument";
import { ACCENTS, TEMPLATES, type Accent, type TemplateId } from "@/lib/templates/meta";
import { CV_ORDER, DEFAULT_ORDER, SECTION_LABELS, sectionHasContent, type SectionId } from "@/lib/resume/sections";
import { useDraft, SaveStatus, type Draft } from "./useDraft";
import { cn } from "@/lib/cn";

export function FinishView({ initial }: { initial: Draft }) {
  const { draft, update, flush, save } = useDraft(initial);
  const [saved, setSaved] = useState(false);
  const cv = draft.templateId === "academic";
  const order = useMemo(() => {
    const base = draft.sectionOrder?.length ? draft.sectionOrder : cv ? CV_ORDER : DEFAULT_ORDER;
    const all = [...base, ...(cv ? CV_ORDER : DEFAULT_ORDER), ...(Object.keys(SECTION_LABELS) as SectionId[])];
    return Array.from(new Set(all)).filter((s) => sectionHasContent(draft.data, s));
  }, [draft.sectionOrder, draft.data, cv]);

  function move(i: number, dir: -1 | 1) {
    const next = [...order];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    update({ sectionOrder: next });
    setTimeout(() => document.getElementById(`order-${next[j]}-${dir === -1 ? "up" : "down"}`)?.focus(), 0);
  }

  async function printPdf() {
    await flush();
    void fetch(`/api/resume/${draft.id}/event`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "export_pdf", payload: { templateId: draft.templateId } }) });
    window.print();
  }

  return (
    <div className="bg-sunken">
      <div className="no-print dot-grid border-b border-line-subtle">
        <div className="container-page flex flex-wrap items-end justify-between gap-4 py-8">
          <SectionHeading as="h1" eyebrow="Finish" title="Choose a Template and Download" className="mb-0" deck="Every template uses the same content. Switch freely; nothing is lost." />
          <div className="flex items-center gap-3"><SaveStatus state={save} /><ButtonLink href="/build" variant="ghost" size="sm"><PencilLine size={16} aria-hidden="true" /> Edit My Content</ButtonLink></div>
        </div>
      </div>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="no-print flex flex-col gap-6">
          <section aria-labelledby="tpl-h" className="bg-white p-5 shadow-sm">
            <h2 id="tpl-h" className="m-0 mb-3 text-xl!">Template</h2>
            <fieldset className="m-0 border-0 p-0">
              <legend className="sr-only">Choose a template</legend>
              <div className="grid grid-cols-2 gap-3">
                {TEMPLATES.map((t) => {
                  const on = draft.templateId === t.id;
                  return (
                    <label key={t.id} className={cn("choice relative flex cursor-pointer flex-col gap-2 border-2 bg-white p-2", on ? "border-navy" : "border-line-subtle hover:border-blue-300")}>
                      <input type="radio" name="template" className="sr-only" checked={on} onChange={() => update({ templateId: t.id as TemplateId }, true)} aria-describedby={`tpl-${t.id}-d`} />
                      <span aria-hidden="true" className="relative block h-[132px] overflow-hidden border border-line-subtle bg-white">
                        <span className="absolute top-0 left-0 block origin-top-left" style={{ transform: "scale(0.156)", width: 816 }}>
                          <span className="resume-page block"><ResumeDocument data={draft.data} template={t.id} order={order} /></span>
                        </span>
                      </span>
                      <span className="flex items-center justify-between text-sm font-semibold text-heading">{t.name}{on && <Check size={16} className="text-navy" aria-hidden="true" />}</span>
                      <span id={`tpl-${t.id}-d`} className="sr-only">{t.purpose}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <p className="m-0 mt-3 text-sm text-secondary">{TEMPLATES.find((t) => t.id === draft.templateId)?.purpose}</p>

            {draft.templateId === "creative" && (
              <div className="mt-4">
                <fieldset className="m-0 border-0 p-0">
                  <legend className="field-label">Accent Color</legend>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(ACCENTS) as Accent[]).map((a) => {
                      const on = (draft.data.meta.accent ?? "teal") === a;
                      return (
                        <label key={a} className={cn("choice flex cursor-pointer items-center gap-2 border-2 px-2 py-1 text-sm", on ? "border-navy" : "border-line-subtle")}>
                          <input type="radio" name="accent" className="sr-only" checked={on} onChange={() => update({ data: { ...draft.data, meta: { ...draft.data.meta, accent: a } } })} />
                          <span className="h-4 w-4" style={{ background: `#${ACCENTS[a].hex}` }} aria-hidden="true" />
                          {ACCENTS[a].label}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="mt-4 border-l-4 border-wu-yellow bg-sunken p-3 text-sm text-body">
                  Some employer application systems read two-column layouts poorly. If you&apos;re applying through an online portal, the Professional template is safer. The Word download of this template uses a single column for that reason.
                  <Button size="sm" variant="secondary" className="mt-3 flex" onClick={() => update({ templateId: "professional" }, true)}>Switch to Professional</Button>
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="order-h" className="bg-white p-5 shadow-sm">
            <h2 id="order-h" className="m-0 mb-1 text-xl!">Section Order</h2>
            <p className="m-0 mb-3 text-sm text-secondary">Put your strongest section near the top. Education usually leads until you have internship or co-op experience.</p>
            <ol className="m-0 list-none space-y-1.5 p-0">
              {order.map((s, i) => (
                <li key={s} className="flex items-center gap-2 border border-line-subtle bg-white px-3 py-1.5">
                  <span className="w-5 font-mono text-xs text-muted">{i + 1}</span>
                  <span className="flex-1 text-sm font-semibold text-heading">{SECTION_LABELS[s]}</span>
                  <button id={`order-${s}-up`} type="button" className="btn btn-ghost btn-sm px-2!" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${SECTION_LABELS[s]} up`}><ArrowUp size={16} aria-hidden="true" /></button>
                  <button id={`order-${s}-down`} type="button" className="btn btn-ghost btn-sm px-2!" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${SECTION_LABELS[s]} down`}><ArrowDown size={16} aria-hidden="true" /></button>
                </li>
              ))}
            </ol>
            {draft.templateId === "professional" && <p className="m-0 mt-2 text-xs text-secondary">Professional groups all experience into Relevant and Additional, placed where your first experience section sits.</p>}
            {draft.sectionOrder && <Button size="sm" variant="ghost" className="mt-2" onClick={() => update({ sectionOrder: null }, true)}>Reset to Default Order</Button>}
          </section>

          <section aria-labelledby="dl-h" className="bg-white p-5 shadow-sm">
            <h2 id="dl-h" className="m-0 mb-3 text-xl!">Save and Download</h2>
            <label htmlFor="title" className="field-label">Resume Name</label>
            <input id="title" className="field" value={draft.title} onChange={(e) => update({ title: e.target.value || "My Resume" })} />
            <p className="field-tip">Only you see this name, in My Resumes.</p>
            <div className="mt-4 grid gap-2">
              <a className="btn btn-primary" href={`/api/resume/${draft.id}/docx?template=${draft.templateId}`} onClick={() => void flush()} download><Download size={18} aria-hidden="true" /> Download Word (.docx)</a>
              <Button variant="secondary" onClick={printPdf}><Printer size={18} aria-hidden="true" /> Download PDF</Button>
              <ButtonLink variant="secondary" href={`/review?resume=${draft.id}`} onClick={() => void flush()}><Send size={18} aria-hidden="true" /> Send to Review</ButtonLink>
              <Button variant="ghost" onClick={async () => { const ok = await flush(); setSaved(ok); update({ title: draft.title }, true); }}><Save size={18} aria-hidden="true" /> Save Resume</Button>
              {saved && <p role="status" className="m-0 text-sm text-heading">Saved to <a href="/my">My Resumes</a>.</p>}
            </div>
            <p className="m-0 mt-3 text-xs text-secondary">For PDF, choose &ldquo;Save as PDF&rdquo; in the print dialog and keep the paper size at Letter.</p>
          </section>
        </div>

        <div className="min-w-0">
          <h2 className="no-print sr-only">Preview</h2>
          <ResumePreview data={draft.data} template={draft.templateId} order={order} printable label="Full-page resume preview" />
        </div>
      </div>
    </div>
  );
}
