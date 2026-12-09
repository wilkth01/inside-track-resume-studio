import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { loadOwnedResume } from "@/lib/draft";
import { coerceResume, newId } from "@/lib/resume/types";
import { handleError, jsonError } from "@/lib/api";
import type { CoachMsg } from "@/lib/coach/types";

const Body = z.object({ resumeId: z.string(), messageIndex: z.number().int().min(0), proposalIndex: z.number().int().min(0), status: z.enum(["added", "rejected"]), text: z.string().trim().max(400).optional() });

/** Add to Resume / Not Quite on a proposed bullet. Only an approval puts a bullet on the resume. */
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json());
    if (!b.success) return jsonError("That choice couldn't be saved.");
    const resume = await loadOwnedResume(b.data.resumeId);
    if (!resume) return jsonError("We couldn't find that resume.", 404);
    const session = await db.coachSession.findFirst({ where: { resumeId: resume.id }, orderBy: { updatedAt: "desc" } });
    if (!session) return jsonError("No coaching session found.", 404);
    const messages = session.messages as CoachMsg[];
    const p = messages[b.data.messageIndex]?.proposals?.[b.data.proposalIndex];
    if (!p) return jsonError("That suggestion is no longer available.", 404);
    if (p.status) return jsonError("You already answered that one.", 409);
    p.status = b.data.status;
    const data = coerceResume(resume.data);
    if (b.data.status === "added") {
      const text = b.data.text || p.text;
      p.text = text;
      const exp = data.experience.find((e) => e.id === p.experienceId);
      if (!exp) return jsonError("That experience was removed, so the bullet can't be added.", 409);
      exp.bullets.push({ id: newId("b"), text, competencies: p.competencies });
    }
    await db.$transaction([
      db.resume.update({ where: { id: resume.id }, data: { data } }),
      db.coachSession.update({ where: { id: session.id }, data: { messages } }),
    ]);
    return NextResponse.json({ messages, data });
  } catch (e) {
    return handleError(e);
  }
}
