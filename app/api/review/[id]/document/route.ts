import { loadReviewFor } from "@/lib/review/access";
import { db } from "@/lib/db";
import { handleError, jsonError } from "@/lib/api";

/** The uploaded file as a PDF (converted from Word where needed), for the review page. Owner and staff only. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const review = await loadReviewFor(id);
    if (!review?.documentId) return jsonError("No original document for this review.", 404);
    const doc = await db.sourceDocument.findUnique({ where: { id: review.documentId }, select: { pdf: true } });
    if (!doc?.pdf) return jsonError("No original document for this review.", 404);
    return new Response(Buffer.from(doc.pdf), {
      headers: { "Content-Type": "application/pdf", "Cache-Control": "private, max-age=3600", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" },
    });
  } catch (e) {
    return handleError(e);
  }
}
