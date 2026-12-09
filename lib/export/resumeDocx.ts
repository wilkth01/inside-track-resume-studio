import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, LevelFormat, Packer, PageNumber, Paragraph, TabStopType, TextRun,
} from "docx";
import type { Education, Experience, ResumeData } from "@/lib/resume/types";
import { CV_SECTIONS } from "@/lib/resume/types";
import { SECTION_LABELS, dateRange, entriesFor, experiencesFor, orderedSections, skillLines, type SectionId } from "@/lib/resume/sections";
import { ACCENTS, isRelevant, type Accent, type TemplateId } from "@/lib/templates/meta";

type Style = {
  body: string; head: string; size: number; nameSize: number; nameAlign: (typeof AlignmentType)[keyof typeof AlignmentType];
  headCaps: boolean; headColor: string; headSize: number; rule: boolean; contactSep: string;
};

const STYLES: Record<TemplateId, Style> = {
  basic: { body: "Calibri", head: "Calibri", size: 22, nameSize: 44, nameAlign: AlignmentType.CENTER, headCaps: true, headColor: "000000", headSize: 23, rule: true, contactSep: "  |  " },
  professional: { body: "Calibri", head: "Garamond", size: 21, nameSize: 52, nameAlign: AlignmentType.LEFT, headCaps: false, headColor: "000000", headSize: 25, rule: true, contactSep: "  ·  " },
  creative: { body: "Arial", head: "Georgia", size: 20, nameSize: 50, nameAlign: AlignmentType.LEFT, headCaps: false, headColor: "1F5F63", headSize: 25, rule: false, contactSep: "  ·  " },
  academic: { body: "Georgia", head: "Georgia", size: 21, nameSize: 40, nameAlign: AlignmentType.CENTER, headCaps: false, headColor: "000000", headSize: 23, rule: true, contactSep: "  ·  " },
};

const TEXT_WIDTH_TWIPS = 12240 - 2 * 936; // letter width minus 0.65in margins

function entryLine(left: TextRun[], right?: string) {
  return new Paragraph({
    keepNext: true,
    spacing: { before: 100 },
    tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH_TWIPS }],
    children: [...left, ...(right ? [new TextRun({ text: `\t${right}` })] : [])],
  });
}
const p = (text: string, opts: { bold?: boolean; italics?: boolean } = {}) => new Paragraph({ children: [new TextRun({ text, ...opts })] });
const bullet = (text: string) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun(text)] });

function experience(e: Experience) {
  const out = [entryLine([new TextRun({ text: e.title || "Role", bold: true }), new TextRun(e.org ? `, ${e.org}` : ""), new TextRun(e.location ? `, ${e.location}` : "")], dateRange(e.start, e.end))];
  for (const b of e.bullets) if (b.text.trim()) out.push(bullet(b.text.trim()));
  return out;
}
function education(e: Education) {
  const out = [entryLine([new TextRun({ text: e.school || "School", bold: true })], e.gradDate)];
  const degree = [e.degree, e.major && !e.degree.toLowerCase().includes(e.major.toLowerCase()) ? e.major : ""].filter(Boolean).join(", ");
  if (degree) out.push(p(`${degree}${e.minor ? `; Minor in ${e.minor}` : ""}${e.gpa ? ` · GPA ${e.gpa}` : ""}`));
  if (e.honors?.length) out.push(p(`Honors: ${e.honors.join(", ")}`));
  if (e.coursework?.length) out.push(p(`Relevant Coursework: ${e.coursework.join(", ")}`));
  if (e.studyAbroad) out.push(p(`Study Abroad: ${e.studyAbroad}`));
  return out;
}

export async function buildResumeDocx(data: ResumeData, template: TemplateId, order?: SectionId[] | null): Promise<Buffer> {
  const st = { ...STYLES[template] };
  if (template === "creative") st.headColor = ACCENTS[(data.meta.accent ?? "teal") as Accent].hex;
  const cv = template === "academic";
  const c = data.contact;
  const name = c.name || "Your Name";
  const children: Paragraph[] = [];
  const heading = (t: string) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(st.headCaps ? t.toUpperCase() : t)] });

  children.push(new Paragraph({ heading: HeadingLevel.TITLE, alignment: st.nameAlign, children: [new TextRun(name)] }));
  if (data.targetRole && template !== "basic" && template !== "academic") children.push(new Paragraph({ alignment: st.nameAlign, children: [new TextRun({ text: data.targetRole, italics: true })] }));
  const contact = [c.email, c.phone, c.location, c.linkedin, c.website].filter(Boolean).join(st.contactSep);
  if (contact) children.push(new Paragraph({ alignment: st.nameAlign, spacing: { after: 80 }, children: [new TextRun({ text: contact, size: st.size - 2 })] }));

  const sections = orderedSections(data, order, cv);
  const expSections = new Set<SectionId>(["experience", "research", "projects", "leadership", "volunteer", "activities", "global"]);
  let profPlaced = false;
  for (const s of sections) {
    if (template === "professional" && expSections.has(s)) {
      if (profPlaced) continue;
      profPlaced = true;
      const rel = data.experience.filter(isRelevant), add = data.experience.filter((e) => !isRelevant(e));
      if (rel.length) { children.push(heading("Relevant Experience")); rel.forEach((e) => children.push(...experience(e))); }
      if (add.length) { children.push(heading("Additional Experience")); add.forEach((e) => children.push(...experience(e))); }
      continue;
    }
    children.push(heading(SECTION_LABELS[s]));
    if (s === "summary") children.push(p(data.summary!.trim()));
    else if (s === "education") data.education.forEach((e) => children.push(...education(e)));
    else if (s === "skills") skillLines(data).forEach((l) => children.push(new Paragraph({ children: [new TextRun({ text: `${l.label}: `, bold: true }), new TextRun(l.items.join(", "))] })));
    else if ((CV_SECTIONS as readonly string[]).includes(s))
      entriesFor(data, s).forEach((e) => children.push(new Paragraph({ spacing: { before: 60 }, indent: { left: 432, hanging: 432 }, children: [new TextRun(`${e.text}${e.detail ? `. ${e.detail}` : ""}${e.date ? ` (${e.date})` : ""}`)] })));
    else experiencesFor(data, s).forEach((e) => children.push(...experience(e)));
  }

  const doc = new Document({
    creator: "Inside Track Resume Studio",
    title: `${name} ${cv ? "CV" : "Resume"}`,
    styles: {
      default: { document: { run: { font: st.body, size: st.size } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: st.head, size: st.nameSize, bold: template !== "professional", color: template === "creative" ? st.headColor : "000000" }, paragraph: { spacing: { after: 40 } } },
        {
          id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: st.head, size: st.headSize, bold: true, color: st.headColor, smallCaps: template === "professional" || template === "academic" },
          paragraph: { spacing: { before: 220, after: 60 }, ...(st.rule ? { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000", space: 1 } } } : {}) },
        },
      ],
    },
    numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
    sections: [{
      properties: { titlePage: cv, page: { size: { width: 12240, height: 15840 }, margin: { top: 792, bottom: 792, left: 936, right: 936 } } },
      headers: cv ? { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${name}  ·  `, size: 18 }), new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }), first: new Header({ children: [] }) } : undefined,
      footers: cv ? { default: new Footer({ children: [] }) } : undefined,
      children,
    }],
  });
  return Packer.toBuffer(doc);
}
