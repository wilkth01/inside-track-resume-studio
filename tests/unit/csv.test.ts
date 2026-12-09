import { describe, it, expect } from "vitest";
import { parseCsv, toCsv } from "@/lib/admin/csv";

describe("csv", () => {
  it("round-trips quotes, commas and newlines", () => {
    const rows = [{ term: 'say "hi", ok', synonyms: "a\nb" }];
    const csv = toCsv(rows);
    expect(parseCsv(csv)).toEqual([["term", "synonyms"], ['say "hi", ok', "a\nb"]]);
  });
  it("neutralises spreadsheet formulas", () => {
    expect(toCsv([{ a: "=SUM(A1)" }])).toContain("'=SUM(A1)");
  });
});
