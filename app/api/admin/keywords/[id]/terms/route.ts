import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { TermSchema, addTerm } from "@/lib/admin/keywords";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const b = TermSchema.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Enter a term (80 characters or fewer) and a weight from 1 to 3.");
  try {
    const k = await addTerm(id, b.data);
    return NextResponse.json({ id: k.id });
  } catch (e) {
    return actionError(e);
  }
}
