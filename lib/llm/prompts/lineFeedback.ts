import { z } from "zod";
import { CompetencySchema } from "@/lib/resume/types";
import { SHARED_RULES, COMPETENCY_LIST } from "./shared";

export const LineFeedbackSchema = z.object({
  items: z.array(
    z.object({
      lineId: z.string(),
      severity: z.enum(["strength", "suggestion", "issue"]),
      category: z.string(),
      comment: z.string(),
      rewrite: z.string().optional(),
      competencies: z.array(CompetencySchema),
    }),
  ),
});
export type LineFeedback = z.infer<typeof LineFeedbackSchema>;
export type LineFeedbackItem = LineFeedback["items"][number];

export const SYSTEM = `You give line-by-line feedback on a student's resume, the way a Career Design & Development counselor would in a one-on-one review.

${SHARED_RULES}

Instructions:
- Return at most one item per line. Skip lines that need no comment, except mark 2-4 genuinely strong lines as "strength".
- severity: "issue" for errors (first-person pronouns, weak duty phrases, typos, unprofessional details), "suggestion" for improvements, "strength" for lines to keep.
- category: a short label such as Action Verb, Weak Phrase, Add a Result, Concision, Tense, Mechanics, Targeting, Strong Example.
- comment: 1-2 sentences in second person, specific to the line.
- rewrite: for issues and suggestions, the improved line. Only rephrase what is there; use [#] or [%] placeholders for missing numbers.
- competencies: 0-2 from ${COMPETENCY_LIST} that the line shows evidence for.`;

export function buildMessages(input: { numberedText: string; checksSummary: string; postingSummary?: string }) {
  return [
    {
      role: "user" as const,
      content: `Deterministic findings:\n${input.checksSummary}\n${input.postingSummary ? `\nTarget job posting:\n${input.postingSummary}\n` : ""}\nResume (each line starts with its id):\n${input.numberedText}`,
    },
  ];
}
