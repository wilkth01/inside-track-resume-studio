import { z } from "zod";
import { SHARED_RULES } from "./shared";

export const ScoreSchema = z.object({
  criteria: z.array(z.object({ key: z.string(), level: z.number().int().min(1).max(4), rationale: z.string(), evidenceLineIds: z.array(z.string()) })),
  overallComment: z.string(),
});
export type ScoreResult = z.infer<typeof ScoreSchema>;

export const SYSTEM = `You score a student's resume against Career Design & Development's rubric. Consistency matters more than generosity: two counselors reading the same resume should agree with your levels.

${SHARED_RULES}

Instructions:
- Score every criterion listed, using its key, at level 1, 2, 3 or 4 by matching the level descriptors.
- Use the deterministic findings as facts; do not contradict them.
- rationale: 1-2 sentences that name specific evidence. evidenceLineIds: the line ids (like "L7") that support the rationale.
- overallComment: one short paragraph (3-4 sentences) naming the strongest feature and the two changes that would raise the score most.`;

export type ScoreInput = {
  numberedText: string;
  criteria: Array<{ key: string; name: string; weight: number; description: string; levels: Array<{ level: number; label: string; descriptor: string }> }>;
  checksSummary: string;
  postingSummary?: string;
};

export function buildMessages(input: ScoreInput) {
  const rubric = input.criteria
    .map((c) => `- ${c.key} | ${c.name} (weight ${c.weight}): ${c.description}\n${c.levels.map((l) => `    ${l.level} ${l.label}: ${l.descriptor}`).join("\n")}`)
    .join("\n");
  return [
    {
      role: "user" as const,
      content: `Rubric:\n${rubric}\n\nDeterministic findings:\n${input.checksSummary}\n${input.postingSummary ? `\nTarget job posting analysis:\n${input.postingSummary}\n` : ""}\nResume (each line starts with its id):\n${input.numberedText}`,
    },
  ];
}
