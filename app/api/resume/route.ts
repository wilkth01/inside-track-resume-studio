import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { ensureUser } from "@/lib/user";
import { setDraftId } from "@/lib/session";
import { emptyResume } from "@/lib/resume/types";
import { parseResumeText } from "@/lib/llm/tasks";
import { toDTO } from "@/lib/draft";
import { handleError, jsonError } from "@/lib/api";

const Body = z.object({ text: z.string().max(40000).optional() });

/** Start a new build: from parsed text when given, otherwise empty. Becomes the current draft. */
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json().catch(() => ({})));
    if (!b.success) return jsonError("That resume text couldn't be read.");
    const user = await ensureUser();
    const fromText = (b.data.text ?? "").trim();
    if (fromText && fromText.length < 40) return jsonError("Add a bit more of your resume, or start fresh.");
    const data = fromText ? await parseResumeText(fromText) : emptyResume(user.name === "Guest Student" ? "" : user.name);
    if (!data.contact.email && !user.email.endsWith("@guest.local")) data.contact.email = user.email;
    const first = (data.contact.name || user.name).split(" ")[0];
    const resume = await db.resume.create({ data: { userId: user.id, title: first && first !== "Guest" ? `${first}'s Resume` : "My Resume", data, pathway: fromText ? "UPLOAD" : "FORM" } });
    await setDraftId(resume.id);
    return NextResponse.json(toDTO(resume));
  } catch (e) {
    return handleError(e);
  }
}
