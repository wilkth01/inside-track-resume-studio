import { NextResponse } from "next/server";
import { z } from "zod";
import { checkBullet } from "@/lib/checks/deterministic";
import { loadCheckInputs } from "@/lib/keywords";
import { polishEntry } from "@/lib/llm/tasks";
import { handleError, jsonError } from "@/lib/api";

const Body = z.object({ text: z.string().trim().min(1).max(400), kind: z.string().max(40).optional(), title: z.string().max(120).optional(), org: z.string().max(120).optional(), current: z.boolean().optional(), ai: z.boolean().optional() });

/** Check This Bullet: deterministic checks, plus an optional AI rewrite that only rephrases the student's words. */
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json());
    if (!b.success) return jsonError("Write a bullet first.");
    const inputs = await loadCheckInputs();
    const checks = checkBullet(b.data.text, inputs.actionVerbs, inputs.weakPhrases);
    if (!b.data.ai) return NextResponse.json({ checks });
    const r = await polishEntry({ station: b.data.kind ?? "experience", title: b.data.title, org: b.data.org, current: b.data.current, notes: b.data.text });
    return NextResponse.json({ checks, rewrites: r.bullets.slice(0, 2), followUpQuestions: r.followUpQuestions });
  } catch (e) {
    return handleError(e);
  }
}
