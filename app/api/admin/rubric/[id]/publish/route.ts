import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { publish } from "@/lib/admin/rubric";
import { jsonError } from "@/lib/api";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const { changeNote } = (await req.json().catch(() => ({}))) as { changeNote?: string };
  if (!changeNote || changeNote.trim().length < 5) return jsonError("Write a short note on what changed.");
  try {
    await publish(id, changeNote.trim().slice(0, 500));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Couldn't publish.", 409);
  }
}
