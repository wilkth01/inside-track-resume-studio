import { z } from "zod";
import { SHARED_RULES } from "./shared";

export const PostingAnalysisSchema = z.object({
  title: z.string(),
  org: z.string(),
  requiredSkills: z.array(z.string()),
  preferredSkills: z.array(z.string()),
  keywords: z.array(z.string()),
  responsibilities: z.array(z.string()),
  level: z.string(),
});
export type PostingAnalysis = z.infer<typeof PostingAnalysisSchema>;

export const SYSTEM = `You analyze a job posting so a student can see what the employer is asking for.

${SHARED_RULES}

Instructions:
- requiredSkills and preferredSkills: short phrases (2-8 words) taken from the posting's required and preferred qualifications. Keep the employer's wording.
- keywords: 10-25 specific terms (tools, credentials, methods, domain terms) that a matching resume would mention.
- responsibilities: the main duties, one short phrase each.
- level: one of internship, entry, mid, senior, unspecified.`;

export function buildMessages(text: string) {
  return [{ role: "user" as const, content: `Job posting:\n"""\n${text}\n"""` }];
}
