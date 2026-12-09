/* Fictional calibration samples with fictional counselor scores (1-4 per criterion). */
import { SEED_STUDENTS } from "./students";

const byKey = Object.fromEntries(SEED_STUDENTS.map((s) => [s.key, s.resumeText]));

export const SEED_CALIBRATION: Array<{ label: string; resumeText: string; counselorScores: Record<string, number>; notes: string }> = [
  {
    label: "First-year, thin experience (Jordan)",
    resumeText: byKey.jordan,
    counselorScores: { header: 3, format: 2, organization: 2, bullets: 1, impact: 1, relevance: 1, skills: 2, mechanics: 2, concision: 3 },
    notes: "Typical first-year draft. Duty-based bullets, first-person line, no target.",
  },
  {
    label: "Junior nursing, solid (Priya)",
    resumeText: byKey.priya,
    counselorScores: { header: 4, format: 3, organization: 4, bullets: 3, impact: 3, relevance: 4, skills: 3, mechanics: 4, concision: 3 },
    notes: "Strong clinical section. Could quantify pediatric rotation.",
  },
  {
    label: "Senior engineering, wordy (Marcus)",
    resumeText: byKey.marcus,
    counselorScores: { header: 4, format: 2, organization: 3, bullets: 2, impact: 3, relevance: 3, skills: 3, mechanics: 3, concision: 1 },
    notes: "Great experience buried in long bullets and a generic objective.",
  },
  {
    label: "Sophomore business, weak verbs (Alicia)",
    resumeText: byKey.alicia,
    counselorScores: { header: 3, format: 3, organization: 3, bullets: 1, impact: 1, relevance: 2, skills: 2, mechanics: 3, concision: 3 },
    notes: "Treasurer role is undersold. Remove soft-skill claims from Skills.",
  },
  {
    label: "Communications, strong results (Terrence)",
    resumeText: byKey.terrence,
    counselorScores: { header: 4, format: 3, organization: 3, bullets: 4, impact: 4, relevance: 4, skills: 4, mechanics: 4, concision: 3 },
    notes: "Model example for quantified social media results.",
  },
  {
    label: "Adult learner, veteran (Sam)",
    resumeText: byKey.sam,
    counselorScores: { header: 3, format: 3, organization: 3, bullets: 3, impact: 3, relevance: 4, skills: 3, mechanics: 4, concision: 3 },
    notes: "Translate military terms for civilian readers.",
  },
];
