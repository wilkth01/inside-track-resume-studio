import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { z } from "zod";
import { approveSuggestion, dismissSuggestion } from "@/lib/admin/keywords";

const Body = z.discriminatedUnion("action", [z.object({ action: z.literal("approve"), listId: z.string().min(1) }), z.object({ action: z.literal("dismiss") })]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Choose a list to add the term to.");
  try {
    if (b.data.action === "approve") await approveSuggestion(id, b.data.listId);
    else await dismissSuggestion(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return actionError(e);
  }
}
