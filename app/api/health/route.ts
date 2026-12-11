import { NextResponse } from "next/server";

/** Liveness check for the host. Public, returns nothing about the app's data. */
export function GET() {
  return NextResponse.json({ ok: true });
}
