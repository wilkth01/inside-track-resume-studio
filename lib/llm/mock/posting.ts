/** Mock analyzePosting: reads the posting's own section headings and bullets. */
import { INDUSTRY_LISTS } from "@/lib/seed-data/keywords";
import type { PostingAnalysis } from "../prompts/analyzePosting";

const LEAD_INS = /^(?:experience (?:with|in)|proficiency (?:with|in)|familiarity with|strong|knowledge of|ability to|must have|plan to|interest in|valid|pursuing an?)\s+/i;

export function shortSkill(s: string): string {
  return s.replace(LEAD_INS, "").replace(/\s+(?:such as|from an accredited program|by start date|or equivalent experience|or a related field|or related field).*$/i, "").replace(/[.;]$/, "").trim();
}

export function mockAnalyzePosting(text: string): PostingAnalysis {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  const title = lines[0] ?? "Job Posting";
  const second = lines[1] ?? "";
  const org = second.split(",")[0]?.trim() || "Employer";
  const required: string[] = [];
  const preferred: string[] = [];
  const resp: string[] = [];
  let mode: "req" | "pref" | "resp" | null = null;
  for (const l of lines.slice(1)) {
    const bullet = /^[-•*]\s*/.test(l);
    const content = l.replace(/^[-•*]\s*/, "");
    if (!bullet) {
      if (/required|requirements|qualifications|must have|you have/i.test(l)) mode = "req";
      else if (/preferred|nice to have|bonus|plus/i.test(l)) mode = "pref";
      else if (/responsibilit|what you'?ll do|duties|you will/i.test(l)) mode = "resp";
      continue;
    }
    if (mode === "req") required.push(shortSkill(content));
    else if (mode === "pref") preferred.push(shortSkill(content));
    else if (mode === "resp") resp.push(content);
  }
  const low = text.toLowerCase();
  const keywords = Array.from(new Set(INDUSTRY_LISTS.flatMap((l) => l.keywords.map((k) => k.term)).filter((t) => {
    const re = new RegExp(`(^|[^a-z0-9])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
    return re.test(low);
  }))).slice(0, 25);
  const level = /co-?op|intern/i.test(title) ? "internship" : /new grad|entry|\bI\b|coordinator|assistant/i.test(title) ? "entry" : "unspecified";
  return { title, org, requiredSkills: required, preferredSkills: preferred, keywords, responsibilities: resp, level };
}
