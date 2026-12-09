import { NextResponse } from "next/server";
import { z } from "zod";
import { polishEntry } from "@/lib/llm/tasks";
import { handleError, jsonError } from "@/lib/api";

const Body = z.object({ station: z.string().max(40), title: z.string().max(120).optional(), org: z.string().max(120).optional(), current: z.boolean().optional(), notes: z.string().trim().min(8).max(3000) });

/** Help Me Phrase This: turns the student's own notes into bullet options. */
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json());
    if (!b.success) return jsonError("Write a sentence or two about what you did first.");
    return NextResponse.json(await polishEntry(b.data));
  } catch (e) {
    return handleError(e);
  }
}
