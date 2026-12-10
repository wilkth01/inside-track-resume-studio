/**
 * Optional shared-password gate for a hosted staff beta.
 * Off unless SITE_PASSWORD is set, so local development and the e2e suite are unaffected.
 * Uses Web Crypto so it runs in proxy.ts as well as in route handlers.
 */
export const SITE_COOKIE = "its_site";
export const SITE_COOKIE_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export function siteGateEnabled(): boolean {
  return !!process.env.SITE_PASSWORD;
}

/** Paths that must load before someone has entered the password. */
export function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/gate" ||
    pathname === "/api/gate" ||
    pathname === "/api/health" ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/brand/") ||
    pathname.startsWith("/fonts/")
  );
}

async function hmac(message: string): Promise<string> {
  const secret = process.env.SESSION_SECRET || "inside-track-demo-secret";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  let out = "";
  for (const b of sig) out += b.toString(16).padStart(2, "0");
  return out;
}

/** The cookie value is tied to the current password, so changing SITE_PASSWORD signs everyone out. */
export function siteToken(): Promise<string> {
  return hmac(`site:${process.env.SITE_PASSWORD ?? ""}`);
}

export async function validSiteCookie(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const expected = await siteToken();
  if (value.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < value.length; i++) diff |= value.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

/** Only same-site relative paths are allowed as the place to return to after the gate. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
