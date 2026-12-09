import { db } from "./db";
import type { MatchKeyword } from "./checks/keywords";
import type { CheckInputs } from "./checks/deterministic";

export type ListWithKeywords = Awaited<ReturnType<typeof loadLists>>[number];

export async function loadLists() {
  const lists = await db.keywordList.findMany({ include: { keywords: true }, orderBy: [{ category: "asc" }, { name: "asc" }] });
  return lists.map((l) => ({ ...l, keywords: l.keywords.map((k) => ({ ...k, synonyms: (k.synonyms as string[]) ?? [] })) }));
}

export async function loadCheckInputs(): Promise<CheckInputs> {
  const lists = await loadLists();
  return {
    actionVerbs: lists.filter((l) => l.category === "ACTION_VERB").flatMap((l) => l.keywords.map((k) => k.term)),
    weakPhrases: lists.filter((l) => l.category === "WEAK_PHRASE").flatMap((l) => l.keywords.map((k) => ({ term: k.term, replacement: k.replacement ?? undefined }))),
  };
}

export function toMatch(list: ListWithKeywords): MatchKeyword[] {
  return list.keywords.map((k) => ({ id: k.id, term: k.term, synonyms: k.synonyms, weight: k.weight, group: list.name }));
}
