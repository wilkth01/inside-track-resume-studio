import { NextResponse, type NextRequest } from "next/server";
import { SITE_COOKIE, isPublicPath, siteGateEnabled, validSiteCookie } from "@/lib/siteGate";

/** Staff beta: every page and API route needs the shared SITE_PASSWORD (when it is set). */
export async function proxy(request: NextRequest) {
  if (!siteGateEnabled()) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();
  if (await validSiteCookie(request.cookies.get(SITE_COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Enter the beta password first." }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/gate";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
