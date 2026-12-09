import "server-only";
import { cookies } from "next/headers";
import { sign, unsign } from "./sign";
import { db } from "./db";

const USER_COOKIE = "its_user";
const ADMIN_COOKIE = "its_admin";
const DRAFT_COOKIE = "its_draft";

const cookieOpts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 30 };

export async function getCurrentUserId(): Promise<string | null> {
  const jar = await cookies();
  return unsign(jar.get(USER_COOKIE)?.value);
}
export async function getCurrentUser() {
  const id = await getCurrentUserId();
  if (!id) return null;
  return db.user.findUnique({ where: { id } });
}
export async function setCurrentUser(userId: string) {
  const jar = await cookies();
  jar.set(USER_COOKIE, sign(userId), cookieOpts);
}
export async function clearCurrentUser() {
  const jar = await cookies();
  jar.delete(USER_COOKIE);
  jar.delete(DRAFT_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return unsign(jar.get(ADMIN_COOKIE)?.value) === "admin";
}
export async function setAdmin(on: boolean) {
  const jar = await cookies();
  if (on) jar.set(ADMIN_COOKIE, sign("admin"), { ...cookieOpts, maxAge: 60 * 60 * 8 });
  else jar.delete(ADMIN_COOKIE);
}

export async function getDraftId(): Promise<string | null> {
  const jar = await cookies();
  return unsign(jar.get(DRAFT_COOKIE)?.value);
}
export async function setDraftId(id: string) {
  const jar = await cookies();
  jar.set(DRAFT_COOKIE, sign(id), cookieOpts);
}
