import type { Competency } from "@/lib/resume/types";

export type Proposal = { experienceId: string; text: string; competencies: Competency[]; status?: "added" | "rejected" };
export type CoachMsg = { role: "user" | "assistant"; content: string; proposals?: Proposal[]; quickReplies?: string[] };

/** The 12 Inside Track stations in poster order (BUILD_PLAN §7.2). */
export const RAIL: Array<{ id: string; short: string; label: string }> = [
  { id: "name", short: "Name", label: "Name" },
  { id: "major", short: "Major", label: "Major & Minor" },
  { id: "exploring", short: "Exploring", label: "Exploring My Options" },
  { id: "research", short: "Research", label: "Research & Creative Activities" },
  { id: "paid-jobs", short: "Jobs", label: "Paid Jobs" },
  { id: "internships", short: "Internships", label: "Internships, Externships, & Co-ops" },
  { id: "leadership", short: "Leadership", label: "Leadership Experiences" },
  { id: "civic", short: "Civic", label: "Civic Engagement" },
  { id: "global", short: "Global", label: "Global Experiences" },
  { id: "extracurriculars", short: "Activities", label: "Extracurriculars" },
  { id: "short-term", short: "Short-term", label: "Short-term Plans" },
  { id: "long-term", short: "Long-term", label: "Longer-term Plans" },
];

export function railIndex(step: string): number {
  const station = step.split(":")[0];
  if (station === "summary" || station === "done") return RAIL.length;
  const i = RAIL.findIndex((r) => r.id === station);
  return i < 0 ? 0 : i;
}
