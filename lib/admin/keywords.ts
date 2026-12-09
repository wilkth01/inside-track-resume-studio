import { z } from "zod";
import { db } from "@/lib/db";
import { parseCsv, toCsv } from "./csv";

export const CATEGORY_LABELS: Record<string, string> = {
  COMPETENCY: "Competencies",
  ACTION_VERB: "Action Verbs",
  WEAK_PHRASE: "Weak Phrases",
  INDUSTRY: "Industry Lists",
};
export const CATEGORY_ORDER = ["INDUSTRY", "COMPETENCY", "ACTION_VERB", "WEAK_PHRASE"];

export const TermSchema = z.object({
  term: z.string().trim().min(1).max(80),
  synonyms: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  weight: z.number().int().min(1).max(3).default(1),
  replacement: z.string().trim().max(120).nullable().optional(),
});
export type TermInput = z.infer<typeof TermSchema>;

const norm = (s: string) => s.toLowerCase().trim();

/** Throws a readable error if the term (or a synonym) already exists in the list. */
async function assertUnique(listId: string, input: TermInput, exceptId?: string) {
  const existing = await db.keyword.findMany({ where: { listId } });
  const taken = new Set(existing.filter((k) => k.id !== exceptId).flatMap((k) => [k.term, ...((k.synonyms as string[]) ?? [])].map(norm)));
  const clash = [input.term, ...input.synonyms].find((t) => taken.has(norm(t)));
  if (clash) throw new Error(`"${clash}" is already in this list.`);
}

const touch = (listId: string) => db.keywordList.update({ where: { id: listId }, data: { updatedAt: new Date() } });

export async function addTerm(listId: string, input: TermInput) {
  await assertUnique(listId, input);
  const k = await db.keyword.create({ data: { listId, term: input.term, synonyms: input.synonyms, weight: input.weight, replacement: input.replacement || null } });
  await touch(listId);
  return k;
}

export async function updateTerm(id: string, input: TermInput) {
  const k = await db.keyword.findUniqueOrThrow({ where: { id } });
  await assertUnique(k.listId, input, id);
  await db.keyword.update({ where: { id }, data: { term: input.term, synonyms: input.synonyms, weight: input.weight, replacement: input.replacement || null } });
  await touch(k.listId);
}

export async function deleteTerm(id: string) {
  const k = await db.keyword.delete({ where: { id } });
  await touch(k.listId);
}

export const CSV_COLUMNS = ["term", "synonyms", "weight", "replacement"];

export async function listCsv(listId: string) {
  const list = await db.keywordList.findUniqueOrThrow({ where: { id: listId }, include: { keywords: { orderBy: { term: "asc" } } } });
  const rows = list.keywords.map((k) => ({ term: k.term, synonyms: ((k.synonyms as string[]) ?? []).join("; "), weight: k.weight, replacement: k.replacement ?? "" }));
  return { name: list.name, csv: toCsv(rows, CSV_COLUMNS) };
}

/**
 * Imports term,synonyms,weight,replacement rows (header required; synonyms separated by ";").
 * merge: updates matching terms and adds new ones. replace: the CSV becomes the whole list.
 */
export async function importCsv(listId: string, text: string, mode: "merge" | "replace") {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  if (!rows.length) throw new Error("The file is empty.");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  if (col("term") < 0) throw new Error('The first row must be a header that includes a "term" column.');
  const parsed: TermInput[] = [];
  const problems: string[] = [];
  rows.slice(1).forEach((r, i) => {
    const get = (n: string) => (col(n) >= 0 ? (r[col(n)] ?? "").trim() : "");
    // Undo the formula guard that toCsv adds on export.
    const unguard = (s: string) => (/^'[=+\-@]/.test(s) ? s.slice(1) : s);
    const res = TermSchema.safeParse({
      term: unguard(get("term")),
      synonyms: get("synonyms").split(";").map((s) => unguard(s.trim())).filter(Boolean),
      weight: get("weight") ? Number(get("weight")) : 1,
      replacement: unguard(get("replacement")) || null,
    });
    if (res.success) parsed.push(res.data);
    else problems.push(`Row ${i + 2}: ${res.error.issues[0]?.path.join(".") || "row"} is not valid.`);
  });
  if (problems.length) throw new Error(problems.slice(0, 5).join(" "));
  const seen = new Set<string>();
  for (const p of parsed) {
    if (seen.has(norm(p.term))) throw new Error(`"${p.term}" appears twice in the file.`);
    seen.add(norm(p.term));
  }
  let added = 0;
  let updated = 0;
  await db.$transaction(async (tx) => {
    if (mode === "replace") await tx.keyword.deleteMany({ where: { listId } });
    const existing = mode === "replace" ? [] : await tx.keyword.findMany({ where: { listId } });
    for (const p of parsed) {
      const hit = existing.find((k) => norm(k.term) === norm(p.term));
      const data = { term: p.term, synonyms: p.synonyms, weight: p.weight, replacement: p.replacement || null };
      if (hit) { await tx.keyword.update({ where: { id: hit.id }, data }); updated++; }
      else { await tx.keyword.create({ data: { ...data, listId } }); added++; }
    }
    await tx.keywordList.update({ where: { id: listId }, data: { updatedAt: new Date() } });
  });
  return { added, updated };
}

export async function approveSuggestion(id: string, listId: string) {
  const s = await db.keywordSuggestion.findUniqueOrThrow({ where: { id } });
  if (s.status !== "PENDING") throw new Error("That suggestion was already handled.");
  await addTerm(listId, { term: s.term, synonyms: [], weight: 1, replacement: null });
  await db.keywordSuggestion.update({ where: { id }, data: { status: "APPROVED", targetListId: listId } });
}

export async function dismissSuggestion(id: string) {
  await db.keywordSuggestion.update({ where: { id }, data: { status: "DISMISSED" } });
}
