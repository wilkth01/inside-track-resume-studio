import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { z } from "zod";
import { db } from "@/lib/db";

const Body = z.object({ savedByAdmin: z.boolean() });

/** Toggle whether students can pick this posting as a sample. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Nothing to change.");
  try {
    await db.jobPosting.update({ where: { id }, data: b.data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return actionError(e);
  }
}

/** Reviews that used the posting keep their results; their link to the posting is cleared. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  try {
    await db.jobPosting.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return actionError(e);
  }
}
