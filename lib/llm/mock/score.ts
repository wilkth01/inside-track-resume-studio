/** Mock scoreResume: deterministic levels derived from the §6.2 checks. */
import type { DeterministicChecks } from "@/lib/checks/deterministic";
import type { ResumeLine } from "@/lib/resume/lines";
import type { ScoreResult } from "../prompts/scoreResume";

export type ScoreContext = {
  lines: ResumeLine[];
  checks: DeterministicChecks;
  criteria: Array<{ key: string; name: string; weight: number }>;
  postingCoverage?: { required: number; preferred: number };
  industryCoverage?: number;
  competencyCount?: number;
};

const clamp = (n: number) => Math.max(1, Math.min(4, Math.round(n))) as 1 | 2 | 3 | 4;
const pct = (n: number) => `${Math.round(n * 100)}%`;

function skillsLines(lines: ResumeLine[]): ResumeLine[] {
  const out: ResumeLine[] = [];
  let inSkills = false;
  for (const l of lines) {
    if (l.kind === "heading") inSkills = /skill/i.test(l.text);
    else if (inSkills) out.push(l);
  }
  return out;
}

export function mockScore(ctx: ScoreContext): ScoreResult {
  const { checks: c, lines } = ctx;
  const b = c.bullets;
  const results: ScoreResult["criteria"] = [];
  const header = lines.slice(0, 3).map((l) => l.id);
  const headingIds = lines.filter((l) => l.kind === "heading").map((l) => l.id);
  const summaryLine = lines.find((l, i) => i > 0 && l.kind === "text" && /^(to obtain|seeking|objective|i am|looking for)/i.test(l.text));
  const softSkills = skillsLines(lines).filter((l) => /hard worker|team player|detail[- ]oriented|go-getter|people person/i.test(l.text));
  const longRate = b.count ? b.longLineIds.length / b.count : 0;

  for (const cr of ctx.criteria) {
    let level: 1 | 2 | 3 | 4 = 2;
    let rationale = "";
    let evidence: string[] = [];
    switch (cr.key) {
      case "header": {
        const n = [c.contact.email, c.contact.phone, c.contact.hasLocation].filter(Boolean).length;
        level = !c.contact.email ? 1 : n === 3 ? (c.contact.hasLinkedIn ? 4 : 3) : 2;
        if (!c.contact.emailLooksProfessional) level = 1;
        rationale = `Header has ${[c.contact.email && "email", c.contact.phone && "phone", c.contact.hasLocation && "city and state", c.contact.hasLinkedIn && "LinkedIn"].filter(Boolean).join(", ") || "no contact details"}.${!c.contact.hasLinkedIn ? " A customized LinkedIn URL would complete it." : ""}`;
        evidence = header;
        break;
      }
      case "format": {
        let n = 3;
        if (!c.dates.consistent) n--;
        if (longRate > 0.25) n--;
        if (c.dates.consistent && longRate === 0 && c.sections.length >= 4) n++;
        level = clamp(n);
        rationale = `${c.dates.consistent ? "Dates use one style" : `Dates mix styles (${c.dates.styles.join(", ")})`}; ${b.longLineIds.length ? `${b.longLineIds.length} bullet${b.longLineIds.length > 1 ? "s run" : " runs"} past two lines, which slows scanning` : "bullets are short enough to scan"}.`;
        evidence = b.longLineIds.slice(0, 3);
        break;
      }
      case "organization": {
        const missing = c.missingSections.length;
        level = missing >= 2 ? 1 : missing === 1 ? 2 : summaryLine ? 3 : c.sections.length >= 5 ? 4 : 3;
        rationale = missing ? `Missing section${missing > 1 ? "s" : ""}: ${c.missingSections.join(", ")}.` : `Clear sections (${c.sections.slice(0, 5).join(", ")})${summaryLine ? ", though the objective statement takes prime space without saying much" : " in a logical order"}.`;
        evidence = summaryLine ? [summaryLine.id] : headingIds.slice(0, 4);
        break;
      }
      case "bullets":
      case "research": {
        if (cr.key === "research") {
          const researchHeading = lines.find((l) => l.kind === "heading" && /research/i.test(l.text));
          const hasOutputs = c.sections.some((s) => /publication|presentation/i.test(s));
          level = !researchHeading ? 1 : hasOutputs ? (b.actionVerbRate >= 0.75 ? 4 : 3) : 2;
          rationale = researchHeading ? `Research section present${hasOutputs ? " with listed outputs (publications or presentations)" : "; outputs such as posters or papers are not listed yet"}.` : "No research section found; a CV for graduate school should lead with research.";
          evidence = researchHeading ? [researchHeading.id] : [];
          break;
        }
        const r = b.actionVerbRate;
        let n = r >= 0.85 ? 4 : r >= 0.65 ? 3 : r >= 0.4 ? 2 : 1;
        if (c.weakPhrases.length >= 3) n--;
        level = clamp(n);
        rationale = `${b.actionVerbLineIds.length} of ${b.count} bullets (${pct(r)}) start with an action verb${c.weakPhrases.length ? `; ${c.weakPhrases.length} weak phrase${c.weakPhrases.length > 1 ? "s" : ""} such as "${c.weakPhrases[0].phrase}"` : ""}.`;
        evidence = [...c.weakPhrases.map((w) => w.lineId), ...b.nonActionLineIds].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
        break;
      }
      case "impact": {
        const q = c.quantification.rate;
        level = q >= 0.6 ? 4 : q >= 0.35 ? 3 : q >= 0.15 ? 2 : 1;
        rationale = `${c.quantification.quantifiedLineIds.length} of ${b.count} bullets (${pct(q)}) include a number, percentage, dollar amount or frequency.`;
        evidence = level >= 3 ? c.quantification.quantifiedLineIds.slice(0, 4) : b.nonActionLineIds.slice(0, 3);
        break;
      }
      case "relevance": {
        if (ctx.postingCoverage) {
          const r = ctx.postingCoverage.required;
          level = r >= 0.7 ? 4 : r >= 0.5 ? 3 : r >= 0.3 ? 2 : 1;
          rationale = `The resume shows evidence for ${pct(r)} of the posting's required qualifications and ${pct(ctx.postingCoverage.preferred)} of the preferred ones.`;
        } else if (ctx.industryCoverage !== undefined) {
          const r = ctx.industryCoverage;
          level = r >= 0.3 ? 4 : r >= 0.18 ? 3 : r >= 0.08 ? 2 : 1;
          rationale = `About ${pct(r)} of the field's keyword list appears in the resume${level <= 2 ? "; the target field isn't clear from the content yet" : ""}.`;
        } else {
          level = summaryLine ? 2 : b.actionVerbRate >= 0.65 && c.quantification.rate >= 0.35 ? 3 : 2;
          rationale = summaryLine ? "The objective is generic, so the resume's target isn't clear." : "Without a target posting or field, relevance is judged on how focused the experience descriptions are.";
        }
        evidence = summaryLine ? [summaryLine.id] : [];
        break;
      }
      case "skills": {
        const sl = skillsLines(lines);
        const items = sl.flatMap((l) => l.text.split(/[,|;]/)).filter((s) => s.trim()).length;
        const comp = ctx.competencyCount ?? 0;
        let n = !sl.length ? 1 : items >= 6 ? 3 : 2;
        if (n === 3 && comp >= 5) n = 4;
        if (softSkills.length) n = Math.min(n, 2);
        level = clamp(n);
        rationale = !sl.length ? "No skills section." : `${items} skills listed${softSkills.length ? ", including unsupported soft-skill claims that are better shown in bullets" : ""}; bullets show evidence for ${comp} of 8 NACE competencies.`;
        evidence = [...softSkills.map((l) => l.id), ...sl.map((l) => l.id)].slice(0, 3);
        break;
      }
      case "mechanics": {
        const fp = b.firstPersonLineIds.length;
        const tense = c.tense.issueLineIds.length;
        level = fp >= 2 ? 1 : fp === 1 ? 2 : tense ? 3 : c.weakPhrases.length < 2 ? 4 : 3;
        rationale = fp ? `First-person pronouns appear on ${fp} line${fp > 1 ? "s" : ""}.` : tense ? `${tense} bullet${tense > 1 ? "s use" : " uses"} present tense for a role that has ended.` : "No first-person pronouns and consistent tense.";
        evidence = [...b.firstPersonLineIds, ...c.tense.issueLineIds].slice(0, 4);
        break;
      }
      case "concision": {
        const p = c.pageEstimate;
        level = c.wordCount < 150 ? 2 : p <= 1.1 && longRate < 0.1 ? 4 : p <= 1.3 && longRate < 0.25 ? 3 : p <= 2 ? 2 : 1;
        if (longRate > 0.3) level = Math.min(level, 1) as 1;
        rationale = `About ${c.wordCount} words (roughly ${p} page${p > 1 ? "s" : ""})${longRate > 0.1 ? `, with ${b.longLineIds.length} long bullet${b.longLineIds.length > 1 ? "s" : ""} that could be cut down` : ""}.`;
        evidence = b.longLineIds.slice(0, 3);
        break;
      }
      case "citations": {
        const cites = lines.filter((l) => /\(\d{4}(,\s*[A-Za-z]+)?\)\./.test(l.text));
        level = cites.length === 0 ? 1 : cites.length >= 2 ? 3 : 2;
        if (cites.length >= 2 && cites.every((l) => /\[(poster|paper|talk)\]|manuscript|in preparation|submitted/i.test(l.text))) level = 4;
        rationale = cites.length ? `${cites.length} entries follow an APA-style author (year) pattern${level === 4 ? " with status labels" : ""}.` : "No formatted citations found.";
        evidence = cites.map((l) => l.id).slice(0, 4);
        break;
      }
      default: {
        level = clamp(1 + b.actionVerbRate * 2 + c.quantification.rate * 1.5);
        rationale = "Scored from overall bullet strength and quantification (no specific heuristic for this criterion in mock mode).";
      }
    }
    results.push({ key: cr.key, level, rationale, evidenceLineIds: evidence });
  }

  const named = results.map((r) => ({ ...r, name: ctx.criteria.find((c) => c.key === r.key)?.name ?? r.key, weight: ctx.criteria.find((c) => c.key === r.key)?.weight ?? 0 }));
  const best = [...named].sort((a, b2) => b2.level - a.level || b2.weight - a.weight)[0];
  const worst = [...named].sort((a, b2) => a.level - b2.level || b2.weight - a.weight).slice(0, 2);
  const overallComment = `Your strongest area is ${best.name.toLowerCase()}. The two changes that would raise your score most are ${worst[0].name.toLowerCase()} and ${worst[1]?.name.toLowerCase() ?? "polish"}: ${worst[0].rationale.replace(/\.$/, "")}. Work through the flagged lines below, starting with the yellow issues.`;
  return { criteria: results, overallComment };
}
