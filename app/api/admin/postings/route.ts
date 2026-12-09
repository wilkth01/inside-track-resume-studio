import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { z } from "zod";
import { db } from "@/lib/db";
import { analyzePosting } from "@/lib/llm/tasks";

const Body = z.object({ text: z.string().trim().min(80).max(20_000) });

/** Staff add a sample posting. It is analyzed once and offered to students on the review page. */
export async function POST(req: Request) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Paste the full posting (at least a few lines, 20,000 characters or fewer).");
  try {
    const a = await analyzePosting(b.data.text);
    const p = await db.jobPosting.create({ data: { title: a.title, org: a.org, text: b.data.text, analysis: a, savedByAdmin: true } });
    return NextResponse.json({ id: p.id, title: a.title });
  } catch (e) {
    return actionError(e);
  }
}
