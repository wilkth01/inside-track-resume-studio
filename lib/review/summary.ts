import type { CriterionScore, KeywordReport, StoredFeedback } from "./pipeline";
import type { ChatContext } from "@/lib/llm/mock/chat";
import { lineMap } from "./working";

type R = { actions?: Array<{ lineId: string; action: string }>; overallScore: number; overallComment: string; criterionScores: unknown; keywordReport: unknown; lineFeedback: unknown; sourceText: string; workingText: string | null };

export function chatInputs(review: R, question: string) {
  const criteria = review.criterionScores as CriterionScore[];
  const kw = review.keywordReport as KeywordReport;
  const last: Record<string, string> = {};
  for (const a of review.actions ?? []) last[a.lineId] = a.action;
  const fb = (review.lineFeedback as StoredFeedback[]).filter((f) => !last[f.lineId] || last[f.lineId] === "RESTORED");
  const lines = lineMap(review.workingText ?? review.sourceText);
  const matched = kw.groups.flatMap((g) => g.matched.map((m) => m.term));
  const missing = kw.groups.filter((g) => g.kind !== "competency").flatMap((g) => g.missing);
  const missingAll = missing.length ? missing : kw.groups.flatMap((g) => g.missing);
  const reviewSummary = [
    `Overall score: ${review.overallScore}/100. ${review.overallComment}`,
    "Criteria:",
    ...criteria.map((c) => `- ${c.name} (weight ${c.weight}): level ${c.level}/4. ${c.rationale}`),
    kw.groups.length ? "Keywords:" : "",
    ...kw.groups.map((g) => `- ${g.name}: matched ${g.matched.map((m) => m.term).join(", ") || "none"}; missing ${g.missing.join(", ") || "none"}`),
    kw.coverage ? `Posting coverage: required ${Math.round(kw.coverage.required * 100)}%, preferred ${Math.round(kw.coverage.preferred * 100)}%` : "",
    "Line feedback:",
    ...fb.map((f) => `- ${f.lineId} [${f.severity}/${f.category}] ${f.comment}${f.rewrite ? ` Suggested: ${f.rewrite}` : ""}`),
  ].filter(Boolean).join("\n");
  const mock: ChatContext = {
    question,
    overallScore: review.overallScore,
    criteria: criteria.map((c) => ({ key: c.key, name: c.name, level: c.level, weight: c.weight, rationale: c.rationale })),
    matchedKeywords: matched,
    missingKeywords: missingAll,
    feedback: fb.map((f) => ({ lineId: f.lineId, severity: f.severity, category: f.category, comment: f.comment, rewrite: f.rewrite, lineText: lines[f.lineId] })),
    postingTitle: kw.postingTitle,
  };
  return { reviewSummary, mock };
}
