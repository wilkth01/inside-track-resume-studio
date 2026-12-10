import "server-only";
import { db } from "@/lib/db";
import { toLines, type ResumeLine } from "@/lib/resume/lines";
import { runChecks, type DeterministicChecks } from "@/lib/checks/deterministic";
import { matchKeywords, stem, tokenize } from "@/lib/checks/keywords";
import { loadLists, toMatch } from "@/lib/keywords";
import { heuristicParse } from "@/lib/parse/heuristic";
import { analyzePosting, lineFeedback, scoreResume } from "@/lib/llm/tasks";
import type { PostingAnalysis } from "@/lib/llm/prompts/analyzePosting";
import type { LineFeedbackItem } from "@/lib/llm/prompts/lineFeedback";
import { COMPETENCIES, COMPETENCY_LABELS } from "@/lib/resume/types";
import { logEvent } from "@/lib/usage";
import { getPublishedRubric } from "@/lib/rubric";
import { categoryFor, type Category } from "@/lib/review/categories";
import { computeDocLayout } from "@/lib/review/docLayoutPdf";
import type { DocLayout } from "@/lib/review/docLayout";

export type ReviewType = "RUBRIC" | "RUBRIC_KEYWORDS" | "POSTING";
export type KeywordGroup = {
  name: string;
  kind: "competency" | "industry" | "required" | "preferred" | "posting-keywords";
  matched: Array<{ term: string; variant: string; lineIds: string[] }>;
  missing: string[];
};
export type KeywordReport = {
  groups: KeywordGroup[];
  coverage?: { required: number; preferred: number };
  industryCoverage?: number;
  weakPhrases: DeterministicChecks["weakPhrases"];
  postingTitle?: string;
};
export type CriterionScore = { key: string; name: string; weight: number; category?: Category; level: number; rationale: string; evidenceLineIds: string[]; levels: Array<{ level: number; label: string; descriptor: string }> };
export type StoredFeedback = LineFeedbackItem & { id: string };

const STOP = new Set(["and", "the", "with", "for", "from", "experience", "ability", "skills", "strong", "an", "a", "of", "in", "to", "or", "such", "as", "by", "date", "program", "accredited", "related", "field", "degree", "bachelor", "bachelor's", "equivalent", "including", "knowledge", "familiarity", "basics", "pursuing", "standing", "above", "prior", "plan", "interest", "valid", "proficiency", "strong"]);

/** Requirement coverage: a requirement counts as shown if its key terms appear in the resume. */
function requirementCovered(req: string, lines: ResumeLine[], vocab: string[]): { ok: boolean; hit?: { term: string; variant: string; lineIds: string[] } } {
  const low = req.toLowerCase();
  const terms = vocab.filter((t) => t.length > 1 && new RegExp(`(^|[^a-z0-9])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(low));
  if (terms.length) {
    const r = matchKeywords(lines, terms.map((t) => ({ term: t })));
    if (r.matched.length) return { ok: true, hit: { term: req, variant: r.matched[0].variant, lineIds: r.matched.flatMap((m) => m.lineIds) } };
  }
  const words = tokenize(req).filter((w) => w.length > 2 && !STOP.has(w));
  if (!words.length) return { ok: false };
  const resumeStems = new Set(lines.flatMap((l) => tokenize(l.text).map(stem)));
  const found = words.filter((w) => resumeStems.has(stem(w)));
  if (found.length / words.length >= 0.5) {
    const ids = lines.filter((l) => found.some((f) => tokenize(l.text).map(stem).includes(stem(f)))).map((l) => l.id).slice(0, 3);
    return { ok: true, hit: { term: req, variant: found.join(" "), lineIds: ids } };
  }
  return { ok: false };
}

export function summarizeChecks(c: DeterministicChecks): string {
  return [
    `Words: ${c.wordCount}; estimated pages: ${c.pageEstimate}.`,
    `Contact: email ${c.contact.email ? "present" : "missing"}, phone ${c.contact.phone ? "present" : "missing"}, LinkedIn ${c.contact.hasLinkedIn ? "present" : "missing"}, location ${c.contact.hasLocation ? "present" : "missing"}.`,
    `Sections: ${c.sections.join(", ") || "none detected"}${c.missingSections.length ? `; missing: ${c.missingSections.join(", ")}` : ""}.`,
    `Dates: ${c.dates.consistent ? "consistent" : `mixed styles (${c.dates.styles.join(", ")})`}.`,
    `Bullets: ${c.bullets.count} across ${c.bullets.entries} entries; ${Math.round(c.bullets.actionVerbRate * 100)}% start with an action verb (non-action lines: ${c.bullets.nonActionLineIds.join(", ") || "none"}).`,
    `First-person pronouns on: ${c.bullets.firstPersonLineIds.join(", ") || "none"}. Long bullets: ${c.bullets.longLineIds.join(", ") || "none"}.`,
    `Quantified bullets: ${Math.round(c.quantification.rate * 100)}% (${c.quantification.quantifiedLineIds.join(", ") || "none"}).`,
    `Weak phrases: ${c.weakPhrases.map((w) => `"${w.phrase}" on ${w.lineId}`).join("; ") || "none"}.`,
    `Tense issues: ${c.tense.issueLineIds.join(", ") || "none"}.`,
  ].join("\n");
}

export function numbered(lines: ResumeLine[]) {
  return lines.map((l) => `${l.id}: ${l.kind === "bullet" ? "• " : ""}${l.text}`).join("\n");
}

export function postingSummary(a: PostingAnalysis) {
  return `${a.title} at ${a.org} (${a.level})\nRequired: ${a.requiredSkills.join("; ")}\nPreferred: ${a.preferredSkills.join("; ")}\nKeywords: ${a.keywords.join(", ")}`;
}

export function overallFromLevels(scores: Array<{ level: number; weight: number }>): number {
  const total = scores.reduce((s, c) => s + c.weight, 0) || 1;
  return Math.round((scores.reduce((s, c) => s + c.weight * (c.level / 4), 0) / total) * 100);
}

export async function runReview(opts: {
  userId: string;
  text: string;
  reviewType: ReviewType;
  docType?: "RESUME" | "CV";
  industryListId?: string | null;
  postingId?: string | null;
  postingText?: string | null;
  resumeId?: string | null;
  documentId?: string | null;
  previousReviewId?: string | null;
  createdAt?: Date;
  skipEvents?: boolean;
}) {
  const text = opts.text.trim();
  const lines = toLines(text);
  if (lines.length < 3) throw new Error("This resume text is too short to review. Paste the full resume.");
  if (!opts.skipEvents) await logEvent(opts.userId, "review_started", { reviewType: opts.reviewType });

  const lists = await loadLists();
  const actionVerbs = lists.filter((l) => l.category === "ACTION_VERB").flatMap((l) => l.keywords.map((k) => k.term));
  const weakPhrases = lists.filter((l) => l.category === "WEAK_PHRASE").flatMap((l) => l.keywords.map((k) => ({ term: k.term, replacement: k.replacement ?? undefined })));
  const checks = runChecks(text, { actionVerbs, weakPhrases }, lines);

  // Keywords
  const groups: KeywordGroup[] = [];
  const compList = lists.find((l) => l.category === "COMPETENCY");
  let competencyCount = 0;
  if (compList) {
    const r = matchKeywords(lines, toMatch(compList));
    competencyCount = r.matched.length;
    groups.push({
      name: "NACE Competencies",
      kind: "competency",
      matched: r.matched.map((m) => ({ term: COMPETENCY_LABELS[m.term as (typeof COMPETENCIES)[number]] ?? m.term, variant: m.variant, lineIds: m.lineIds })),
      missing: r.missing.map((m) => COMPETENCY_LABELS[m.term as (typeof COMPETENCIES)[number]] ?? m.term),
    });
  }
  let industryCoverage: number | undefined;
  if (opts.reviewType === "RUBRIC_KEYWORDS" && opts.industryListId) {
    const list = lists.find((l) => l.id === opts.industryListId);
    if (list) {
      const r = matchKeywords(lines, toMatch(list));
      industryCoverage = list.keywords.length ? r.matched.length / list.keywords.length : 0;
      groups.push({ name: list.name, kind: "industry", matched: r.matched, missing: r.missing.map((m) => m.term) });
    }
  }
  let posting: PostingAnalysis | null = null;
  let postingId = opts.postingId ?? null;
  let coverage: KeywordReport["coverage"];
  if (opts.reviewType === "POSTING") {
    if (postingId) {
      const p = await db.jobPosting.findUnique({ where: { id: postingId } });
      if (!p) throw new Error("That job posting no longer exists.");
      posting = (p.analysis as PostingAnalysis | null) ?? (await analyzePosting(p.text));
      if (!p.analysis) await db.jobPosting.update({ where: { id: p.id }, data: { analysis: posting } });
    } else if (opts.postingText?.trim()) {
      posting = await analyzePosting(opts.postingText);
      const created = await db.jobPosting.create({ data: { title: posting.title, org: posting.org, text: opts.postingText, analysis: posting, savedByAdmin: false } });
      postingId = created.id;
    } else throw new Error("Paste a job posting or choose a sample.");
    const vocab = Array.from(new Set([...posting.keywords, ...lists.filter((l) => l.category === "INDUSTRY").flatMap((l) => l.keywords.map((k) => k.term))]));
    const req = posting.requiredSkills.map((r) => ({ r, res: requirementCovered(r, lines, vocab) }));
    const pref = posting.preferredSkills.map((r) => ({ r, res: requirementCovered(r, lines, vocab) }));
    groups.push({ name: "Required Qualifications", kind: "required", matched: req.filter((x) => x.res.ok).map((x) => x.res.hit!), missing: req.filter((x) => !x.res.ok).map((x) => x.r) });
    groups.push({ name: "Preferred Qualifications", kind: "preferred", matched: pref.filter((x) => x.res.ok).map((x) => x.res.hit!), missing: pref.filter((x) => !x.res.ok).map((x) => x.r) });
    const kw = matchKeywords(lines, posting.keywords.map((t) => ({ term: t })));
    groups.push({ name: "Posting Keywords", kind: "posting-keywords", matched: kw.matched, missing: kw.missing.map((m) => m.term) });
    coverage = { required: req.length ? req.filter((x) => x.res.ok).length / req.length : 0, preferred: pref.length ? pref.filter((x) => x.res.ok).length / pref.length : 0 };
  }
  const keywordReport: KeywordReport = { groups, coverage, industryCoverage, weakPhrases: checks.weakPhrases, postingTitle: posting ? `${posting.title}, ${posting.org}` : undefined };

  // Rubric + LLM tasks in parallel
  const rubric = await getPublishedRubric(opts.docType === "CV" ? "CV" : "RESUME");
  const criteria = rubric.criteria.map((c) => ({ key: c.key, name: c.name, weight: c.weight, category: categoryFor(c.key, c.category), description: c.description, levels: c.levels as Array<{ level: number; label: string; descriptor: string }> }));
  const contact = heuristicParse(text).contact;
  const numberedText = numbered(lines);
  const checksSummary = summarizeChecks(checks);
  const pSummary = posting ? postingSummary(posting) : undefined;
  const [scored, fb] = await Promise.all([
    scoreResume({ numberedText, criteria, checksSummary, postingSummary: pSummary, contact, mock: { lines, checks, criteria, postingCoverage: coverage, industryCoverage, competencyCount } }),
    lineFeedback({ numberedText, checksSummary, postingSummary: pSummary, contact, mock: { lines, checks, posting } }),
  ]);
  const validIds = new Set(lines.map((l) => l.id));
  const criterionScores: CriterionScore[] = criteria.map((c) => {
    const s = scored.criteria.find((x) => x.key === c.key);
    return { key: c.key, name: c.name, weight: c.weight, category: c.category, levels: c.levels, level: s?.level ?? 2, rationale: s?.rationale ?? "Not scored.", evidenceLineIds: (s?.evidenceLineIds ?? []).filter((id) => validIds.has(id)) };
  });
  const overallScore = overallFromLevels(criterionScores);
  let docLayout: DocLayout | null = null;
  if (opts.documentId) {
    const doc = await db.sourceDocument.findUnique({ where: { id: opts.documentId }, select: { pdf: true } });
    if (doc?.pdf) docLayout = await computeDocLayout(doc.pdf, lines);
  }
  const items: StoredFeedback[] = fb.items.filter((i) => validIds.has(i.lineId)).map((i, n) => ({ ...i, id: `f${n + 1}` }));

  const review = await db.review.create({
    data: {
      userId: opts.userId,
      resumeId: opts.resumeId ?? null,
      sourceText: text,
      workingText: text,
      reviewType: opts.reviewType,
      industryListId: opts.industryListId ?? null,
      rubricVersionId: rubric.id,
      postingId,
      previousReviewId: opts.previousReviewId ?? null,
      documentId: opts.documentId ?? null,
      ...(docLayout ? { docLayout } : {}),
      overallScore,
      overallComment: scored.overallComment,
      criterionScores,
      keywordReport,
      lineFeedback: items,
      deterministicChecks: checks,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
    },
  });
  if (!opts.skipEvents) await logEvent(opts.userId, "review_completed", { reviewId: review.id, reviewType: opts.reviewType, overallScore, rubricVersion: rubric.version });
  return review;
}

/** Scores text against a given set of criteria (used by rubric calibration). Returns AI levels by criterion key. */
export async function scoreAgainst(text: string, criteria: Array<{ key: string; name: string; weight: number; description: string; levels: Array<{ level: number; label: string; descriptor: string }> }>) {
  const lines = toLines(text.trim());
  const lists = await loadLists();
  const actionVerbs = lists.filter((l) => l.category === "ACTION_VERB").flatMap((l) => l.keywords.map((k) => k.term));
  const weakPhrases = lists.filter((l) => l.category === "WEAK_PHRASE").flatMap((l) => l.keywords.map((k) => ({ term: k.term, replacement: k.replacement ?? undefined })));
  const checks = runChecks(text, { actionVerbs, weakPhrases }, lines);
  const compList = lists.find((l) => l.category === "COMPETENCY");
  const competencyCount = compList ? matchKeywords(lines, toMatch(compList)).matched.length : 0;
  const scored = await scoreResume({ numberedText: numbered(lines), criteria, checksSummary: summarizeChecks(checks), contact: heuristicParse(text).contact, mock: { lines, checks, criteria, competencyCount } });
  return Object.fromEntries(criteria.map((c) => [c.key, scored.criteria.find((x) => x.key === c.key)?.level ?? 2])) as Record<string, number>;
}
