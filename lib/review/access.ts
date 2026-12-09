import "server-only";
import { db } from "@/lib/db";
import { getCurrentUserId, isAdmin } from "@/lib/session";

/** A review is visible to its owner and to staff. */
export async function loadReviewFor(id: string) {
  const review = await db.review.findUnique({ where: { id }, include: { rubric: true, posting: true, actions: { orderBy: { createdAt: "asc" } }, chats: true } });
  if (!review) return null;
  const uid = await getCurrentUserId();
  if (review.userId === uid || (await isAdmin())) return review;
  return null;
}
