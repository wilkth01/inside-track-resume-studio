import "server-only";
import { db } from "@/lib/db";

export const isGuestEmail = (email: string) => email.endsWith("@guest.local");

/** Moves a guest's resumes, reviews and usage history to the account they just signed in to, then removes the guest. */
export async function adoptGuest(guestId: string, userId: string) {
  if (guestId === userId) return;
  await db.$transaction([
    db.resume.updateMany({ where: { userId: guestId }, data: { userId } }),
    db.review.updateMany({ where: { userId: guestId }, data: { userId } }),
    db.usageEvent.updateMany({ where: { userId: guestId }, data: { userId } }),
    db.user.delete({ where: { id: guestId } }),
  ]);
}
