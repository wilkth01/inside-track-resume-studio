import type { Entry, Experience, ExperienceKind, ResumeData } from "./types";
import { CV_SECTIONS } from "./types";

export type SectionId =
  | "summary" | "education" | "experience" | "research" | "leadership" | "volunteer" | "activities" | "projects" | "global" | "skills"
  | "publications" | "presentations" | "grants" | "teaching" | "awards" | "service" | "references";

export const SECTION_LABELS: Record<SectionId, string> = {
  summary: "Summary",
  education: "Education",
  experience: "Experience",
  research: "Research Experience",
  leadership: "Leadership",
  volunteer: "Volunteer & Civic Engagement",
  activities: "Activities",
  projects: "Projects",
  global: "Global Experience",
  skills: "Skills",
  publications: "Publications",
  presentations: "Presentations",
  grants: "Grants & Awards",
  teaching: "Teaching Experience",
  awards: "Honors & Awards",
  service: "Professional Service",
  references: "References",
};

export const KIND_TO_SECTION: Record<ExperienceKind, SectionId> = {
  job: "experience", internship: "experience", coop: "experience", externship: "experience",
  research: "research", leadership: "leadership", volunteer: "volunteer", activity: "activities", global: "global", project: "projects",
};

export const DEFAULT_ORDER: SectionId[] = ["summary", "education", "experience", "research", "projects", "leadership", "volunteer", "global", "activities", "skills"];
export const CV_ORDER: SectionId[] = ["education", "research", "publications", "presentations", "grants", "teaching", "experience", "projects", "leadership", "service", "awards", "skills", "references"];

export function experiencesFor(data: ResumeData, section: SectionId): Experience[] {
  return data.experience.filter((e) => KIND_TO_SECTION[e.kind] === section);
}
export function entriesFor(data: ResumeData, section: SectionId): Entry[] {
  return (CV_SECTIONS as readonly string[]).includes(section) ? ((data as Record<string, unknown>)[section] as Entry[] | undefined) ?? [] : [];
}
export function hasSkills(data: ResumeData) {
  const s = data.skills;
  return s.technical.length + s.languages.length + s.certifications.length + s.other.length > 0;
}

/** Sections that have content, in the requested order (unknown or empty sections are skipped; missing ones appended). */
export function orderedSections(data: ResumeData, order?: SectionId[] | null, cv = false): SectionId[] {
  const base = order && order.length ? order : cv ? CV_ORDER : DEFAULT_ORDER;
  const all = [...base, ...(cv ? CV_ORDER : DEFAULT_ORDER), ...(Object.keys(SECTION_LABELS) as SectionId[])];
  const seen = new Set<SectionId>();
  const out: SectionId[] = [];
  for (const s of all) {
    if (seen.has(s) || !(s in SECTION_LABELS)) continue;
    seen.add(s);
    if (sectionHasContent(data, s)) out.push(s);
  }
  return out;
}

export function sectionHasContent(data: ResumeData, s: SectionId): boolean {
  if (s === "summary") return !!data.summary?.trim();
  if (s === "education") return data.education.length > 0;
  if (s === "skills") return hasSkills(data);
  if ((CV_SECTIONS as readonly string[]).includes(s)) return entriesFor(data, s).length > 0;
  return experiencesFor(data, s).length > 0;
}

export function dateRange(start?: string, end?: string) {
  if (start && end) return `${start} – ${end}`;
  return start || end || "";
}

export function skillLines(data: ResumeData): Array<{ label: string; items: string[] }> {
  const s = data.skills;
  return [
    { label: "Technical", items: s.technical },
    { label: "Languages", items: s.languages },
    { label: "Certifications", items: s.certifications },
    { label: "Other", items: s.other },
  ].filter((x) => x.items.length);
}

/** Plain-text rendering used for reviews and Send to Review. Mirrors the template order. */
export function resumeToText(data: ResumeData, order?: SectionId[] | null, cv = false): string {
  const out: string[] = [];
  const c = data.contact;
  out.push(c.name || "Your Name");
  const contact = [c.email, c.phone, c.location, c.linkedin, c.website].filter(Boolean).join(" | ");
  if (contact) out.push(contact);
  for (const s of orderedSections(data, order, cv)) {
    out.push("", SECTION_LABELS[s].toUpperCase());
    if (s === "summary") out.push(data.summary!.trim());
    else if (s === "education") {
      for (const e of data.education) {
        out.push([e.school, e.gradDate].filter(Boolean).join("  "));
        const deg = [e.degree, e.major && !e.degree.includes(e.major) ? e.major : ""].filter(Boolean).join(", ");
        if (deg) out.push(deg + (e.minor ? `, Minor in ${e.minor}` : ""));
        if (e.gpa) out.push(`GPA: ${e.gpa}`);
        if (e.honors?.length) out.push(`Honors: ${e.honors.join(", ")}`);
        if (e.coursework?.length) out.push(`Relevant Coursework: ${e.coursework.join(", ")}`);
        if (e.studyAbroad) out.push(`Study Abroad: ${e.studyAbroad}`);
      }
    } else if (s === "skills") {
      for (const l of skillLines(data)) out.push(`${l.label}: ${l.items.join(", ")}`);
    } else if ((CV_SECTIONS as readonly string[]).includes(s)) {
      for (const e of entriesFor(data, s)) out.push([e.text, e.detail, e.date].filter(Boolean).join(", "));
    } else {
      for (const e of experiencesFor(data, s)) {
        out.push([e.title, e.org].filter(Boolean).join(", ") + (e.location ? `, ${e.location}` : "") + (dateRange(e.start, e.end) ? `  ${dateRange(e.start, e.end)}` : ""));
        for (const b of e.bullets) if (b.text.trim()) out.push(`• ${b.text.trim()}`);
      }
    }
  }
  return out.join("\n");
}
