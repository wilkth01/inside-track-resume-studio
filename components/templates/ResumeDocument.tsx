import "@fontsource/carlito/400.css";
import "@fontsource/carlito/700.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
import "@fontsource/source-sans-3/700.css";
import "@fontsource/source-sans-3/400-italic.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/500.css";
import "@fontsource/eb-garamond/600.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/work-sans/400.css";
import "@fontsource/work-sans/600.css";
import "@fontsource/fraunces/700.css";
import "@fontsource/source-serif-4/400.css";
import "@fontsource/source-serif-4/600.css";
import "@fontsource/source-serif-4/700.css";
import "@fontsource/source-serif-4/400-italic.css";
import "./templates.css";
import type { CSSProperties, ReactNode } from "react";
import type { Education, Experience, ResumeData } from "@/lib/resume/types";
import { CV_SECTIONS } from "@/lib/resume/types";
import { SECTION_LABELS, dateRange, entriesFor, experiencesFor, orderedSections, skillLines, type SectionId } from "@/lib/resume/sections";
import { ACCENTS, isRelevant, type Accent, type TemplateId } from "@/lib/templates/meta";

type Props = { data: ResumeData; template: TemplateId; order?: SectionId[] | null };

function contactParts(d: ResumeData) {
  const c = d.contact;
  return [c.email, c.phone, c.location, c.linkedin, c.website].filter(Boolean) as string[];
}

function ExperienceEntry({ e, orgItalic }: { e: Experience; orgItalic?: boolean }) {
  const bullets = e.bullets.filter((b) => b.text.trim());
  return (
    <div className="rd-entry">
      <div className="rd-row">
        <p>
          <span className="rd-title">{e.title || "Role"}</span>
          {e.org && <>, <span className={orgItalic ? "rd-org" : undefined}>{e.org}</span></>}
          {e.location && <>, {e.location}</>}
        </p>
        <span className="rd-date">{dateRange(e.start, e.end)}</span>
      </div>
      {bullets.length > 0 && <ul>{bullets.map((b) => <li key={b.id}>{b.text}</li>)}</ul>}
    </div>
  );
}

function EducationEntry({ e }: { e: Education }) {
  const degree = [e.degree, e.major && !e.degree.toLowerCase().includes(e.major.toLowerCase()) ? e.major : ""].filter(Boolean).join(", ");
  return (
    <div className="rd-entry">
      <div className="rd-row">
        <p><span className="rd-title">{e.school || "School"}</span></p>
        <span className="rd-date">{e.gradDate}</span>
      </div>
      {degree && <p>{degree}{e.minor ? `; Minor in ${e.minor}` : ""}{e.gpa ? ` · GPA ${e.gpa}` : ""}</p>}
      {e.honors?.length ? <p>Honors: {e.honors.join(", ")}</p> : null}
      {e.coursework?.length ? <p>Relevant Coursework: {e.coursework.join(", ")}</p> : null}
      {e.studyAbroad ? <p>Study Abroad: {e.studyAbroad}</p> : null}
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-label={title} data-section={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function renderSection(d: ResumeData, s: SectionId, opts: { orgItalic?: boolean; skillGrid?: boolean; cite?: boolean } = {}) {
  const title = SECTION_LABELS[s];
  if (s === "summary") return <Section key={s} id={s} title={title}><p>{d.summary}</p></Section>;
  if (s === "education") return <Section key={s} id={s} title={title}>{d.education.map((e) => <EducationEntry key={e.id} e={e} />)}</Section>;
  if (s === "skills")
    return (
      <Section key={s} id={s} title={title}>
        {skillLines(d).map((l) =>
          opts.skillGrid ? (
            <div key={l.label} className="rd-skillrow"><b>{l.label}</b><span>{l.items.join(", ")}</span></div>
          ) : (
            <p key={l.label}><b>{l.label}:</b> {l.items.join(", ")}</p>
          ),
        )}
      </Section>
    );
  if ((CV_SECTIONS as readonly string[]).includes(s))
    return (
      <Section key={s} id={s} title={title}>
        {entriesFor(d, s).map((e) => (
          <p key={e.id} className={opts.cite ? "rd-cite" : "rd-entry"}>
            {e.text}{e.detail ? `. ${e.detail}` : ""}{e.date ? ` (${e.date})` : ""}
          </p>
        ))}
      </Section>
    );
  return <Section key={s} id={s} title={title}>{experiencesFor(d, s).map((e) => <ExperienceEntry key={e.id} e={e} orgItalic={opts.orgItalic} />)}</Section>;
}

function Basic({ data, order }: Omit<Props, "template">) {
  return (
    <article className="resume-doc tpl-basic">
      <header>
        <h1 className="rd-name">{data.contact.name || "Your Name"}</h1>
        <p className="rd-contact">{contactParts(data).join("  |  ")}</p>
      </header>
      {orderedSections(data, order).map((s) => renderSection(data, s))}
    </article>
  );
}

function Professional({ data, order }: Omit<Props, "template">) {
  const sections = orderedSections(data, order);
  const exp = data.experience.filter((e) => ["job", "internship", "coop", "externship", "research", "project", "leadership", "volunteer", "activity", "global"].includes(e.kind));
  const relevant = exp.filter(isRelevant);
  const additional = exp.filter((e) => !isRelevant(e));
  const expSections = new Set<SectionId>(["experience", "research", "projects", "leadership", "volunteer", "activities", "global"]);
  const firstExp = sections.find((s) => expSections.has(s));
  return (
    <article className="resume-doc tpl-professional">
      <header>
        <h1 className="rd-name">{data.contact.name || "Your Name"}</h1>
        {data.targetRole && <p className="rd-target">{data.targetRole}</p>}
        <p className="rd-contact">{contactParts(data).join("  ·  ")}</p>
      </header>
      {sections.map((s) => {
        if (!expSections.has(s)) return renderSection(data, s, { orgItalic: true, skillGrid: true });
        if (s !== firstExp) return null;
        return (
          <div key="exp">
            {relevant.length > 0 && <Section id="relevant" title="Relevant Experience">{relevant.map((e) => <ExperienceEntry key={e.id} e={e} orgItalic />)}</Section>}
            {additional.length > 0 && <Section id="additional" title="Additional Experience">{additional.map((e) => <ExperienceEntry key={e.id} e={e} orgItalic />)}</Section>}
          </div>
        );
      })}
    </article>
  );
}

function Creative({ data, order }: Omit<Props, "template">) {
  const accent = ACCENTS[(data.meta.accent ?? "teal") as Accent];
  const style = { "--accent": `#${accent.hex}`, "--accent-tint": `#${accent.tint}` } as CSSProperties;
  const main = orderedSections(data, order).filter((s) => s !== "skills");
  const c = data.contact;
  return (
    <article className="resume-doc tpl-creative" style={style}>
      <aside className="rd-side" aria-label="Contact and skills">
        <section aria-label="Contact">
          <h2>Contact</h2>
          {[c.email, c.phone, c.location].filter(Boolean).map((x) => <p key={x}>{x}</p>)}
        </section>
        {(c.linkedin || c.website) && (
          <section aria-label="Links">
            <h2>Links</h2>
            {[c.linkedin, c.website].filter(Boolean).map((x) => <p key={x}>{x}</p>)}
          </section>
        )}
        {skillLines(data).map((l) => (
          <section key={l.label} aria-label={l.label}>
            <h2>{l.label === "Other" ? "Skills" : l.label}</h2>
            <ul>{l.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </section>
        ))}
      </aside>
      <div className="rd-main">
        <header>
          <h1 className="rd-name">{c.name || "Your Name"}</h1>
          {data.targetRole && <p className="rd-target">{data.targetRole}</p>}
        </header>
        {main.map((s) => renderSection(data, s))}
      </div>
    </article>
  );
}

function Academic({ data, order }: Omit<Props, "template">) {
  const name = data.contact.name || "Your Name";
  const css = `@page cv { @top-right { content: "${name.replace(/["\\]/g, "")}  ·  " counter(page); font-family: Georgia, serif; font-size: 9pt; } } @page cv:first { @top-right { content: none; } }`;
  return (
    <article className="resume-doc tpl-academic">
      <style>{css}</style>
      <header>
        <h1 className="rd-name">{name}</h1>
        <p className="rd-contact">{contactParts(data).join("  ·  ")}</p>
      </header>
      {orderedSections(data, order, true).map((s) => renderSection(data, s, { cite: true }))}
    </article>
  );
}

export function ResumeDocument({ data, template, order }: Props) {
  if (template === "professional") return <Professional data={data} order={order} />;
  if (template === "creative") return <Creative data={data} order={order} />;
  if (template === "academic") return <Academic data={data} order={order} />;
  return <Basic data={data} order={order} />;
}
