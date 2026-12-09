import { NextResponse } from "next/server";
import { setAdmin } from "@/lib/session";

export async function POST() {
  await setAdmin(false);
  return NextResponse.json({ ok: true });
}
