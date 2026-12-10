import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { scoreAgainst } from "@/lib/review/pipeline";
import { CATEGORIES, categoryFor } from "@/lib/review/categories";

export const LevelSchema = z.object({ level: z.number().int().min(1).max(4), label: z.string().trim().min(1).max(40), descriptor: z.string().trim().min(1).max(600) });
export const CriterionSchema = z.object({
  key: z.string().trim().regex(/^[a-z][a-z0-9_-]{0,39}$/, "Keys use lowercase letters, numbers, dashes or underscores."),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400),
  weight: z.number().int().min(0).max(100),
  category: z.enum(CATEGORIES).default("GENERAL"),
  levels: z.array(LevelSchema).length(4),
});
export const DraftSchema = z.object({ name: z.string().trim().min(2).max(80), notes: z.string().max(2000), criteria: z.array(CriterionSchema).min(1).max(20) });
export type DraftInput = z.infer<typeof DraftSchema>;

export function draftProblems(d: DraftInput): string[] {
  const out: string[] = [];
  const total = d.criteria.reduce((s, c) => s + c.weight, 0);
  if (total !== 100) out.push(`Weights total ${total}. They must total 100.`);
  const keys = d.criteria.map((c) => c.key);
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (dup.length) out.push(`Each criterion needs its own key (repeated: ${[...new Set(dup)].join(", ")}).`);
  return out;
}

export async function loadRubric(id: string) {
  return db.rubric.findUnique({ where: { id }, include: { criteria: { orderBy: { order: "asc" } } } });
}

/** Clones the published rubric (or the newest version) into a new draft. One draft per rubric type at a time. */
export async function newDraft(appliesTo: "RESUME" | "CV") {
  const existing = await db.rubric.findFirst({ where: { appliesTo, status: "DRAFT" } });
  if (existing) return existing;
  const base = (await db.rubric.findFirst({ where: { appliesTo, status: "PUBLISHED" }, include: { criteria: { orderBy: { order: "asc" } } }, orderBy: { version: "desc" } }))
    ?? (await db.rubric.findFirst({ where: { appliesTo }, include: { criteria: { orderBy: { order: "asc" } } }, orderBy: { version: "desc" } }));
  const max = await db.rubric.aggregate({ where: { appliesTo }, _max: { version: true } });
  return db.rubric.create({
    data: {
      name: base?.name ?? (appliesTo === "CV" ? "CV Rubric" : "Resume Rubric"), appliesTo, status: "DRAFT", version: (max._max.version ?? 0) + 1, notes: base?.notes ?? "",
      criteria: { create: (base?.criteria ?? []).map((c) => ({ key: c.key, name: c.name, description: c.description, weight: c.weight, category: categoryFor(c.key, c.category), levels: c.levels as object, order: c.order })) },
    },
  });
}

export async function saveDraft(id: string, d: DraftInput) {
  await db.$transaction([
    db.rubric.update({ where: { id }, data: { name: d.name, notes: d.notes } }),
    db.rubricCriterion.deleteMany({ where: { rubricId: id } }),
    db.rubricCriterion.createMany({ data: d.criteria.map((c, i) => ({ rubricId: id, key: c.key, name: c.name, description: c.description, weight: c.weight, category: c.category, levels: c.levels, order: i })) }),
  ]);
}

export async function publish(id: string, changeNote: string) {
  const r = await loadRubric(id);
  if (!r || r.status !== "DRAFT") throw new Error("Only a draft can be published.");
  const problems = draftProblems({ name: r.name, notes: r.notes, criteria: r.criteria.map((c) => ({ key: c.key, name: c.name, description: c.description, weight: c.weight, category: categoryFor(c.key, c.category), levels: c.levels as DraftInput["criteria"][number]["levels"] })) });
  if (problems.length) throw new Error(problems.join(" "));
  await db.$transaction([
    db.rubric.updateMany({ where: { appliesTo: r.appliesTo, status: "PUBLISHED" }, data: { status: "ARCHIVED" } }),
    db.rubric.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date(), changeNote } }),
  ]);
}

export type CalibrationResult = {
  criteria: Array<{ key: string; name: string }>;
  rows: Array<{ id: string; label: string; cells: Array<{ key: string; ai: number; counselor: number | null }>; gap: number }>;
  exact: number | null;
  within1: number | null;
  compared: number;
  perCriterion: Array<{ key: string; name: string; exact: number | null; within1: number | null }>;
};

/** Runs the rubric against every calibration sample and compares AI levels with counselor levels. */
export async function calibrate(id: string): Promise<CalibrationResult> {
  const r = await loadRubric(id);
  if (!r) throw new Error("Rubric not found.");
  const criteria = r.criteria.map((c) => ({ key: c.key, name: c.name, weight: c.weight, description: c.description, levels: c.levels as Array<{ level: number; label: string; descriptor: string }> }));
  const samples = await db.calibrationSample.findMany({ orderBy: { label: "asc" } });
  const rows: CalibrationResult["rows"] = [];
  for (const s of samples) {
    const ai = await scoreAgainst(s.resumeText, criteria);
    const cs = s.counselorScores as Record<string, number>;
    const cells = criteria.map((c) => ({ key: c.key, ai: ai[c.key], counselor: typeof cs[c.key] === "number" ? cs[c.key] : null }));
    rows.push({ id: s.id, label: s.label, cells, gap: cells.reduce((g, c) => g + (c.counselor == null ? 0 : Math.abs(c.ai - c.counselor)), 0) });
  }
  const pairs = rows.flatMap((x) => x.cells).filter((c) => c.counselor != null);
  const rate = (xs: typeof pairs, ok: (c: (typeof pairs)[number]) => boolean) => (xs.length ? Math.round((xs.filter(ok).length / xs.length) * 100) : null);
  return {
    criteria: criteria.map((c) => ({ key: c.key, name: c.name })),
    rows,
    compared: pairs.length,
    exact: rate(pairs, (c) => c.ai === c.counselor),
    within1: rate(pairs, (c) => Math.abs(c.ai - (c.counselor ?? 0)) <= 1),
    perCriterion: criteria.map((c) => {
      const xs = rows.map((x) => x.cells.find((y) => y.key === c.key)!).filter((y) => y.counselor != null);
      return { key: c.key, name: c.name, exact: rate(xs, (y) => y.ai === y.counselor), within1: rate(xs, (y) => Math.abs(y.ai - (y.counselor ?? 0)) <= 1) };
    }),
  };
}
