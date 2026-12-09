import { COMPETENCY_TERMS } from "@/lib/seed-data/keywords";
import type { Competency } from "./types";

const VERB_MAP: Array<[RegExp, Competency]> = [
  [/^(led|directed|supervised|coordinated|managed|chaired|delegated|mentored|mentor|trained|oversaw|spearheaded|headed|recruited|guided|founded|launched|organized|lead)\b/i, "leadership"],
  [/^(presented|wrote|authored|drafted|edited|explained|persuaded|negotiated|advised|counseled|interviewed|promoted|translated|briefed|documented|reported|pitched|moderated|host|hosted|educated|delivered)\b/i, "communication"],
  [/^(analyzed|assessed|evaluated|investigated|researched|examined|measured|calculated|forecasted|audited|diagnosed|identified|tested|surveyed|modeled|reviewed|interpreted|resolved|troubleshot|coded|cleaned|designed)\b/i, "critical-thinking"],
  [/^(collaborated|partnered|cooperated|partner|contributed|supported|assisted)\b/i, "teamwork"],
  [/^(programmed|built|developed|configured|imaged|deployed|engineered|created)\b/i, "technology"],
];

const TERM_MAP: Array<[RegExp, Competency]> = (Object.entries(COMPETENCY_TERMS) as Array<[Competency, string[]]>).map(([c, terms]) => [
  new RegExp(`\\b(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "i"),
  c,
]);

const EXTRA: Array<[RegExp, Competency]> = [
  [/\b(team of|with a team|teammates|interdisciplinary|huddles?|group)\b/i, "teamwork"],
  [/\b(patients?|families|customers?|students|residents|clients)\b/i, "professionalism"],
  [/\b(react|typescript|sql|python|java|autocad|civil 3d|epic|ehr|spss|qualtrics|premiere|canva|excel|office 365|windows|active directory|matlab)\b/i, "technology"],
  [/\b(bilingual|spanish|first-gen|first-generation|diverse|accessib|inclusive)\w*/i, "equity-inclusion"],
  [/\b(safety|osha|hipaa|confidential|protocol|on time|punctual|compliance)\w*/i, "professionalism"],
];

/** Suggests NACE competencies for a bullet. Suggestions only: the student confirms them. */
export function guessCompetencies(text: string, max = 2): Competency[] {
  const found: Competency[] = [];
  const add = (c: Competency) => {
    if (!found.includes(c)) found.push(c);
  };
  for (const [re, c] of VERB_MAP) if (re.test(text.trim())) add(c);
  for (const [re, c] of EXTRA) if (re.test(text)) add(c);
  for (const [re, c] of TERM_MAP) if (re.test(text)) add(c);
  return found.slice(0, max);
}
