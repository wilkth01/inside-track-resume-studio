import { z } from "zod";
import { EXPERIENCE_KINDS, newId, aggregateCompetencies, type ResumeData } from "./types";

export const ResumePatchSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("setContact"), field: z.enum(["name", "email", "phone", "location", "linkedin", "website"]), value: z.string() }),
  z.object({ op: z.literal("setTargetRole"), value: z.string() }),
  z.object({ op: z.literal("setSummary"), value: z.string() }),
  z.object({ op: z.literal("setLongTermPlans"), value: z.string() }),
  z.object({
    op: z.literal("addEducation"),
    education: z.object({ school: z.string(), degree: z.string(), major: z.string().optional(), minor: z.string().optional(), gradDate: z.string().optional(), gpa: z.string().optional() }),
  }),
  z.object({
    op: z.literal("updateEducation"),
    field: z.enum(["school", "degree", "major", "minor", "gradDate", "gpa", "studyAbroad"]),
    value: z.string(),
  }),
  z.object({
    op: z.literal("addExperience"),
    experience: z.object({ tempId: z.string(), kind: z.enum(EXPERIENCE_KINDS), title: z.string(), org: z.string(), location: z.string().optional(), start: z.string().optional(), end: z.string().optional() }),
  }),
  z.object({ op: z.literal("updateExperience"), experienceId: z.string(), field: z.enum(["title", "org", "location", "start", "end"]), value: z.string() }),
  z.object({ op: z.literal("addSkills"), category: z.enum(["technical", "languages", "certifications", "other"]), values: z.array(z.string()) }),
  z.object({ op: z.literal("setStation"), station: z.string(), status: z.enum(["empty", "started", "done"]), notes: z.string().optional() }),
]);
export type ResumePatch = z.infer<typeof ResumePatchSchema>;

/** Applies patches immutably. Returns the new data and a map of tempId -> real experience id. */
export function applyPatches(data: ResumeData, patches: ResumePatch[]): { data: ResumeData; idMap: Record<string, string> } {
  const next: ResumeData = structuredClone(data);
  const idMap: Record<string, string> = {};
  for (const p of patches) {
    switch (p.op) {
      case "setContact":
        next.contact[p.field] = p.value;
        break;
      case "setTargetRole":
        next.targetRole = p.value;
        break;
      case "setSummary":
        next.summary = p.value;
        break;
      case "setLongTermPlans":
        next.meta.longTermPlans = p.value;
        break;
      case "addEducation":
        next.education.push({ id: newId("edu"), ...p.education });
        break;
      case "updateEducation": {
        if (!next.education.length) next.education.push({ id: newId("edu"), school: "Widener University", degree: "" });
        (next.education[0] as Record<string, unknown>)[p.field] = p.value;
        break;
      }
      case "addExperience": {
        const id = newId("exp");
        idMap[p.experience.tempId] = id;
        const { tempId: _t, ...rest } = p.experience;
        void _t;
        next.experience.push({ id, ...rest, bullets: [] });
        break;
      }
      case "updateExperience": {
        const e = next.experience.find((x) => x.id === (idMap[p.experienceId] ?? p.experienceId));
        if (e) (e as Record<string, unknown>)[p.field] = p.value;
        break;
      }
      case "addSkills": {
        const set = new Set(next.skills[p.category]);
        for (const v of p.values) if (v.trim()) set.add(v.trim());
        next.skills[p.category] = Array.from(set);
        break;
      }
      case "setStation":
        next.meta.insideTrack[p.station] = { ...(next.meta.insideTrack[p.station] ?? {}), status: p.status, ...(p.notes !== undefined ? { notes: p.notes } : {}) };
        break;
    }
  }
  next.competencies = aggregateCompetencies(next);
  return { data: next, idMap };
}
