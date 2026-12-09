import { z } from "zod";
import { CompetencySchema } from "@/lib/resume/types";
import { SHARED_RULES, COMPETENCY_LIST } from "./shared";

export const PolishSchema = z.object({
  bullets: z.array(z.object({ text: z.string(), competencies: z.array(CompetencySchema) })),
  followUpQuestions: z.array(z.string()),
});
export type PolishResult = z.infer<typeof PolishSchema>;

export const SYSTEM = `You help a student turn their own rough notes about one experience into resume bullet points.

${SHARED_RULES}

Instructions:
- Write 2-3 bullet options. Each starts with a strong past-tense action verb (present tense if the role is current), is one line, and has no period at the end.
- Use only facts in the notes. If a count, frequency or result would help and is missing, insert [#] or [%].
- Tag each bullet with 0-2 competencies from ${COMPETENCY_LIST}.
- followUpQuestions: 1-3 short questions that would help the student add specifics (how many, how often, what changed).`;

export function buildMessages(input: { station: string; title?: string; org?: string; current?: boolean; notes: string }) {
  return [
    {
      role: "user" as const,
      content: `Experience type: ${input.station}\nRole: ${input.title || "(not given)"}\nOrganization: ${input.org || "(not given)"}\nCurrent role: ${input.current ? "yes" : "no or unknown"}\nStudent's notes in their own words:\n"""\n${input.notes}\n"""`,
    },
  ];
}
