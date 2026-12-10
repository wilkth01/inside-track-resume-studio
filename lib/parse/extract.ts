import "server-only";
import { MAX_UPLOAD_BYTES } from "@/lib/config";

export class ExtractError extends Error {
  constructor(public readonly userMessage: string) {
    super(userMessage);
  }
}

/** Rebuilds visual lines from positioned PDF text items. */
async function pdfToText(buf: Uint8Array): Promise<string> {
  const { extractTextItems } = await import("unpdf");
  const { items } = await extractTextItems(buf.slice()); // copy: pdf.js detaches the buffer it is given
  const pages: string[] = [];
  for (const pageItems of items) {
    const rows: Array<{ y: number; parts: Array<{ x: number; s: string; w: number }> }> = [];
    for (const it of pageItems) {
      if (!it.str) continue;
      let row = rows.find((r) => Math.abs(r.y - it.y) < Math.max(2, it.fontSize * 0.35));
      if (!row) rows.push((row = { y: it.y, parts: [] }));
      row.parts.push({ x: it.x, s: it.str, w: it.width });
    }
    rows.sort((a, b) => b.y - a.y);
    const lines = rows.map((r) => {
      r.parts.sort((a, b) => a.x - b.x);
      let out = "";
      let end = -Infinity;
      for (const p of r.parts) {
        const gap = p.x - end;
        if (out && gap > 1.5 && !out.endsWith(" ") && !p.s.startsWith(" ")) out += gap > 18 ? "  " : " ";
        out += p.s;
        end = p.x + p.w;
      }
      return out.replace(/\s+$/, "");
    });
    pages.push(lines.join("\n"));
  }
  return pages.join("\n");
}

function htmlToText(html: string): string {
  return html
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<\/(p|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function normalizeText(t: string): string {
  return t
    .replace(/\r\n?/g, "\n")
    .replace(/[•●▪◦‣∙]\s*/g, "• ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractResumeText(file: { name: string; type: string; bytes: Uint8Array }): Promise<string> {
  if (file.bytes.byteLength > MAX_UPLOAD_BYTES) throw new ExtractError("That file is larger than 5 MB. Try a smaller file, or paste your text.");
  const name = file.name.toLowerCase();
  let text = "";
  try {
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      text = await pdfToText(file.bytes);
      if (text.replace(/\s/g, "").length < 40) throw new ExtractError("This PDF looks like a scanned image, so we can't read its text. Paste your text instead.");
    } else if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.convertToHtml({ buffer: Buffer.from(file.bytes) });
      text = htmlToText(value);
    } else if (name.endsWith(".txt") || file.type.startsWith("text/")) {
      text = new TextDecoder().decode(file.bytes);
    } else {
      throw new ExtractError("We couldn't read that file. Try a PDF or Word document, or paste your text.");
    }
  } catch (e) {
    if (e instanceof ExtractError) throw e;
    throw new ExtractError("We couldn't read that file. Try a PDF or Word document, or paste your text.");
  }
  text = normalizeText(text);
  if (text.length < 40) throw new ExtractError("We couldn't find much text in that file. Paste your text instead.");
  return text;
}
