/** Mock lineFeedback: rule-based comments and honest rewrites for each line. */
import type { DeterministicChecks } from "@/lib/checks/deterministic";
import type { ResumeLine } from "@/lib/resume/lines";
import { guessCompetencies } from "@/lib/resume/competencyGuess";
import { DATE_RANGE_RE } from "@/lib/parse/heuristic";
import { addCountPlaceholder, cutFiller, fixTense, fixWeakOpening, hasNumber, removeFirstPerson, trimEndPunct } from "@/lib/resume/rewrite";
import type { LineFeedback, LineFeedbackItem } from "../prompts/lineFeedback";
import type { PostingAnalysis } from "../prompts/analyzePosting";

export type FeedbackContext = { lines: ResumeLine[]; checks: DeterministicChecks; posting?: PostingAnalysis | null };

export function mockLineFeedback(ctx: FeedbackContext): LineFeedback {
  const { lines, checks } = ctx;
  const items: LineFeedbackItem[] = [];
  let currentRole: boolean | null = null;
  let section = "";
  let strengths = 0;
  const postingTerms = (ctx.posting ? [...ctx.posting.keywords, ...ctx.posting.requiredSkills] : []).map((t) => t.toLowerCase());

  for (const line of lines) {
    if (line.kind === "heading") {
      section = line.text.toLowerCase();
      currentRole = null;
      continue;
    }
    if (line.kind === "text") {
      const m = line.text.match(DATE_RANGE_RE);
      if (m) currentRole = !!m[2] && /present|current|now/i.test(m[2]);
      if (/^(to obtain|seeking|looking for|objective:)/i.test(line.text)) {
        items.push({
          lineId: line.id,
          severity: "suggestion",
          category: "Targeting",
          comment: "This objective could describe any applicant. Replace it with one line naming the role you want and your strongest related experience, or drop it.",
          rewrite: "[Target role] candidate with [your strongest related experience, in your words]",
          competencies: ["career-self-development"],
        });
        continue;
      }
      if (/skill/.test(section) && /hard worker|team player|detail[- ]oriented|go-getter/i.test(line.text)) {
        const rewrite = line.text
          .split(/\s*,\s*/)
          .filter((s) => !/hard worker|team player|detail[- ]oriented|go-getter/i.test(s))
          .join(", ");
        items.push({ lineId: line.id, severity: "issue", category: "Unsupported Claim", comment: "Soft-skill claims in a skills list don't persuade. Show them through a bullet instead, and keep this list to specific tools and languages.", rewrite, competencies: [] });
        continue;
      }
      if (checks.bullets.firstPersonLineIds.includes(line.id)) {
        const rw = removeFirstPerson(line.text);
        items.push({ lineId: line.id, severity: "issue", category: "Mechanics", comment: "Resumes leave out first-person pronouns.", rewrite: rw ?? undefined, competencies: [] });
      }
      continue;
    }

    // Bullets
    const comments: string[] = [];
    const cats: string[] = [];
    let severity: LineFeedbackItem["severity"] = "strength";
    let text = line.text;
    if (/\b(team player|hard worker|detail[- ]oriented|go-getter|always on time)\b/i.test(text)) {
      items.push({ lineId: line.id, severity: "issue", category: "Unsupported Claim", comment: "This describes you instead of what you did. Replace it with a bullet that shows the trait, for example a time you covered shifts or trained a coworker.", competencies: ["professionalism"] });
      continue;
    }
    const fp = removeFirstPerson(text);
    if (fp) {
      text = fp;
      comments.push("Drop the first-person wording; resumes imply \"I\".");
      cats.push("Mechanics");
      severity = "issue";
    }
    const weak = checks.weakPhrases.find((w) => w.lineId === line.id);
    const wk = fixWeakOpening(text, currentRole === true);
    if (weak || wk) {
      if (wk) text = wk;
      comments.push(`"${weak?.phrase ?? "This opening"}" describes a duty, not what you did. Lead with the action.`);
      cats.push("Weak Phrase");
      severity = "issue";
    } else if (checks.bullets.nonActionLineIds.includes(line.id)) {
      comments.push("Start with an action verb so a reader sees what you did first.");
      cats.push("Action Verb");
      if (severity !== "issue") severity = "suggestion";
    }
    const filler = cutFiller(text);
    if (filler || checks.bullets.longLineIds.includes(line.id)) {
      if (filler) text = filler;
      comments.push("Tighten this to one or two lines by cutting filler words.");
      cats.push("Concision");
      if (severity !== "issue") severity = "suggestion";
    }
    if (currentRole === false) {
      const t = fixTense(text, false);
      if (t && checks.tense.issueLineIds.includes(line.id)) {
        text = t;
        comments.push("Use past tense for a role that has ended.");
        cats.push("Tense");
        if (severity !== "issue") severity = "suggestion";
      }
    }
    if (!hasNumber(text)) {
      const ph = addCountPlaceholder(text);
      if (ph) text = ph;
      comments.push(ph ? "Add a number so the reader can see the scale. Replace [#] with your real figure." : "Add a number or a result if you have one: how many, how often, or what changed.");
      cats.push("Add a Result");
      if (severity !== "issue") severity = "suggestion";
    }

    const competencies = guessCompetencies(line.text);
    if (severity === "strength") {
      if (strengths >= 5) continue;
      strengths++;
      const postingHit = postingTerms.find((t) => t.length > 2 && line.text.toLowerCase().includes(t));
      items.push({
        lineId: line.id,
        severity: "strength",
        category: "Strong Example",
        comment: `Specific action with a measurable detail.${postingHit ? ` It also shows evidence for "${postingHit}", which the posting asks for.` : " Keep this one."}`,
        competencies,
      });
      continue;
    }
    const rewrite = trimEndPunct(text) !== trimEndPunct(line.text) ? trimEndPunct(text) : undefined;
    items.push({ lineId: line.id, severity, category: cats[0], comment: comments.join(" "), rewrite, competencies });
  }
  return { items };
}
