export type LineKind = "heading" | "bullet" | "text";
export type ResumeLine = { id: string; n: number; text: string; raw: string; kind: LineKind };

const BULLET_RE = /^\s*(?:[•●▪◦‣∙*·]|[-–—](?=\s)|o(?=\s{1,3}[A-Z]))\s*/;

export const SECTION_WORDS = [
  "objective", "summary", "profile", "education", "experience", "work experience", "employment", "professional experience",
  "relevant experience", "additional experience", "clinical experience", "engineering co-op experience", "co-op experience",
  "research experience", "research", "leadership", "leadership experience", "activities", "extracurricular activities",
  "involvement", "campus involvement", "volunteer", "volunteer experience", "community service", "civic engagement",
  "projects", "technical experience", "military experience", "teaching", "teaching experience", "skills", "technical skills",
  "certifications", "certifications and licenses", "licenses", "honors", "honors and awards", "awards", "publications",
  "presentations", "grants", "grants and awards", "professional service", "service", "references", "languages", "interests",
  "global experience", "study abroad", "coursework", "relevant coursework", "internship experience", "internships",
];

export function isBulletLine(raw: string): boolean {
  return BULLET_RE.test(raw);
}
export function stripBullet(raw: string): string {
  return raw.replace(BULLET_RE, "").trim();
}

export function isSectionHeading(raw: string): boolean {
  const t = raw.trim().replace(/:$/, "");
  if (!t || t.length > 48) return false;
  if (isBulletLine(raw)) return false;
  const lower = t.toLowerCase().replace(/&/g, "and");
  if (SECTION_WORDS.includes(lower)) return true;
  // ALL CAPS short line with letters only, e.g. "CLINICAL EXPERIENCE"
  return /^[A-Z][A-Z &/,-]{2,}$/.test(t) && t.split(/\s+/).length <= 5;
}

/** Splits resume text into numbered, non-blank lines with stable ids (L1, L2, ...). */
export function toLines(text: string): ResumeLine[] {
  const out: ResumeLine[] = [];
  const rawLines = text.replace(/\r\n?/g, "\n").split("\n");
  let n = 0;
  for (const raw of rawLines) {
    if (!raw.trim()) continue;
    n++;
    const kind: LineKind = isSectionHeading(raw) ? "heading" : isBulletLine(raw) ? "bullet" : "text";
    out.push({ id: `L${n}`, n, raw, text: kind === "bullet" ? stripBullet(raw) : raw.trim(), kind });
  }
  return out;
}

export function linesToText(lines: ResumeLine[]): string {
  return lines.map((l) => (l.kind === "bullet" ? `• ${l.text}` : l.text)).join("\n");
}
