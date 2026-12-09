import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { loadOwnedResume } from "@/lib/draft";
import { coerceResume } from "@/lib/resume/types";
import { applyPatches } from "@/lib/resume/patch";
import { coachTurn } from "@/lib/llm/tasks";
import { logEvent } from "@/lib/usage";
import { handleError, jsonError } from "@/lib/api";
import type { CoachMsg } from "@/lib/coach/types";

const Body = z.object({ resumeId: z.string(), message: z.string().max(2000).default("") });

/** One coach turn: apply the facts the student stated, store proposals for approval, advance the step. */
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json());
    if (!b.success) return jsonError("Type a reply first.");
    const resume = await loadOwnedResume(b.data.resumeId);
    if (!resume) return jsonError("We couldn't find that resume.", 404);
    const session = (await db.coachSession.findFirst({ where: { resumeId: resume.id }, orderBy: { updatedAt: "desc" } })) ?? (await db.coachSession.create({ data: { resumeId: resume.id, messages: [], currentStep: "start" } }));
    const messages = (session.messages as CoachMsg[]) ?? [];
    const message = b.data.message.trim();
    if (!message && messages.length) return jsonError("Type a reply first.");
    const data = coerceResume(resume.data);
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    const turn = await coachTurn({ resume: data, step: messages.length ? session.currentStep : "start", history, studentMessage: message });
    const { data: next, idMap } = applyPatches(data, turn.updates ?? []);
    const validExp = new Set(next.experience.map((e) => e.id));
    const proposals = (turn.proposedBullets ?? [])
      .map((p) => ({ ...p, experienceId: idMap[p.experienceId] ?? p.experienceId }))
      .map((p) => (validExp.has(p.experienceId) ? p : { ...p, experienceId: next.experience[next.experience.length - 1]?.id ?? "" }))
      .filter((p) => p.experienceId && p.text.trim());
    const assistant: CoachMsg = { role: "assistant", content: turn.reply, ...(proposals.length ? { proposals } : {}), ...(turn.quickReplies?.length ? { quickReplies: turn.quickReplies } : {}) };
    const updatedMessages: CoachMsg[] = [...messages, ...(message ? [{ role: "user" as const, content: message }] : []), assistant];
    const step = turn.nextStep || session.currentStep;
    await db.$transaction([
      db.resume.update({ where: { id: resume.id }, data: { data: next, pathway: "COACH" } }),
      db.coachSession.update({ where: { id: session.id }, data: { messages: updatedMessages, currentStep: step } }),
    ]);
    if (message) await logEvent(resume.userId, "coach_message", { resumeId: resume.id, step });
    return NextResponse.json({ messages: updatedMessages, step, data: next });
  } catch (e) {
    return handleError(e);
  }
}
