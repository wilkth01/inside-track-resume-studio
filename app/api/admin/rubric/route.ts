import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { newDraft } from "@/lib/admin/rubric";

export async function POST(req: Request) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { appliesTo } = (await req.json().catch(() => ({}))) as { appliesTo?: string };
  const d = await newDraft(appliesTo === "CV" ? "CV" : "RESUME");
  return NextResponse.json({ id: d.id });
}
