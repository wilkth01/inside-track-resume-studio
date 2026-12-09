import { db } from "@/lib/db";
import { loadLists } from "@/lib/keywords";
import { suggestKeywords } from "@/lib/llm/tasks";
import type { PostingAnalysis } from "@/lib/llm/prompts/analyzePosting";

const KEY = "suggestionsRefreshedAt";
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const GENERIC = /\b(degree|experience|skills?|standing|coursework|exposure|basics|ability|license|eligibility|portfolio|attention|systems?)\b/i;

/** Short, specific terms from a posting: its keywords plus short required/preferred skills split on "and"/"or". */
export function postingTerms(a: PostingAnalysis): string[] {
  const fromSkills = [...a.requiredSkills, ...a.preferredSkills]
    .flatMap((s) => s.split(/\s+(?:and|or)\s+|,\s*|;\s*/i))
    .map((s) => s.replace(/\s+certification$/i, "").trim())
    .filter((s) => s.length > 1 && s.length <= 30 && s.split(/\s+/).length <= 3 && !GENERIC.test(s) && /[A-Z]/.test(s));
  return [...new Set([...a.keywords, ...fromSkills].map((t) => t.trim()).filter(Boolean))];
}

/**
 * Finds terms from postings analyzed since the last run that appear in no keyword list,
 * asks suggestKeywords to keep the useful ones, and adds them to the queue (counts accumulate).
 */
export async function refreshSuggestions(now = new Date()) {
  const last = await db.appState.findUnique({ where: { key: KEY } });
  const since = last ? new Date(last.value) : new Date(0);
  const postings = await db.jobPosting.findMany({ where: { createdAt: { gt: since } }, select: { id: true, title: true, org: true, analysis: true } });
  const lists = await loadLists();
  const known = new Set(lists.flatMap((l) => l.keywords.flatMap((k) => [k.term, ...k.synonyms].map(norm))));
  const existing = await db.keywordSuggestion.findMany();
  const closed = new Set(existing.filter((s) => s.status !== "PENDING").map((s) => norm(s.term)));

  const industryLists = lists.filter((l) => l.category === "INDUSTRY");
  // The industry list sharing the most terms with a posting is its best guess for where new terms belong.
  const industryOf = (terms: string[]) => {
    const t = new Set(terms.map(norm));
    let best: { name: string; hits: number } | null = null;
    for (const l of industryLists) {
      const hits = l.keywords.filter((k) => [k.term, ...k.synonyms].some((x) => t.has(norm(x)))).length;
      if (hits && (!best || hits > best.hits)) best = { name: l.name, hits };
    }
    return best?.name;
  };
  const found = new Map<string, { term: string; count: number; postings: string[]; ids: string[]; industry?: string }>();
  for (const p of postings) {
    const a = p.analysis as PostingAnalysis | null;
    if (!a) continue;
    const industry = industryOf([...a.keywords, ...a.requiredSkills, ...a.preferredSkills]);
    for (const t of postingTerms(a)) {
      const k = norm(t);
      if (known.has(k) || closed.has(k)) continue;
      const e = found.get(k) ?? { term: t, count: 0, postings: [], ids: [], industry };
      e.count++; e.postings.push(`${p.title}, ${p.org}`); e.ids.push(p.id);
      found.set(k, e);
    }
  }
  let added = 0;
  if (found.size) {
    const candidates = [...found.values()].sort((a, b) => b.count - a.count).slice(0, 40);
    const industries = industryLists.map((l) => l.name);
    const res = await suggestKeywords(candidates.map((c) => ({ term: c.term, count: c.count, postings: c.postings, industry: c.industry })), industries);
    for (const s of res.terms) {
      const c = found.get(norm(s.term));
      if (!c) continue;
      const target = lists.find((l) => l.category === s.listCategory && (s.listCategory !== "INDUSTRY" || !s.industry || l.name === s.industry))?.id ?? null;
      const prev = existing.find((x) => norm(x.term) === norm(s.term));
      if (prev) {
        await db.keywordSuggestion.update({ where: { id: prev.id }, data: { count: prev.count + c.count, sourcePostingIds: [...new Set([...(prev.sourcePostingIds as string[]), ...c.ids])] } });
      } else {
        await db.keywordSuggestion.create({ data: { term: c.term, count: c.count, sourcePostingIds: c.ids, reason: s.reason, listCategory: s.listCategory, targetListId: target } });
        added++;
      }
    }
  }
  await db.appState.upsert({ where: { key: KEY }, create: { key: KEY, value: now.toISOString() }, update: { value: now.toISOString() } });
  return { postings: postings.length, added };
}
