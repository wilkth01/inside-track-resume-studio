import { describe, it, expect } from "vitest";
import { applyLineEdit, lineMap } from "@/lib/review/working";
import { wordDiff } from "@/lib/diff";
import { resumeToText } from "@/lib/resume/sections";
import { emptyResume } from "@/lib/resume/types";

describe("working copy edits", () => {
  const text = "Name\n\nEXPERIENCE\n  • Responsible for the register\nOther line";
  it("replaces the nth non-blank line and keeps the bullet", () => {
    const out = applyLineEdit(text, "L3", "Counted the register at close");
    expect(out.split("\n")[3]).toBe("  • Counted the register at close");
    expect(lineMap(out).L4).toBe("Other line");
  });
  it("ignores empty replacements and unknown ids", () => {
    expect(applyLineEdit(text, "L3", "   ")).toBe(text);
    expect(applyLineEdit(text, "L99", "x")).toBe(text);
  });
});

describe("wordDiff", () => {
  it("marks removed and added words", () => {
    const d = wordDiff("Responsible for opening the cafe", "Opened the cafe");
    expect(d.filter((p) => p.type === "del").map((p) => p.text).join("")).toContain("Responsible");
    expect(d.filter((p) => p.type === "add").map((p) => p.text).join("")).toContain("Opened");
    expect(d.filter((p) => p.type === "same").map((p) => p.text).join("")).toContain("the cafe");
  });
});

describe("resumeToText", () => {
  it("renders sections in order with bullets", () => {
    const r = emptyResume();
    r.contact.name = "Avery Demo";
    r.contact.email = "avery@example.edu";
    r.education.push({ id: "e1", school: "Widener University", degree: "B.S. Nursing", gradDate: "May 2027" });
    r.experience.push({ id: "x1", kind: "job", title: "Server", org: "Diner", start: "2024", end: "Present", bullets: [{ id: "b1", text: "Served 40 tables a shift", competencies: [] }] });
    const t = resumeToText(r);
    expect(t.split("\n")[0]).toBe("Avery Demo");
    expect(t).toMatch(/EDUCATION[\s\S]*EXPERIENCE/);
    expect(t).toContain("• Served 40 tables a shift");
  });
});
