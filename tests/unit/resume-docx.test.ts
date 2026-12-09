import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { buildResumeDocx } from "@/lib/export/resumeDocx";
import { emptyResume } from "@/lib/resume/types";

function sample() {
  const r = emptyResume("Avery Demo");
  r.contact.email = "avery@example.edu";
  r.education.push({ id: "e1", school: "Widener University", degree: "B.A. Communication Studies", gradDate: "May 2027" });
  r.experience.push({ id: "x1", kind: "internship", title: "Social Media Intern", org: "Demo Arts Council", start: "Jun 2026", end: "Aug 2026", bullets: [{ id: "b1", text: "Planned 3 posts a week", competencies: [] }] });
  r.experience.push({ id: "x2", kind: "activity", title: "Member", org: "Film Club", bullets: [] });
  r.skills.technical = ["Canva"];
  r.publications = [{ id: "p1", text: "Demo, A. (2026). A poster.", date: "2026" }];
  return r;
}

describe("buildResumeDocx", () => {
  for (const t of ["basic", "professional", "creative", "academic"] as const) {
    it(`${t}: letter size, built-in heading styles, native bullets, no text boxes`, async () => {
      const zip = await JSZip.loadAsync(await buildResumeDocx(sample(), t));
      const xml = await zip.file("word/document.xml")!.async("string");
      expect(xml).toContain('w:w="12240"');
      expect(xml).toContain('w:h="15840"');
      expect(xml).toContain('w:val="Heading1"');
      expect(xml).toContain('w:val="Title"');
      expect(xml).toContain("<w:numPr>");
      expect(xml).not.toMatch(/txbx|w:drawing/);
      expect(xml).toContain("Planned 3 posts a week");
      if (t === "professional") expect(xml).toContain("Relevant Experience");
      if (t === "academic") {
        expect(xml).toContain("Publications");
        expect(Object.keys(zip.files).some((f) => f.startsWith("word/header"))).toBe(true);
      }
    });
  }
});
