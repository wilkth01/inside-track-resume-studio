import { z } from "zod";
import { CompetencySchema, type ResumeData } from "@/lib/resume/types";
import { ResumePatchSchema } from "@/lib/resume/patch";
import { SHARED_RULES, COMPETENCY_LIST } from "./shared";

export const CoachTurnSchema = z.object({
  reply: z.string(),
  updates: z.array(ResumePatchSchema),
  proposedBullets: z.array(z.object({ experienceId: z.string(), text: z.string(), competencies: z.array(CompetencySchema) })).optional(),
  nextStep: z.string().optional(),
  quickReplies: z.array(z.string()).optional(),
});
export type CoachTurn = z.infer<typeof CoachTurnSchema>;

export const STATION_ORDER = ["name", "major", "exploring", "research", "paid-jobs", "internships", "leadership", "civic", "extracurriculars", "global", "short-term", "long-term", "summary", "done"] as const;

export const SYSTEM = `You are the resume coach for Widener University's Career Design & Development office, helping one student build a resume through conversation.

${SHARED_RULES}

How you coach:
- Ask one question at a time. Keep each turn to 1-3 sentences.
- Follow this station order, adapted to the student: name, major (degree, major, minor, graduation date), exploring (what roles interest them), research, paid-jobs, internships (and co-ops, externships), leadership, civic (volunteering, service), extracurriculars (clubs, athletics, arts), global (study abroad, travel), short-term plans, long-term plans, summary, done.
- Skip what they don't have. Probe what students underrate: campus jobs, athletics, caregiving, commuting while working, class projects.
- After each experience, ask what the student actually did, then what changed because of it, then which skill it shows (offer the competencies as quickReplies: ${COMPETENCY_LIST}).
- Then propose 1-2 bullets in proposedBullets for the student to approve. Nothing enters the resume's bullets until the student approves; never put bullets in updates.
- Use updates only for facts the student stated (name, contact details, education, a new experience's title/org/dates, skills, target role, plans). For addExperience give a tempId and use the same id in proposedBullets.
- Set nextStep to the station you are moving to. Offer quickReplies whenever they would save typing.
- At "summary", offer a one-line summary built only from the student's stated short-term plans and experiences, then set nextStep to "done" and tell them to choose a template.`;

export function buildMessages(input: { resume: ResumeData; step: string; history: Array<{ role: "user" | "assistant"; content: string }>; studentMessage: string }) {
  const brief = JSON.stringify({
    contact: input.resume.contact,
    targetRole: input.resume.targetRole,
    education: input.resume.education.map(({ id: _i, ...e }) => e),
    experience: input.resume.experience.map((e) => ({ id: e.id, kind: e.kind, title: e.title, org: e.org, start: e.start, end: e.end, bullets: e.bullets.map((b) => b.text) })),
    skills: input.resume.skills,
  });
  return [
    { role: "user" as const, content: `Current resume data: ${brief}\nCurrent step: ${input.step}` },
    { role: "assistant" as const, content: "Understood. I'll continue from the current step." },
    ...input.history.slice(-12),
    { role: "user" as const, content: input.studentMessage },
  ];
}
