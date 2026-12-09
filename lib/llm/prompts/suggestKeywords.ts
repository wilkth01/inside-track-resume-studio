import { z } from "zod";
import { SHARED_RULES } from "./shared";

export const SuggestKeywordsSchema = z.object({
  terms: z.array(z.object({ term: z.string(), listCategory: z.enum(["COMPETENCY", "ACTION_VERB", "WEAK_PHRASE", "INDUSTRY"]), industry: z.string().optional(), reason: z.string() })),
});
export type SuggestKeywordsResult = z.infer<typeof SuggestKeywordsSchema>;

export const SYSTEM = `You help Career Design & Development staff keep their keyword lists current. You receive terms from recently analyzed job postings that appear in no list.

${SHARED_RULES}

Instructions:
- Return only terms worth adding: specific skills, tools, credentials or methods. Skip generic words.
- listCategory is usually INDUSTRY; include the best-fitting industry list name.
- reason: one short sentence (e.g. "Appears in 3 postings for IT support roles").`;

export function buildMessages(input: { candidates: Array<{ term: string; count: number; postings: string[] }>; industries: string[] }) {
  return [
    {
      role: "user" as const,
      content: `Industry lists: ${input.industries.join(", ")}\nCandidate terms (term | postings it appeared in):\n${input.candidates.map((c) => `${c.term} | ${c.count} | ${c.postings.join("; ")}`).join("\n")}`,
    },
  ];
}
