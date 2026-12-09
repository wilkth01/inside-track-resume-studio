import { db } from "./db";

export type RubricLevel = { level: number; label: string; descriptor: string };

export async function getPublishedRubric(appliesTo: "RESUME" | "CV") {
  const r = await db.rubric.findFirst({ where: { status: "PUBLISHED", appliesTo }, include: { criteria: { orderBy: { order: "asc" } } }, orderBy: { version: "desc" } });
  if (!r) throw new Error(`No published ${appliesTo === "CV" ? "CV" : "resume"} rubric. Ask CDD staff to publish one.`);
  return r;
}
