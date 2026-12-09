import { describe, it, expect } from "vitest";
import { heuristicParse } from "@/lib/parse/heuristic";
import { SEED_STUDENTS } from "@/lib/seed-data/students";
import { fixWeakOpening, addCountPlaceholder, removeFirstPerson, gerundToBase, toPast, cutFiller } from "@/lib/resume/rewrite";
import { applyPatches } from "@/lib/resume/patch";
import { emptyResume } from "@/lib/resume/types";

describe("heuristic resume parser", () => {
  it("parses every seeded resume into contact, education and experience", () => {
    for (const s of SEED_STUDENTS) {
      const d = heuristicParse(s.resumeText);
      expect(d.contact.name).toBe(s.name);
      expect(d.contact.email).toBe(s.email);
      expect(d.education.length).toBeGreaterThan(0);
      expect(d.experience.length).toBeGreaterThan(0);
    }
  });
  it("splits degree, major, minor and grad date", () => {
    const d = heuristicParse(SEED_STUDENTS.find((s) => s.key === "dana")!.resumeText);
    expect(d.education[0]).toMatchObject({ degree: "Bachelor of Arts", major: "Psychology", minor: "Statistics", gpa: "3.8", gradDate: "Expected May 2027" });
    expect(d.publications).toHaveLength(1);
    expect(d.presentations).toHaveLength(2);
  });
  it("reads titles, orgs, dates and kinds", () => {
    const d = heuristicParse(SEED_STUDENTS.find((s) => s.key === "marcus")!.resumeText);
    expect(d.experience[0]).toMatchObject({ kind: "coop", title: "Civil Engineering Co-op", org: "Keystone Demo Engineering Group", start: "Jan 2026", end: "Aug 2026" });
    expect(d.experience[0].bullets).toHaveLength(4);
  });
});

describe("honest rewrites", () => {
  it("turns duty phrases into actions without adding facts", () => {
    expect(fixWeakOpening("Responsible for serving food to students")).toBe("Served food to students");
    expect(fixWeakOpening("Responsible for serving food to students", true)).toBe("Serve food to students");
    expect(fixWeakOpening("Duties included making orders and handling cash")).toBe("Made orders and handled cash");
    expect(fixWeakOpening("Helped with cleaning the kitchen and dining room")).toBe("Helped clean the kitchen and dining room");
    expect(fixWeakOpening("Responsible for the club budget")).toBe("Managed the club budget");
    expect(fixWeakOpening("Organized a food drive")).toBeNull();
  });
  it("inserts [#] placeholders instead of numbers", () => {
    expect(addCountPlaceholder("Served food to students")).toBe("Served food to [#] students");
    expect(addCountPlaceholder("Trained 4 new hires")).toBeNull();
    expect(addCountPlaceholder("Worked busy lunch shifts")).toBeNull();
  });
  it("removes first-person wording but refuses to rewrite self-descriptions", () => {
    expect(removeFirstPerson("I answered phones for the front desk")).toBe("Answered phones for the front desk");
    expect(removeFirstPerson("I was a team player")).toBeNull();
  });
  it("conjugates verbs", () => {
    expect(gerundToBase("handling")).toBe("handle");
    expect(gerundToBase("planning")).toBe("plan");
    expect(toPast("plan")).toBe("planned");
    expect(toPast("lead")).toBe("led");
    expect(cutFiller("Worked with a wide variety of different teams in order to help")).toBe("Worked with teams to help");
  });
});

describe("resume patches", () => {
  it("applies coach updates immutably and maps temp ids", () => {
    const base = emptyResume();
    const { data, idMap } = applyPatches(base, [
      { op: "setContact", field: "name", value: "Test Student" },
      { op: "addExperience", experience: { tempId: "t1", kind: "job", title: "Cashier", org: "Store" } },
      { op: "updateExperience", experienceId: "t1", field: "end", value: "Present" },
      { op: "addSkills", category: "technical", values: ["Excel", "Excel", " "] },
    ]);
    expect(base.contact.name).toBe("");
    expect(data.contact.name).toBe("Test Student");
    expect(data.experience[0].id).toBe(idMap.t1);
    expect(data.experience[0].end).toBe("Present");
    expect(data.skills.technical).toEqual(["Excel"]);
  });
});
