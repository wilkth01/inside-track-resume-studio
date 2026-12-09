import { NextResponse } from "next/server";
import { z } from "zod";
import { loadOwnedResume } from "@/lib/draft";
import { logEvent } from "@/lib/usage";
import { jsonError } from "@/lib/api";

const Body = z.object({ type: z.enum(["export_pdf", "inside_track_station_completed", "coach_message"]), payload: z.record(z.string(), z.unknown()).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadOwnedResume(id);
  if (!r) return jsonError("We couldn't find that resume.", 404);
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Unknown event.");
  await logEvent(r.userId, b.data.type, { resumeId: id, ...(b.data.payload ?? {}) });
  return NextResponse.json({ ok: true });
}
