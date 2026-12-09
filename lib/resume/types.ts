import { z } from "zod";

export const COMPETENCIES = [
  "career-self-development",
  "communication",
  "critical-thinking",
  "equity-inclusion",
  "leadership",
  "professionalism",
  "teamwork",
  "technology",
] as const;
export type Competency = (typeof COMPETENCIES)[number];
export const CompetencySchema = z.enum(COMPETENCIES);

export const COMPETENCY_LABELS: Record<Competency, string> = {
  "career-self-development": "Career & Self-Development",
  communication: "Communication",
  "critical-thinking": "Critical Thinking",
  "equity-inclusion": "Equity & Inclusion",
  leadership: "Leadership",
  professionalism: "Professionalism",
  teamwork: "Teamwork",
  technology: "Technology",
};

export const EXPERIENCE_KINDS = [
  "job",
  "internship",
  "coop",
  "externship",
  "research",
  "leadership",
  "volunteer",
  "activity",
  "global",
  "project",
] as const;
export type ExperienceKind = (typeof EXPERIENCE_KINDS)[number];
export const EXPERIENCE_KIND_LABELS: Record<ExperienceKind, string> = {
  job: "Paid Job",
  internship: "Internship",
  coop: "Co-op",
  externship: "Externship",
  research: "Research",
  leadership: "Leadership",
  volunteer: "Volunteer / Civic",
  activity: "Activity / Club",
  global: "Global Experience",
  project: "Project",
};

export const STATION_IDS = [
  "name",
  "major",
  "exploring",
  "research",
  "paid-jobs",
  "internships",
  "leadership",
  "civic",
  "global",
  "extracurriculars",
  "short-term",
  "long-term",
] as const;
export type StationId = (typeof STATION_IDS)[number];

const id = z.string().min(1);

export const BulletSchema = z.object({
  id,
  text: z.string(),
  competencies: z.array(CompetencySchema).default([]),
});
export type Bullet = z.infer<typeof BulletSchema>;

export const EducationSchema = z.object({
  id,
  school: z.string(),
  degree: z.string(),
  major: z.string().optional(),
  minor: z.string().optional(),
  gradDate: z.string().optional(),
  gpa: z.string().optional(),
  honors: z.array(z.string()).optional(),
  coursework: z.array(z.string()).optional(),
  studyAbroad: z.string().optional(),
});
export type Education = z.infer<typeof EducationSchema>;

export const ExperienceSchema = z.object({
  id,
  kind: z.enum(EXPERIENCE_KINDS),
  title: z.string(),
  org: z.string(),
  location: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  /** Professional template: true puts it under "Relevant Experience"; unset uses the kind. */
  relevant: z.boolean().optional(),
  bullets: z.array(BulletSchema).default([]),
});
export type Experience = z.infer<typeof ExperienceSchema>;

export const EntrySchema = z.object({
  id,
  text: z.string(),
  detail: z.string().optional(),
  date: z.string().optional(),
});
export type Entry = z.infer<typeof EntrySchema>;

export const StationStateSchema = z.object({
  status: z.enum(["empty", "started", "done"]),
  notes: z.string().optional(),
});

export const ResumeDataSchema = z.object({
  contact: z.object({
    name: z.string(),
    email: z.string().optional(),
    phone: z.string().optional(),
    location: z.string().optional(),
    linkedin: z.string().optional(),
    website: z.string().optional(),
  }),
  targetRole: z.string().optional(),
  industryListId: z.string().optional(),
  summary: z.string().optional(),
  education: z.array(EducationSchema).default([]),
  experience: z.array(ExperienceSchema).default([]),
  skills: z.object({
    technical: z.array(z.string()).default([]),
    languages: z.array(z.string()).default([]),
    certifications: z.array(z.string()).default([]),
    other: z.array(z.string()).default([]),
  }),
  competencies: z.array(CompetencySchema).default([]),
  publications: z.array(EntrySchema).optional(),
  presentations: z.array(EntrySchema).optional(),
  grants: z.array(EntrySchema).optional(),
  teaching: z.array(EntrySchema).optional(),
  awards: z.array(EntrySchema).optional(),
  service: z.array(EntrySchema).optional(),
  references: z.array(EntrySchema).optional(),
  meta: z.object({
    insideTrack: z.record(z.string(), StationStateSchema).default({}),
    longTermPlans: z.string().optional(),
    accent: z.enum(["teal", "burgundy", "slate", "forest"]).optional(),
  }),
});
export type ResumeData = z.infer<typeof ResumeDataSchema>;

export const CV_SECTIONS = ["publications", "presentations", "grants", "teaching", "awards", "service", "references"] as const;
export type CvSection = (typeof CV_SECTIONS)[number];
export const CV_SECTION_LABELS: Record<CvSection, string> = {
  publications: "Publications",
  presentations: "Presentations",
  grants: "Grants & Awards",
  teaching: "Teaching",
  awards: "Honors",
  service: "Professional Service",
  references: "References",
};

let counter = 0;
export function newId(prefix = "id"): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyResume(name = ""): ResumeData {
  return {
    contact: { name },
    education: [],
    experience: [],
    skills: { technical: [], languages: [], certifications: [], other: [] },
    competencies: [],
    meta: { insideTrack: {} },
  };
}

/** Parses unknown JSON into ResumeData, filling defaults; never throws. */
export function coerceResume(raw: unknown): ResumeData {
  const r = ResumeDataSchema.safeParse(raw);
  if (r.success) return r.data;
  const base = emptyResume();
  if (raw && typeof raw === "object") {
    const merged = { ...base, ...(raw as object) };
    const again = ResumeDataSchema.safeParse(merged);
    if (again.success) return again.data;
  }
  return base;
}

/** Recomputes the aggregated skills tray from bullet competencies. */
export function aggregateCompetencies(data: ResumeData): Competency[] {
  const set = new Set<Competency>();
  for (const e of data.experience) for (const b of e.bullets) for (const c of b.competencies) set.add(c);
  return COMPETENCIES.filter((c) => set.has(c));
}

export function competencyCounts(data: ResumeData): Record<Competency, number> {
  const counts = Object.fromEntries(COMPETENCIES.map((c) => [c, 0])) as Record<Competency, number>;
  for (const e of data.experience) for (const b of e.bullets) for (const c of b.competencies) counts[c]++;
  return counts;
}
