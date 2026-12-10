import { NextResponse } from "next/server";
import { extractResumeText, ExtractError } from "@/lib/parse/extract";
import { docxToPdf } from "@/lib/parse/docxToPdf";
import { jsonError, handleError } from "@/lib/api";
import { ensureUser } from "@/lib/user";
import { db } from "@/lib/db";

/** Reads an uploaded resume and keeps the file (as PDF where possible) so the review can show it as it looks. */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("Choose a file to upload.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const text = await extractResumeText({ name: file.name, type: file.type, bytes });
    const name = file.name.toLowerCase();
    const isPdf = name.endsWith(".pdf") || file.type === "application/pdf";
    const isDocx = name.endsWith(".docx") || file.type.includes("wordprocessingml");
    let documentId: string | null = null;
    let conversion: string | null = null;
    if (isPdf || isDocx) {
      const user = await ensureUser();
      const converted = isPdf ? { pdf: bytes, conversion: "PDF" as const } : await docxToPdf(bytes);
      const doc = await db.sourceDocument.create({
        data: { userId: user.id, filename: file.name.slice(0, 200), mimeType: isPdf ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document", original: bytes, pdf: converted.pdf, conversion: converted.conversion },
      });
      documentId = doc.id;
      conversion = converted.conversion;
    }
    return NextResponse.json({ text, filename: file.name, documentId, conversion });
  } catch (e) {
    if (e instanceof ExtractError) return jsonError(e.userMessage, 422);
    return handleError(e);
  }
}
