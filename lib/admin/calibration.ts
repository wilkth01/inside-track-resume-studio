import { z } from "zod";

export const SampleSchema = z.object({
  label: z.string().trim().min(2).max(120),
  resumeText: z.string().trim().min(40).max(20000),
  counselorScores: z.record(z.string(), z.number().int().min(1).max(4)),
  notes: z.string().max(1000).default(""),
});
