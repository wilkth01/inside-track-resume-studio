import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { extractResumeText, ExtractError } from "@/lib/parse/extract";

describe("extractResumeText", () => {
  it("reads plain text", async () => {
    const bytes = new TextEncoder().encode("Jordan Example\r\njordan@example.edu\r\n• Trained 6 new employees on the register");
    const t = await extractResumeText({ name: "r.txt", type: "text/plain", bytes });
    expect(t).toContain("• Trained 6 new employees");
    expect(t).not.toContain("\r");
  });

  it("reads a PDF and keeps line structure", async () => {
    const bytes = new Uint8Array(readFileSync("tests/fixtures/sample.pdf"));
    const t = await extractResumeText({ name: "sample.pdf", type: "application/pdf", bytes });
    const lines = t.split("\n");
    expect(lines[0]).toContain("Jordan Example");
    expect(t).toMatch(/Trained 6 new employees/);
    expect(lines.some((l) => /^EXPERIENCE$/.test(l.trim()))).toBe(true);
  });

  it("reads a DOCX with bullets", async () => {
    const doc = new Document({
      numbering: { config: [{ reference: "b", levels: [{ level: 0, format: "bullet", text: "•" }] }] },
      sections: [{ children: [
        new Paragraph({ children: [new TextRun("Jordan Example")] }),
        new Paragraph({ children: [new TextRun("EXPERIENCE")] }),
        new Paragraph({ children: [new TextRun("Organized a campus food drive for 200 students")], numbering: { reference: "b", level: 0 } }),
      ] }],
    });
    const bytes = new Uint8Array(await Packer.toBuffer(doc));
    const t = await extractResumeText({ name: "r.docx", type: "", bytes });
    expect(t).toContain("• Organized a campus food drive");
  });

  it("rejects oversize and unknown files with friendly messages", async () => {
    await expect(extractResumeText({ name: "a.pdf", type: "application/pdf", bytes: new Uint8Array(6 * 1024 * 1024) })).rejects.toBeInstanceOf(ExtractError);
    await expect(extractResumeText({ name: "a.png", type: "image/png", bytes: new Uint8Array(10) })).rejects.toThrow(/paste your text/);
  });
});
