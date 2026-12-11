import { NextResponse } from "next/server";
import { SITE_COOKIE, SITE_COOKIE_MAX_AGE, safeNext, siteToken } from "@/lib/siteGate";

/** Checks the shared beta password (a plain form post, so it works without JavaScript). */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const password = String(form?.get("password") ?? "");
  const next = safeNext(String(form?.get("next") ?? "/"));
  const expected = process.env.SITE_PASSWORD;
  const base = new URL(req.url);
  // Behind a proxy (Railway), build redirects from the forwarded host so they don't point at the container.
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? base.protocol.replace(":", "");
  const origin = host ? `${proto}://${host}` : base.origin;
  if (!expected) return NextResponse.redirect(`${origin}${next}`, 303);
  const a = new TextEncoder().encode(password), b = new TextEncoder().encode(expected);
  let ok = a.length === b.length;
  for (let i = 0; i < b.length; i++) if ((a[i] ?? 0) !== b[i]) ok = false;
  if (!ok) return NextResponse.redirect(`${origin}/gate?error=1&next=${encodeURIComponent(next)}`, 303);
  const res = NextResponse.redirect(`${origin}${next}`, 303);
  res.cookies.set(SITE_COOKIE, await siteToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: SITE_COOKIE_MAX_AGE,
  });
  return res;
}
