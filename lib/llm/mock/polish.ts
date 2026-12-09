/** Mock polishEntry: turns the student's own notes into bullet options without adding facts. */
import { guessCompetencies } from "@/lib/resume/competencyGuess";
import { addCountPlaceholder, cap, cutFiller, fixWeakOpening, gerundToBase, hasNumber, removeFirstPerson, toBase, toPast, trimEndPunct } from "@/lib/resume/rewrite";
import { ACTION_VERB_SET } from "@/lib/seed-data/keywords";
import type { PolishResult } from "../prompts/polishEntry";

const VERBISH = new Set([...ACTION_VERB_SET, "help", "answer", "make", "run", "work", "clean", "cook", "teach", "watch", "drive", "set", "keep", "plan", "learn", "talk", "greet", "stock", "sort", "count", "write", "build", "take", "give", "call", "post", "shoot", "film", "edit", "host", "lead", "mentor", "coach", "open", "close"].map((v) => v.toLowerCase()));

function toBullet(clause: string, current: boolean): string | null {
  let t = clause.trim().replace(/^(and|also|then|so)\s+/i, "");
  if (t.split(/\s+/).length < 3) return null;
  t = removeFirstPerson(t) ?? t;
  t = t.replace(/^(we|they)\s+/i, "");
  t = fixWeakOpening(t, current) ?? t;
  const first = t.match(/^([A-Za-z]+)(.*)$/);
  if (first) {
    const w = first[1].toLowerCase();
    if (/ing$/.test(w) && w.length > 4) {
      const base = gerundToBase(w);
      t = cap(current ? base : toPast(base)) + first[2];
    } else if (VERBISH.has(toBase(w)) || VERBISH.has(w)) {
      const base = toBase(w);
      t = cap(current ? base : toPast(base)) + first[2];
    } else {
      t = cap(t);
    }
  }
  t = cutFiller(t) ?? t;
  if (!hasNumber(t)) t = addCountPlaceholder(t) ?? t;
  return trimEndPunct(t);
}

export function mockPolish(input: { notes: string; current?: boolean; title?: string }): PolishResult {
  const current = !!input.current;
  const clauses = input.notes
    .replace(/\r/g, "")
    .split(/(?:[.;!?]\s+|\n+|,\s+and\s+|\s+and then\s+|\s+and also\s+)/)
    .map((s) => s.trim())
    .filter(Boolean);
  const bullets: PolishResult["bullets"] = [];
  for (const c of clauses) {
    const b = toBullet(c, current);
    if (b && !bullets.some((x) => x.text === b)) bullets.push({ text: b, competencies: guessCompetencies(b) });
    if (bullets.length >= 3) break;
  }
  if (bullets.length === 1) {
    const only = bullets[0].text;
    bullets.push({ text: `${only}, resulting in [result: what changed because of your work]`, competencies: bullets[0].competencies });
  }
  const followUpQuestions: string[] = [];
  if (!hasNumber(input.notes)) followUpQuestions.push("About how many people, items or hours did this involve each week?");
  if (!/result|increas|reduc|improv|grew|saved|won|placed|led to/i.test(input.notes)) followUpQuestions.push("What changed because of your work? Even something small counts.");
  if (!input.title) followUpQuestions.push("What was your title or role there?");
  if (!bullets.length) followUpQuestions.unshift("Can you describe one thing you did there in a full sentence? For example, \"I answered phones and scheduled appointments.\"");
  return { bullets, followUpQuestions: followUpQuestions.slice(0, 3) };
}
