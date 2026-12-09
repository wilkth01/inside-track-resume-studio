import { NextResponse } from "next/server";
import { extractResumeText, ExtractError } from "@/lib/parse/extract";
import { jsonError, handleError } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("Choose a file to upload.");
    const text = await extractResumeText({ name: file.name, type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) });
    return NextResponse.json({ text, filename: file.name });
  } catch (e) {
    if (e instanceof ExtractError) return jsonError(e.userMessage, 422);
    return handleError(e);
  }
}
