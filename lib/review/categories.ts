/** Score categories. Each rubric criterion belongs to one; a category's score is the weighted average of its criteria. */
export const CATEGORIES = ["GENERAL", "FORMATTING", "CONTENT"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_INFO: Record<Category, { label: string; blurb: string }> = {
  GENERAL: { label: "General", blurb: "Contact details, organization, targeting and writing mechanics." },
  FORMATTING: { label: "Formatting", blurb: "Layout, readability and length." },
  CONTENT: { label: "Content", blurb: "What your experience shows: accomplishments, results and skills." },
};

/** Defaults by criterion key, for rubric criteria and stored review scores that predate categories. */
const DEFAULT_BY_KEY: Record<string, Category> = {
  format: "FORMATTING",
  concision: "FORMATTING",
  citations: "FORMATTING",
  bullets: "CONTENT",
  impact: "CONTENT",
  skills: "CONTENT",
  research: "CONTENT",
};

export function isCategory(x: unknown): x is Category {
  return typeof x === "string" && (CATEGORIES as readonly string[]).includes(x);
}

export function categoryFor(key: string, stored?: string | null): Category {
  return isCategory(stored) ? stored : (DEFAULT_BY_KEY[key] ?? "GENERAL");
}

export type CategoryScore = { category: Category; label: string; score: number | null; share: number; criteria: string[] };

/** Category scores out of 100, plus each category's share of the overall score. A category with no criteria scores null. */
export function categoryScores(criteria: Array<{ key: string; name: string; weight: number; level: number; category?: string | null }>): CategoryScore[] {
  const total = criteria.reduce((s, c) => s + c.weight, 0) || 1;
  return CATEGORIES.map((cat) => {
    const inCat = criteria.filter((c) => categoryFor(c.key, c.category) === cat);
    const w = inCat.reduce((s, c) => s + c.weight, 0);
    const score = inCat.length ? Math.round((inCat.reduce((s, c) => s + (w ? c.weight : 1) * (c.level / 4), 0) / (w || inCat.length)) * 100) : null;
    return { category: cat, label: CATEGORY_INFO[cat].label, score, share: Math.round((w / total) * 100), criteria: inCat.map((c) => c.name) };
  });
}
