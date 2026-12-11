import { describe, expect, it } from "vitest";
import { categoryFor, categoryScores } from "@/lib/review/categories";
import { matchLayout, norm, type PageItems } from "@/lib/review/docLayout";
import { toLines } from "@/lib/resume/lines";

describe("score categories", () => {
  it("falls back to defaults by key for criteria without a stored category", () => {
    expect(categoryFor("format")).toBe("FORMATTING");
    expect(categoryFor("bullets")).toBe("CONTENT");
    expect(categoryFor("header")).toBe("GENERAL");
    expect(categoryFor("bullets", "GENERAL")).toBe("GENERAL");
    expect(categoryFor("bullets", "NONSENSE")).toBe("CONTENT");
  });

  it("scores each category as the weighted average of its criteria", () => {
    const cats = categoryScores([
      { key: "header", name: "Header", weight: 10, level: 4 },
      { key: "relevance", name: "Relevance", weight: 30, level: 2 },
      { key: "format", name: "Format", weight: 20, level: 3 },
      { key: "bullets", name: "Bullets", weight: 40, level: 1 },
    ]);
    const by = Object.fromEntries(cats.map((c) => [c.category, c]));
    expect(by.GENERAL.score).toBe(63); // (10*1 + 30*0.5) / 40 = 0.625
    expect(by.FORMATTING.score).toBe(75);
    expect(by.CONTENT.score).toBe(25);
    expect(cats.map((c) => c.share)).toEqual([40, 20, 40]);
  });

  it("returns null for a category with no criteria", () => {
    const cats = categoryScores([{ key: "header", name: "Header", weight: 100, level: 3 }]);
    expect(cats.find((c) => c.category === "CONTENT")?.score).toBeNull();
  });
});

describe("original document layout", () => {
  const item = (str: string, x: number, top: number, w = 100) => ({ str, x, top, w, size: 10 });

  it("normalizes accents, ligatures, bullets and spacing", () => {
    expect(norm("• Café ﬁnance, 2024")).toBe("cafefinance2024");
  });

  it("maps each line to the rows it covers, including a line that wraps", () => {
    const pages: PageItems[] = [{
      w: 612, h: 792, items: [
        item("Taylor Sample", 72, 72),
        item("EXPERIENCE", 72, 100),
        item("•", 80, 120, 4), item("Planned monthly programs for forty", 92, 120, 200),
        item("residents across three floors", 92, 132, 160),
        item("Skills", 72, 160),
      ],
    }];
    const lines = toLines("Taylor Sample\nEXPERIENCE\n• Planned monthly programs for forty residents across three floors\nSkills\nNot on the page at all");
    const layout = matchLayout(pages, lines);
    expect(layout.boxes.L1).toHaveLength(1);
    expect(layout.boxes.L3).toHaveLength(2);
    expect(layout.boxes.L3[0].y).toBeLessThan(layout.boxes.L3[1].y);
    expect(layout.unmatched).toEqual(["L5"]);
  });

  it("matches repeated text in reading order", () => {
    const pages: PageItems[] = [{ w: 612, h: 792, items: [item("Intern", 72, 100), item("Intern", 72, 200)] }];
    const layout = matchLayout(pages, toLines("Intern\nIntern"));
    expect(layout.boxes.L1[0].y).toBeLessThan(layout.boxes.L2[0].y);
  });
});
