import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { loadReviewFor } from "@/lib/review/access";
import { applyLineEdit, lineMap } from "@/lib/review/working";
import { logEvent } from "@/lib/usage";
import { handleError, jsonError } from "@/lib/api";
import { toLines } from "@/lib/resume/lines";

const Body = z.object({
  lineId: z.string().regex(/^L\d+$/),
  action: z.enum(["ACCEPTED", "EDITED", "DISMISSED", "RESTORED"]),
  text: z.string().max(600).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const review = await loadReviewFor(id);
    if (!review) return jsonError("We couldn't find that review.", 404);
    const b = Body.safeParse(await req.json());
    if (!b.success) return jsonError("That change couldn't be saved.");
    const { lineId, action, text } = b.data;
    let working = review.workingText ?? review.sourceText;
    if (action === "ACCEPTED" || action === "EDITED") {
      if (!text?.trim()) return jsonError("The new line is empty.");
      working = applyLineEdit(working, lineId, text);
    } else if (action === "RESTORED") {
      const original = toLines(review.sourceText).find((l) => l.id === lineId);
      if (original) working = applyLineEdit(working, lineId, original.raw);
    }
    await db.review.update({ where: { id }, data: { workingText: working } });
    await db.suggestionAction.create({ data: { reviewId: id, lineId, action } });
    if (action !== "RESTORED") await logEvent(review.userId, "suggestion_action", { reviewId: id, lineId, action });
    return NextResponse.json({ workingText: working, line: lineMap(working)[lineId] });
  } catch (e) {
    return handleError(e);
  }
}
