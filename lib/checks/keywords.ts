/** Keyword matcher: case-insensitive, light stemming, synonyms, multi-word phrases as phrases. */
import type { ResumeLine } from "@/lib/resume/lines";

export type MatchKeyword = { id?: string; term: string; synonyms?: string[]; weight?: number; group?: string };
export type KeywordHit = { term: string; variant: string; lineIds: string[]; group?: string };
export type KeywordResult = { matched: KeywordHit[]; missing: Array<{ term: string; group?: string; weight?: number }> };

/** Light stemmer: enough to match plurals and common verb forms, not a full Porter stemmer. */
export function stem(word: string): string {
  let w = word.toLowerCase();
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("ing") && w.length > 5) {
    w = w.slice(0, -3);
    if (/([b-df-hj-np-tv-z])\1$/.test(w)) w = w.slice(0, -1);
    return w.endsWith("e") ? w.slice(0, -1) : w;
  }
  if (w.endsWith("ed") && w.length > 4) {
    w = w.slice(0, -2);
    if (/([b-df-hj-np-tv-z])\1$/.test(w)) w = w.slice(0, -1);
    return w.endsWith("e") ? w.slice(0, -1) : w;
  }
  if (w.endsWith("es") && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) w = w.slice(0, -1);
  if (w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9+#]+(?:[.'/-][a-z0-9+#]+)*/g) ?? []).map((t) => t.replace(/'s$/, ""));
}

function stemSeq(text: string): string[] {
  return tokenize(text).map(stem);
}

function findSeq(hay: string[], needle: string[]): number {
  if (!needle.length || needle.length > hay.length) return -1;
  outer: for (let i = 0; i <= hay.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

export function matchKeywords(lines: ResumeLine[], keywords: MatchKeyword[]): KeywordResult {
  const lineTokens = lines.map((l) => ({ id: l.id, raw: tokenize(l.text), stems: stemSeq(l.text) }));
  const matched: KeywordHit[] = [];
  const missing: KeywordResult["missing"] = [];
  for (const kw of keywords) {
    const variants = [kw.term, ...(kw.synonyms ?? [])];
    let hit: KeywordHit | null = null;
    for (const v of variants) {
      const needle = stemSeq(v);
      if (!needle.length) continue;
      const ids: string[] = [];
      let variantFound = v;
      for (const lt of lineTokens) {
        const at = findSeq(lt.stems, needle);
        if (at >= 0) {
          ids.push(lt.id);
          variantFound = lt.raw.slice(at, at + needle.length).join(" ");
        }
      }
      if (ids.length) {
        hit = { term: kw.term, variant: variantFound, lineIds: ids, group: kw.group };
        break;
      }
    }
    if (hit) matched.push(hit);
    else missing.push({ term: kw.term, group: kw.group, weight: kw.weight });
  }
  return { matched, missing };
}
