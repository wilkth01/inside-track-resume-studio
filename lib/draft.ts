import "server-only";
import { db } from "@/lib/db";
import { getCurrentUserId, getDraftId } from "@/lib/session";
import { coerceResume } from "@/lib/resume/types";
import type { SectionId } from "@/lib/resume/sections";
import { isTemplateId, type TemplateId } from "@/lib/templates/meta";

export type DraftDTO = { id: string; title: string; data: ReturnType<typeof coerceResume>; templateId: TemplateId; sectionOrder: SectionId[] | null; pathway: string; updatedAt: string };

export function toDTO(r: { id: string; title: string; data: unknown; templateId: string; sectionOrder: unknown; pathway: string; updatedAt: Date }): DraftDTO {
  return { id: r.id, title: r.title, data: coerceResume(r.data), templateId: isTemplateId(r.templateId) ? r.templateId : "basic", sectionOrder: (r.sectionOrder as SectionId[] | null) ?? null, pathway: r.pathway, updatedAt: r.updatedAt.toISOString() };
}

/** Loads a resume the current user owns (or the current draft when no id is given). */
export async function loadOwnedResume(id?: string | null) {
  const uid = await getCurrentUserId();
  if (!uid) return null;
  const rid = id || (await getDraftId());
  if (!rid) return null;
  return db.resume.findFirst({ where: { id: rid, userId: uid } });
}
