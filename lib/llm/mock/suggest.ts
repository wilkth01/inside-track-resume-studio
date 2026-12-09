import type { SuggestKeywordsResult } from "../prompts/suggestKeywords";

export function mockSuggest(candidates: Array<{ term: string; count: number; postings: string[]; industry?: string }>): SuggestKeywordsResult {
  return {
    terms: candidates
      .filter((c) => c.term.length > 2 && !/^(the|and|with|for|experience|skills|ability|strong)$/i.test(c.term))
      .slice(0, 15)
      .map((c) => ({ term: c.term, listCategory: "INDUSTRY" as const, industry: c.industry, reason: `Appears in ${c.count} analyzed posting${c.count > 1 ? "s" : ""} (${c.postings.slice(0, 2).join("; ")}) but in no keyword list.` })),
  };
}
