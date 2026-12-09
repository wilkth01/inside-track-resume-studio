import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { ResumeDataSchema } from "@/lib/resume/types";
import { SECTION_LABELS } from "@/lib/resume/sections";
import { handleError, jsonError } from "@/lib/api";
import { logEvent } from "@/lib/usage";

const Patch = z.object({
  data: ResumeDataSchema.optional(),
  templateId: z.enum(["basic", "professional", "creative", "academic"]).optional(),
  sectionOrder: z.array(z.enum(Object.keys(SECTION_LABELS) as [string, ...string[]])).nullable().optional(),
  title: z.string().trim().min(1).max(80).optional(),
  pathway: z.enum(["COACH", "INSIDE_TRACK", "FORM", "UPLOAD"]).optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadOwnedResume(id);
  if (!r) return jsonError("We couldn't find that resume.", 404);
  return NextResponse.json(toDTO(r));
}

/** Autosave from any pathway. All three pathways edit the same ResumeData. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await loadOwnedResume(id);
    if (!r) return jsonError("We couldn't find that resume.", 404);
    const b = Patch.safeParse(await req.json());
    if (!b.success) return jsonError("Some of those changes couldn't be saved.");
    const updated = await db.resume.update({ where: { id }, data: { ...b.data, sectionOrder: b.data.sectionOrder === undefined ? undefined : b.data.sectionOrder === null ? Prisma.DbNull : b.data.sectionOrder } });
    if (b.data.templateId && b.data.templateId !== r.templateId) await logEvent(r.userId, "template_selected", { templateId: b.data.templateId });
    if (b.data.pathway && b.data.pathway !== r.pathway) await logEvent(r.userId, "build_pathway_selected", { pathway: b.data.pathway });
    return NextResponse.json(toDTO(updated));
  } catch (e) {
    return handleError(e);
  }
}

/** Delete a saved resume (owner only). Reviews of it are kept; they lose the link to the resume. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadOwnedResume(id);
  if (!r) return jsonError("We couldn't find that resume.", 404);
  await db.resume.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
