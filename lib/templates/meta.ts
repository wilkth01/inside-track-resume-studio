import type { Experience } from "@/lib/resume/types";

export type TemplateId = "basic" | "professional" | "creative" | "academic";
export type Accent = "teal" | "burgundy" | "slate" | "forest";

export const TEMPLATES: Array<{ id: TemplateId; name: string; purpose: string; multiPage?: boolean }> = [
  { id: "basic", name: "Basic", purpose: "Clean single column for most students, first-years to seniors." },
  { id: "professional", name: "Professional", purpose: "Summary, relevant vs. additional experience and grouped skills, for co-ops, internships and targeted searches." },
  { id: "creative", name: "Creative", purpose: "Two columns with an accent sidebar, for communications, design, arts and marketing." },
  { id: "academic", name: "Academic CV", purpose: "Multi-page CV for graduate school, research and fellowships.", multiPage: true },
];

/** Non-Widener accents for the Creative template. Hex without # for DOCX. */
export const ACCENTS: Record<Accent, { label: string; hex: string; tint: string }> = {
  teal: { label: "Deep Teal", hex: "1F5F63", tint: "EEF4F4" },
  burgundy: { label: "Burgundy", hex: "7A2335", tint: "F6EEF0" },
  slate: { label: "Slate", hex: "3E4C59", tint: "F0F2F4" },
  forest: { label: "Forest", hex: "2F5233", tint: "EFF3EF" },
};

export function isTemplateId(x: unknown): x is TemplateId {
  return x === "basic" || x === "professional" || x === "creative" || x === "academic";
}

const RELEVANT_KINDS = new Set(["internship", "coop", "externship", "research", "job"]);
export function isRelevant(e: Experience) {
  return e.relevant ?? RELEVANT_KINDS.has(e.kind);
}
