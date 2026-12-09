import { describe, it, expect } from "vitest";
import { runChecks, checkBullet } from "@/lib/checks/deterministic";
import { matchKeywords, stem } from "@/lib/checks/keywords";
import { toLines } from "@/lib/resume/lines";
import { ACTION_VERB_SET, WEAK_PHRASES } from "@/lib/seed-data/keywords";
import { SEED_STUDENTS } from "@/lib/seed-data/students";

const inputs = { actionVerbs: ACTION_VERB_SET, weakPhrases: WEAK_PHRASES.map(([term, replacement]) => ({ term, replacement })) };
const jordan = SEED_STUDENTS.find((s) => s.key === "jordan")!.resumeText;
const terrence = SEED_STUDENTS.find((s) => s.key === "terrence")!.resumeText;

describe("line numbering", () => {
  it("numbers non-blank lines and classifies headings and bullets", () => {
    const lines = toLines("Name\n\nEDUCATION\n• Did a thing\nPlain line");
    expect(lines.map((l) => [l.id, l.kind])).toEqual([["L1", "text"], ["L2", "heading"], ["L3", "bullet"], ["L4", "text"]]);
    expect(lines[2].text).toBe("Did a thing");
  });
});

describe("deterministic checks", () => {
  const c = runChecks(jordan, inputs);
  it("finds contact info and sections", () => {
    expect(c.contact.email).toBe("jellis@demo.widener.edu");
    expect(c.contact.phone).toBe("(484) 555-0142");
    expect(c.contact.hasLinkedIn).toBe(false);
    expect(c.sections).toEqual(expect.arrayContaining(["EDUCATION", "EXPERIENCE", "SKILLS"]));
    expect(c.missingSections).toEqual([]);
  });
  it("estimates length", () => {
    expect(c.wordCount).toBeGreaterThan(80);
    expect(c.pageEstimate).toBe(1);
  });
  it("finds weak phrases with their lines", () => {
    const phrases = c.weakPhrases.map((w) => w.phrase);
    expect(phrases).toEqual(expect.arrayContaining(["responsible for", "helped with", "duties included", "team player", "participated in"]));
  });
  it("flags first-person pronouns", () => {
    const lines = toLines(jordan);
    const fp = c.bullets.firstPersonLineIds.map((id) => lines.find((l) => l.id === id)!.text);
    expect(fp.some((t) => t.startsWith("I was a team player"))).toBe(true);
  });
  it("measures action verbs and quantification", () => {
    const strong = runChecks(terrence, inputs);
    expect(strong.bullets.actionVerbRate).toBeGreaterThan(c.bullets.actionVerbRate);
    expect(strong.quantification.rate).toBeGreaterThan(0.5);
    expect(c.quantification.rate).toBe(0);
  });
  it("detects inconsistent date formats", () => {
    const mixed = runChecks("A\nEXPERIENCE\nJob, Org, Jan 2024 – March 2025\n• Led things\nJob2, Org, 05/2023 – 08/2023", inputs);
    expect(mixed.dates.consistent).toBe(false);
    const ok = runChecks("A\nEXPERIENCE\nJob, Org, Jan 2024 – Mar 2025\n• Led things\nJob2, Org, Sept 2023 – Dec 2023", inputs);
    expect(ok.dates.consistent).toBe(true);
  });
  it("flags present tense in a finished role", () => {
    const t = runChecks("A\nEXPERIENCE\nCashier, Store, Jan 2024 – Mar 2025\n• Manage the register\n• Trained 3 new hires", inputs);
    expect(t.tense.issueLineIds).toEqual(["L4"]);
  });
  it("checks a single bullet", () => {
    expect(checkBullet("Trained 4 new cashiers on opening procedures", ACTION_VERB_SET, [])).toMatchObject({ startsWithActionVerb: true, hasNumber: true, lengthOk: true });
    expect(checkBullet("Responsible for the register", ACTION_VERB_SET, inputs.weakPhrases)).toMatchObject({ startsWithActionVerb: false, hasNumber: false });
  });
});

describe("keyword matcher", () => {
  const lines = toLines("Skills\n• Managed patients' electronic health records in Epic\n• Taught CPR classes\n• Used Microsoft Excel pivot tables");
  it("stems plurals and verb forms", () => {
    expect(stem("records")).toBe(stem("record"));
    expect(stem("managing")).toBe(stem("managed"));
    expect(stem("analyses")).not.toBe("");
  });
  it("matches case-insensitively, by synonym, and multi-word phrases as phrases", () => {
    const r = matchKeywords(lines, [
      { term: "EHR", synonyms: ["electronic health record"] },
      { term: "cpr" },
      { term: "pivot table" },
      { term: "health insurance" },
      { term: "excel" },
    ]);
    const byTerm = Object.fromEntries(r.matched.map((m) => [m.term, m]));
    expect(byTerm.EHR.variant).toBe("electronic health records");
    expect(byTerm.EHR.lineIds).toEqual(["L2"]);
    expect(byTerm.cpr.lineIds).toEqual(["L3"]);
    expect(byTerm["pivot table"].variant).toBe("pivot tables");
    expect(r.missing.map((m) => m.term)).toEqual(["health insurance"]);
  });
  it("does not match a phrase whose words are split up", () => {
    const r = matchKeywords(toLines("A\n• Health checks and insurance forms"), [{ term: "health insurance" }]);
    expect(r.matched).toHaveLength(0);
  });
});
