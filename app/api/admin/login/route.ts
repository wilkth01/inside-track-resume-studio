import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { setAdmin } from "@/lib/session";
import { jsonError } from "@/lib/api";

/** Staff sign-in with ADMIN_PASSWORD from .env.local. Production would use SSO. */
export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return jsonError("Staff sign-in isn't set up. Add ADMIN_PASSWORD to .env.local.", 503);
  const a = Buffer.from(String(password ?? "")), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return jsonError("That password isn't right.", 401);
  await setAdmin(true);
  return NextResponse.json({ ok: true });
}
