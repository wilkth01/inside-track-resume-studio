/**
 * Rule-based resume parser. Used by the mock provider's parseResume task and as the
 * fallback when a real provider fails. Best effort: unknowns are left empty, nothing is invented.
 */
import { emptyResume, newId, type Education, type Entry, type Experience, type ExperienceKind, type ResumeData } from "@/lib/resume/types";
import { isBulletLine, isSectionHeading, stripBullet } from "@/lib/resume/lines";
import { guessCompetencies } from "@/lib/resume/competencyGuess";

export const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
export const PHONE_RE = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s|,]+/i;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?(?:github\.com\/[^\s|,]+|[a-z0-9-]+\.(?:com|net|org|io|dev|me)(?:\/[^\s|,]*)?)/i;
const LOCATION_RE = /\b([A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+)*),\s?([A-Z]{2})\b/;

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?";
const SEASON = "(?:Spring|Summer|Fall|Winter|Autumn)";
const DATE = `(?:(?:${MONTH}|${SEASON})\\s+)?(?:19|20)\\d{2}|\\d{1,2}/(?:19|20)?\\d{2}`;
export const DATE_RANGE_RE = new RegExp(`(${DATE})(?:\\s*(?:[-–—]|to)\\s*(${DATE}|Present|Current|Now))?\\s*$`, "i");

type SectionType = "summary" | "education" | "experience" | "skills" | "certifications" | "publications" | "presentations" | "teaching" | "awards" | "grants" | "service" | "references" | "languages" | "coursework" | "other";

function classifySection(h: string): { type: SectionType; kindHint?: ExperienceKind } {
  const s = h.toLowerCase();
  if (/objective|summary|profile/.test(s)) return { type: "summary" };
  if (/education/.test(s)) return { type: "education" };
  if (/coursework/.test(s)) return { type: "coursework" };
  if (/certif|licens/.test(s)) return { type: "certifications" };
  if (/skill/.test(s)) return { type: "skills" };
  if (/language/.test(s)) return { type: "languages" };
  if (/publication/.test(s)) return { type: "publications" };
  if (/presentation/.test(s)) return { type: "presentations" };
  if (/grant/.test(s)) return { type: "grants" };
  if (/honor|award/.test(s)) return { type: "awards" };
  if (/reference/.test(s)) return { type: "references" };
  if (/professional service/.test(s)) return { type: "service" };
  if (/teaching/.test(s)) return { type: "teaching" };
  if (/research/.test(s)) return { type: "experience", kindHint: "research" };
  if (/co-?op/.test(s)) return { type: "experience", kindHint: "coop" };
  if (/intern/.test(s)) return { type: "experience", kindHint: "internship" };
  if (/clinical/.test(s)) return { type: "experience", kindHint: "internship" };
  if (/leadership/.test(s)) return { type: "experience", kindHint: "leadership" };
  if (/volunteer|community|civic|service/.test(s)) return { type: "experience", kindHint: "volunteer" };
  if (/activit|involvement|extracurricular/.test(s)) return { type: "experience", kindHint: "activity" };
  if (/project/.test(s)) return { type: "experience", kindHint: "project" };
  if (/global|abroad/.test(s)) return { type: "experience", kindHint: "global" };
  if (/experience|employment|work|military/.test(s)) return { type: "experience", kindHint: "job" };
  return { type: "other" };
}

function kindFromTitle(title: string, hint: ExperienceKind = "job"): ExperienceKind {
  const t = title.toLowerCase();
  if (/co-?op/.test(t)) return "coop";
  if (/extern/.test(t)) return "externship";
  if (/intern/.test(t)) return "internship";
  if (/research|fellow/.test(t)) return "research";
  if (/volunteer/.test(t)) return "volunteer";
  if (/president|treasurer|secretary|captain|chair|vice president|officer/.test(t) && hint !== "job") return hint === "activity" ? "activity" : "leadership";
  return hint;
}

function splitList(s: string): string[] {
  return s
    .split(/\s*[,|;•]\s*/)
    .map((x) => x.trim().replace(/\.$/, ""))
    .filter(Boolean);
}

const LANG_RE = /\b(spanish|french|german|mandarin|chinese|arabic|portuguese|italian|korean|japanese|hindi|tamil|russian|vietnamese|asl|american sign language|bilingual)\b/i;
const SOFT_RE = /^(hard worker|team player|detail[- ]oriented|customer service|communication|leadership|time management|problem solving|organization|teamwork|go-getter)$/i;

function parseExperienceHeader(line: string, hint: ExperienceKind): Omit<Experience, "bullets"> {
  let rest = line.trim();
  let start: string | undefined;
  let end: string | undefined;
  const m = rest.match(DATE_RANGE_RE);
  if (m && m.index !== undefined) {
    start = m[1];
    end = m[2];
    rest = rest.slice(0, m.index).replace(/[,|–—-]\s*$/, "").trim();
  }
  const parts = rest.split(/\s*(?:,|\s[|–—]\s)\s*/).filter(Boolean);
  const title = parts[0] || rest;
  const org = parts[1] || "";
  const location = parts.slice(2).join(", ") || undefined;
  return { id: newId("exp"), kind: kindFromTitle(title, hint), title, org, location, start, end };
}

export function heuristicParse(text: string): ResumeData {
  const data = emptyResume();
  const raw = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, ""));
  const lines = raw.filter((l) => l.trim());
  if (!lines.length) return data;

  // Header block: lines before the first section heading
  let i = 0;
  const header: string[] = [];
  while (i < lines.length && !isSectionHeading(lines[i])) header.push(lines[i++]);
  const headerText = header.join(" | ");
  const first = header[0]?.trim() ?? "";
  if (first && !EMAIL_RE.test(first) && first.split(/\s+/).length <= 5) data.contact.name = first.replace(/\s*\|.*$/, "");
  data.contact.email = headerText.match(EMAIL_RE)?.[0];
  data.contact.phone = headerText.match(PHONE_RE)?.[0];
  data.contact.linkedin = headerText.match(LINKEDIN_RE)?.[0];
  const noLinked = headerText.replace(LINKEDIN_RE, "").replace(EMAIL_RE, "");
  data.contact.website = noLinked.match(URL_RE)?.[0];
  const loc = header.slice(1).join(" | ").match(LOCATION_RE);
  if (loc) data.contact.location = `${loc[1]}, ${loc[2]}`;

  let section: { type: SectionType; kindHint?: ExperienceKind } = { type: "other" };
  let currentExp: Experience | null = null;
  let currentEdu: Education | null = null;
  let currentEntry: Entry | null = null;
  const entryTarget = (t: SectionType): Entry[] | null => {
    const key = t as "publications" | "presentations" | "teaching" | "awards" | "grants" | "service" | "references";
    if (!["publications", "presentations", "teaching", "awards", "grants", "service", "references"].includes(t)) return null;
    if (!data[key]) data[key] = [];
    return data[key]!;
  };

  for (; i < lines.length; i++) {
    const line = lines[i];
    if (isSectionHeading(line)) {
      section = classifySection(line.trim().replace(/:$/, ""));
      currentExp = null;
      currentEdu = null;
      currentEntry = null;
      continue;
    }
    const bullet = isBulletLine(line);
    const content = bullet ? stripBullet(line) : line.trim();

    switch (section.type) {
      case "summary":
        data.summary = data.summary ? `${data.summary} ${content}` : content;
        break;
      case "education": {
        const looksSchool = /\b(university|college|school|institute|academy|high school)\b/i.test(content) && !/^(bachelor|associate|master|b\.?s\.?|b\.?a\.?|high school diploma)/i.test(content);
        if (looksSchool && !bullet) {
          currentEdu = { id: newId("edu"), school: content.replace(DATE_RANGE_RE, "").replace(/,\s*$/, "").trim(), degree: "" };
          data.education.push(currentEdu);
          break;
        }
        if (!currentEdu) {
          currentEdu = { id: newId("edu"), school: "", degree: "" };
          data.education.push(currentEdu);
        }
        for (const part of content.split(/\s*\|\s*/)) {
          const p = part.trim();
          const gpa = p.match(/GPA:?\s*([0-4]\.\d{1,2})/i);
          if (gpa) { currentEdu.gpa = gpa[1]; continue; }
          const cw = p.match(/^(?:relevant\s+)?coursework:?\s*(.+)$/i);
          if (cw) { currentEdu.coursework = splitList(cw[1]); continue; }
          const hon = p.match(/^(?:honors?|awards?):?\s*(.+)$/i);
          if (hon) { currentEdu.honors = [...(currentEdu.honors ?? []), hon[1]]; continue; }
          if (/dean'?s list|honor society|cum laude|scholarship|psi chi|phi /i.test(p)) { currentEdu.honors = [...(currentEdu.honors ?? []), p]; continue; }
          if (/study abroad/i.test(p)) { currentEdu.studyAbroad = p; continue; }
          if (/^(bachelor|associate|master|doctor|b\.?s\.?|b\.?a\.?|m\.?s\.?|bsn|high school diploma|diploma)/i.test(p) || !currentEdu.degree) {
            let deg = p;
            const grad = deg.match(DATE_RANGE_RE);
            if (grad && grad.index !== undefined) {
              currentEdu.gradDate = (deg.slice(grad.index).match(/expected/i) ? "" : "") + (grad[2] || grad[1]);
              deg = deg.slice(0, grad.index).trim();
            }
            const expected = deg.match(/,?\s*(expected|anticipated)\s*$/i);
            if (expected) { deg = deg.slice(0, expected.index).trim(); currentEdu.gradDate = `Expected ${currentEdu.gradDate ?? ""}`.trim(); }
            const minor = deg.match(/,?\s*minors?\s+in\s+([^,]+)/i);
            if (minor) { currentEdu.minor = minor[1].trim(); deg = deg.replace(minor[0], ""); }
            const conc = deg.match(/,?\s*concentration\s+in\s+([^,]+)/i);
            if (conc) { currentEdu.major = currentEdu.major ?? conc[1].trim(); deg = deg.replace(conc[0], ""); }
            const parts = deg.split(/\s*,\s*/).filter(Boolean);
            const degreeWord = parts[0] ?? "";
            const inMajor = degreeWord.match(/^(.*?)\s+in\s+(.+)$/i);
            if (inMajor) { currentEdu.degree = inMajor[1].trim(); currentEdu.major = inMajor[2].trim(); }
            else { currentEdu.degree = degreeWord; if (parts[1] && !currentEdu.major) currentEdu.major = parts[1]; }
            continue;
          }
        }
        break;
      }
      case "coursework":
        if (data.education[0]) data.education[0].coursework = [...(data.education[0].coursework ?? []), ...splitList(content)];
        break;
      case "skills": {
        const items = splitList(content.replace(/^[A-Za-z ]+:\s*/, (m) => (m.length < 24 ? "" : m)));
        for (const it of items) {
          if (LANG_RE.test(it)) data.skills.languages.push(it);
          else if (/certif|cpr|bls|osha|license/i.test(it)) data.skills.certifications.push(it);
          else if (SOFT_RE.test(it)) data.skills.other.push(it);
          else data.skills.technical.push(it);
        }
        break;
      }
      case "certifications":
        data.skills.certifications.push(...splitList(content));
        break;
      case "languages":
        data.skills.languages.push(...splitList(content));
        break;
      case "experience": {
        if (!bullet && (DATE_RANGE_RE.test(content) || !currentExp || content.includes(","))) {
          currentExp = { ...parseExperienceHeader(content, section.kindHint ?? "job"), bullets: [] };
          data.experience.push(currentExp);
        } else if (currentExp) {
          currentExp.bullets.push({ id: newId("b"), text: content, competencies: guessCompetencies(content) });
        }
        break;
      }
      case "teaching": {
        const target = entryTarget("teaching")!;
        if (!bullet) {
          currentEntry = { id: newId("en"), text: content };
          target.push(currentEntry);
        } else if (currentEntry) {
          currentEntry.detail = currentEntry.detail ? `${currentEntry.detail} ${content}` : content;
        }
        break;
      }
      case "publications":
      case "presentations":
      case "awards":
      case "grants":
      case "service":
      case "references": {
        const target = entryTarget(section.type)!;
        target.push({ id: newId("en"), text: content });
        break;
      }
      default:
        break;
    }
  }
  // tidy
  data.skills.technical = Array.from(new Set(data.skills.technical));
  const comp = new Set(data.experience.flatMap((e) => e.bullets.flatMap((b) => b.competencies)));
  data.competencies = Array.from(comp);
  return data;
}
