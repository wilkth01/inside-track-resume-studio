import { z } from "zod";
import { CompetencySchema, EXPERIENCE_KINDS } from "@/lib/resume/types";
import { SHARED_RULES, COMPETENCY_LIST } from "./shared";

export const ParsedResumeSchema = z.object({
  contact: z.object({ name: z.string(), email: z.string().optional(), phone: z.string().optional(), location: z.string().optional(), linkedin: z.string().optional(), website: z.string().optional() }),
  targetRole: z.string().optional(),
  summary: z.string().optional(),
  education: z.array(z.object({ school: z.string(), degree: z.string(), major: z.string().optional(), minor: z.string().optional(), gradDate: z.string().optional(), gpa: z.string().optional(), honors: z.array(z.string()).optional(), coursework: z.array(z.string()).optional(), studyAbroad: z.string().optional() })),
  experience: z.array(z.object({ kind: z.enum(EXPERIENCE_KINDS), title: z.string(), org: z.string(), location: z.string().optional(), start: z.string().optional(), end: z.string().optional(), bullets: z.array(z.object({ text: z.string(), competencies: z.array(CompetencySchema) })) })),
  skills: z.object({ technical: z.array(z.string()), languages: z.array(z.string()), certifications: z.array(z.string()), other: z.array(z.string()) }),
  publications: z.array(z.string()).optional(),
  presentations: z.array(z.string()).optional(),
  teaching: z.array(z.string()).optional(),
  awards: z.array(z.string()).optional(),
});
export type ParsedResume = z.infer<typeof ParsedResumeSchema>;

export const SYSTEM = `You convert the plain text of a student's resume into structured data for Widener University's Career Design & Development office.

${SHARED_RULES}

Instructions:
- Copy text exactly as written. Do not improve wording. Leave any field you cannot find empty.
- Classify each experience with one kind: job, internship, coop, externship, research, leadership, volunteer, activity, global, project.
- Tag each bullet with 0-2 competencies it shows evidence for, from: ${COMPETENCY_LIST}.
- Keep bullets in their original order.`;

export function buildMessages(text: string) {
  return [{ role: "user" as const, content: `Resume text:\n"""\n${text}\n"""` }];
}
