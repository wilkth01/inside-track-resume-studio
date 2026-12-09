import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { loadOwnReview } from "@/lib/review/access";
import { parseResumeText } from "@/lib/llm/tasks";
import { setDraftId } from "@/lib/session";
import { handleError, jsonError } from "@/lib/api";

/** Open in Builder: converts the working copy to ResumeData and makes it the current draft. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const review = await loadOwnReview(id);
    if (!review) return jsonError("We couldn't find that review.", 404);
    const data = await parseResumeText(review.workingText ?? review.sourceText);
    const resume = await db.resume.create({
      data: { userId: review.userId, title: `${data.contact.name ? data.contact.name.split(" ")[0] + "'s " : ""}Revised Resume`, data, pathway: "UPLOAD", templateId: "basic" },
    });
    await setDraftId(resume.id);
    return NextResponse.json({ resumeId: resume.id, next: `/build?resume=${resume.id}` });
  } catch (e) {
    return handleError(e);
  }
}
