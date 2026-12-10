import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureUser } from "@/lib/user";
import { runReview } from "@/lib/review/pipeline";
import { db } from "@/lib/db";
import { coerceResume } from "@/lib/resume/types";
import { resumeToText, type SectionId } from "@/lib/resume/sections";
import { handleError, jsonError } from "@/lib/api";

const Body = z.object({
  text: z.string().max(40000).optional(),
  resumeId: z.string().optional(),
  documentId: z.string().optional().nullable(),
  reviewType: z.enum(["RUBRIC", "RUBRIC_KEYWORDS", "POSTING"]),
  docType: z.enum(["RESUME", "CV"]).default("RESUME"),
  industryListId: z.string().optional().nullable(),
  postingId: z.string().optional().nullable(),
  postingText: z.string().max(20000).optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return jsonError("Some review details are missing. Check the form and try again.");
    const b = parsed.data;
    const user = await ensureUser();
    let text = b.text ?? "";
    if (b.resumeId) {
      const r = await db.resume.findFirst({ where: { id: b.resumeId, userId: user.id } });
      if (!r) return jsonError("We couldn't find that saved resume.", 404);
      text = text.trim() || resumeToText(coerceResume(r.data), r.sectionOrder as SectionId[] | null, b.docType === "CV");
    }
    if (text.trim().length < 40) return jsonError("Add your resume text first. Upload a file, paste it in, or pick a saved resume.");
    if (b.reviewType === "RUBRIC_KEYWORDS" && !b.industryListId) return jsonError("Choose a field for the keyword check.");
    if (b.reviewType === "POSTING" && !b.postingId && !b.postingText?.trim()) return jsonError("Paste a job posting or choose a sample.");
    let documentId: string | null = null;
    if (b.documentId) {
      const d = await db.sourceDocument.findFirst({ where: { id: b.documentId, userId: user.id }, select: { id: true } });
      documentId = d?.id ?? null;
    }
    const review = await runReview({ documentId, userId: user.id, text, reviewType: b.reviewType, docType: b.docType, industryListId: b.industryListId, postingId: b.postingId, postingText: b.postingText, resumeId: b.resumeId });
    return NextResponse.json({ id: review.id });
  } catch (e) {
    return handleError(e);
  }
}
