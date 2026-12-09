/** Deterministic resume checks (BUILD_PLAN §6.2). Cheap, consistent, and passed to the LLM as input. */
import { toLines, type ResumeLine } from "@/lib/resume/lines";
import { EMAIL_RE, PHONE_RE, DATE_RANGE_RE } from "@/lib/parse/heuristic";
import { stem } from "./keywords";

export type WeakPhraseRule = { term: string; replacement?: string };
export type CheckInputs = { actionVerbs: string[]; weakPhrases: WeakPhraseRule[] };

export type DeterministicChecks = {
  wordCount: number;
  lineCount: number;
  pageEstimate: number;
  contact: { email: string | null; emailLooksProfessional: boolean; phone: string | null; hasLinkedIn: boolean; hasLocation: boolean };
  sections: string[];
  missingSections: string[];
  dates: { styles: string[]; consistent: boolean; examples: string[] };
  bullets: {
    count: number;
    entries: number;
    perEntry: number[];
    actionVerbLineIds: string[];
    nonActionLineIds: string[];
    actionVerbRate: number;
    firstPersonLineIds: string[];
    longLineIds: string[];
  };
  quantification: { rate: number; quantifiedLineIds: string[] };
  weakPhrases: Array<{ phrase: string; lineId: string; replacement?: string }>;
  tense: { issueLineIds: string[]; note: string };
};

const FIRST_PERSON = /\b(i|me|my|mine|myself)\b/i;
const NUMBER_RE = /(\d|\$|%|\bone\b|\btwo\b|\bthree\b|\bfour\b|\bfive\b|\bsix\b|\bseven\b|\beight\b|\bnine\b|\bten\b|\bdozen|\bhundred|\bthousand|\bweekly\b|\bdaily\b|\bper (?:week|shift|day|month)\b)/i;

function dateStyle(d: string): string {
  if (/^\d{1,2}\//.test(d)) return "numeric (MM/YY)";
  if (/^(spring|summer|fall|winter|autumn)/i.test(d)) return "season year";
  if (/^[A-Za-z]{3}\.?\s/.test(d) && !/^(may)\s/i.test(d)) return /^[A-Za-z]{4,}/.test(d) && !/^sept/i.test(d) ? "full month" : "short month";
  if (/^may\s/i.test(d)) return "month";
  if (/^[A-Za-z]{4,}\s/.test(d)) return "full month";
  return "year only";
}

export function firstWord(text: string): string {
  return (text.trim().match(/^[A-Za-z]+/)?.[0] ?? "").toLowerCase();
}

export function runChecks(text: string, inputs: CheckInputs, linesIn?: ResumeLine[]): DeterministicChecks {
  const lines = linesIn ?? toLines(text);
  const words = text.match(/\b[\w'’-]+\b/g) ?? [];
  const wordCount = words.length;
  const pageEstimate = Math.max(1, Math.round((Math.max(wordCount / 475, lines.length / 52)) * 10) / 10);

  const email = text.match(EMAIL_RE)?.[0] ?? null;
  const phone = text.match(PHONE_RE)?.[0] ?? null;
  const headerText = lines.slice(0, 4).map((l) => l.text).join(" ");

  const sections = lines.filter((l) => l.kind === "heading").map((l) => l.text.replace(/:$/, ""));
  const lowerSections = sections.map((s) => s.toLowerCase());
  const missingSections: string[] = [];
  if (!lowerSections.some((s) => s.includes("education"))) missingSections.push("Education");
  if (!lowerSections.some((s) => /experience|employment|work|projects|research/.test(s))) missingSections.push("Experience");
  if (!lowerSections.some((s) => s.includes("skill"))) missingSections.push("Skills");

  // dates
  const styleSet = new Set<string>();
  const examples: string[] = [];
  for (const l of lines) {
    if (l.kind !== "text") continue;
    const m = l.text.match(DATE_RANGE_RE);
    if (!m) continue;
    for (const d of [m[1], m[2]]) {
      if (!d || /present|current|now/i.test(d)) continue;
      const st = dateStyle(d);
      if (st === "month" || /^(may|june|july|sept)\b/i.test(d)) continue; // short month names read the same either way
      styleSet.add(st);
      if (examples.length < 6) examples.push(d);
    }
  }
  const styles = Array.from(styleSet);

  // bullets
  const verbSet = new Set(inputs.actionVerbs.map((v) => stem(v.toLowerCase())));
  const bulletLines = lines.filter((l) => l.kind === "bullet");
  const actionVerbLineIds: string[] = [];
  const nonActionLineIds: string[] = [];
  const firstPersonLineIds: string[] = [];
  const longLineIds: string[] = [];
  const quantifiedLineIds: string[] = [];
  for (const b of bulletLines) {
    const fw = firstWord(b.text);
    if (fw && verbSet.has(stem(fw))) actionVerbLineIds.push(b.id);
    else nonActionLineIds.push(b.id);
    if (FIRST_PERSON.test(b.text)) firstPersonLineIds.push(b.id);
    if (b.text.split(/\s+/).length > 28) longLineIds.push(b.id);
    if (NUMBER_RE.test(b.text)) quantifiedLineIds.push(b.id);
  }
  for (const l of lines) if (l.kind === "text" && FIRST_PERSON.test(l.text) && !firstPersonLineIds.includes(l.id) && lines.indexOf(l) > 2) firstPersonLineIds.push(l.id);

  // bullets per entry: count runs of consecutive bullets
  const perEntry: number[] = [];
  let run = 0;
  for (const l of lines) {
    if (l.kind === "bullet") run++;
    else if (run) { perEntry.push(run); run = 0; }
  }
  if (run) perEntry.push(run);

  // weak phrases
  const weakPhrases: DeterministicChecks["weakPhrases"] = [];
  for (const l of lines) {
    const low = ` ${l.text.toLowerCase()} `;
    for (const w of inputs.weakPhrases) {
      const t = w.term.toLowerCase();
      const re = new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
      if (re.test(low)) weakPhrases.push({ phrase: w.term, lineId: l.id, replacement: w.replacement });
    }
  }

  // tense heuristic: bullets under an entry ending in "Present" should be present tense; past entries past tense
  const issueLineIds: string[] = [];
  let current: boolean | null = null;
  for (const l of lines) {
    if (l.kind === "text") {
      const m = l.text.match(DATE_RANGE_RE);
      if (m) current = !!m[2] && /present|current|now/i.test(m[2]);
      continue;
    }
    if (l.kind === "heading") { current = null; continue; }
    if (current === null) continue;
    const fw = firstWord(l.text);
    if (!fw) continue;
    const past = /ed$/.test(fw) || ["led", "ran", "wrote", "built", "made", "taught", "took", "kept", "held", "grew", "cut", "met", "won", "drove", "gave", "spoke", "sold", "bought", "brought", "did", "was", "were"].includes(fw);
    if (current === false && !past && verbSet.has(stem(fw))) issueLineIds.push(l.id);
  }

  return {
    wordCount,
    lineCount: lines.length,
    pageEstimate,
    contact: {
      email,
      emailLooksProfessional: !!email && !/(sexy|hot|baby|420|69|lol|xx)/i.test(email),
      phone,
      hasLinkedIn: /linkedin\.com/i.test(headerText),
      hasLocation: /\b[A-Z][a-z]+,\s?[A-Z]{2}\b/.test(headerText),
    },
    sections,
    missingSections,
    dates: { styles, consistent: styles.length <= 1, examples },
    bullets: {
      count: bulletLines.length,
      entries: perEntry.length,
      perEntry,
      actionVerbLineIds,
      nonActionLineIds,
      actionVerbRate: bulletLines.length ? actionVerbLineIds.length / bulletLines.length : 0,
      firstPersonLineIds,
      longLineIds,
    },
    quantification: { rate: bulletLines.length ? quantifiedLineIds.length / bulletLines.length : 0, quantifiedLineIds },
    weakPhrases,
    tense: { issueLineIds, note: "Heuristic: flags present-tense action verbs in roles that have ended." },
  };
}

/** Inline checks for a single bullet (Form pathway "Check This Bullet"). */
export function checkBullet(text: string, actionVerbs: string[], weak: WeakPhraseRule[]) {
  const verbSet = new Set(actionVerbs.map((v) => stem(v.toLowerCase())));
  const fw = firstWord(text);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const weakFound = weak.filter((w) => text.toLowerCase().includes(w.term.toLowerCase()));
  return {
    startsWithActionVerb: !!fw && verbSet.has(stem(fw)),
    hasNumber: NUMBER_RE.test(text),
    wordCount: words,
    lengthOk: words >= 6 && words <= 28,
    firstPerson: FIRST_PERSON.test(text),
    weakPhrases: weakFound,
  };
}
