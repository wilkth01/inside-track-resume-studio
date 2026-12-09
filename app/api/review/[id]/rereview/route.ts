import { NextResponse } from "next/server";
import { z } from "zod";
import { loadOwnReview } from "@/lib/review/access";
import { runReview, type ReviewType } from "@/lib/review/pipeline";
import { handleError, jsonError } from "@/lib/api";

const Body = z.object({ text: z.string().max(40000).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const review = await loadOwnReview(id);
    if (!review) return jsonError("We couldn't find that review.", 404);
    const b = Body.safeParse(await req.json().catch(() => ({})));
    const text = (b.success && b.data.text?.trim()) || review.workingText || review.sourceText;
    const next = await runReview({
      userId: review.userId,
      text,
      reviewType: review.reviewType as ReviewType,
      docType: review.rubric.appliesTo === "CV" ? "CV" : "RESUME",
      industryListId: review.industryListId,
      postingId: review.postingId,
      resumeId: review.resumeId,
      previousReviewId: review.id,
    });
    return NextResponse.json({ id: next.id });
  } catch (e) {
    return handleError(e);
  }
}
