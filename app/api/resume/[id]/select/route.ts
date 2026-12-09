import { NextResponse } from "next/server";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { setDraftId } from "@/lib/session";
import { jsonError } from "@/lib/api";

/** Make a saved resume the current draft (used by Open in Builder and My Resumes). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadOwnedResume(id);
  if (!r) return jsonError("We couldn't find that resume.", 404);
  await setDraftId(r.id);
  return NextResponse.json(toDTO(r));
}
