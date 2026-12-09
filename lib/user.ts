import "server-only";
import { db } from "@/lib/db";
import { getCurrentUser, setCurrentUser } from "@/lib/session";
import { newId } from "@/lib/resume/types";
import { logEvent } from "@/lib/usage";

/** Returns the signed-in user, or creates a guest so a student can try the tool without signing in. Route handlers only. */
export async function ensureUser() {
  const existing = await getCurrentUser();
  if (existing) return existing;
  const id = newId();
  const user = await db.user.create({ data: { name: "Guest Student", email: `guest-${id}@guest.local` } });
  await setCurrentUser(user.id);
  await logEvent(user.id, "session_start", { guest: true });
  return user;
}
