import { loadReviewFor } from "@/lib/review/access";
import { plainTextToDocx } from "@/lib/export/plainDocx";
import { logEvent } from "@/lib/usage";
import { jsonError, handleError } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const review = await loadReviewFor(id);
    if (!review) return jsonError("We couldn't find that review.", 404);
    const buf = await plainTextToDocx(review.workingText ?? review.sourceText);
    await logEvent(review.userId, "export_docx", { source: "review", reviewId: id });
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="Revised-Resume.docx"`,
      },
    });
  } catch (e) {
    return handleError(e);
  }
}
