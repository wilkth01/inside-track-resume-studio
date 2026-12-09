import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminGuard } from "@/lib/admin/auth";
import { DraftSchema, loadRubric, saveDraft } from "@/lib/admin/rubric";
import { jsonError } from "@/lib/api";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const r = await loadRubric(id);
  if (!r) return jsonError("Rubric not found.", 404);
  if (r.status !== "DRAFT") return jsonError("Published and archived versions can't be edited. Start a new draft.", 409);
  const b = DraftSchema.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError(b.error.issues[0]?.message ? `Check the rubric: ${b.error.issues[0].path.join(" ")} ${b.error.issues[0].message}` : "Check the rubric fields.");
  await saveDraft(id, b.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const r = await loadRubric(id);
  if (!r || r.status !== "DRAFT") return jsonError("Only drafts can be deleted.", 409);
  await db.rubric.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
