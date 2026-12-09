import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminGuard } from "@/lib/admin/auth";
import { jsonError } from "@/lib/api";
import { SampleSchema } from "@/lib/admin/calibration";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const b = SampleSchema.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Add a label, the resume text and at least one counselor level.");
  await db.calibrationSample.update({ where: { id }, data: b.data });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  await db.calibrationSample.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
