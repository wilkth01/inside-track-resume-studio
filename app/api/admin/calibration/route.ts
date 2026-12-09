import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminGuard } from "@/lib/admin/auth";
import { jsonError } from "@/lib/api";
import { SampleSchema } from "@/lib/admin/calibration";


export async function POST(req: Request) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = SampleSchema.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Add a label, the resume text and at least one counselor level.");
  const s = await db.calibrationSample.create({ data: b.data });
  return NextResponse.json({ id: s.id });
}
