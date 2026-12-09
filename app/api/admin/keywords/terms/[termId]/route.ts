import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { TermSchema, deleteTerm, updateTerm } from "@/lib/admin/keywords";

export async function PATCH(req: Request, { params }: { params: Promise<{ termId: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { termId } = await params;
  const b = TermSchema.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Enter a term (80 characters or fewer) and a weight from 1 to 3.");
  try {
    await updateTerm(termId, b.data);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return actionError(e);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ termId: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { termId } = await params;
  try {
    await deleteTerm(termId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return actionError(e);
  }
}
