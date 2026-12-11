/* Fictional demo data (BUILD_PLAN §10). Used by `npm run db:seed` and Admin > Settings > Reset Demo Data. */

import { db } from "../db";
import { ALL_LISTS } from "../seed-data/keywords";
import { RESUME_RUBRIC_V0, RESUME_RUBRIC_V1, CV_RUBRIC_V1, RUBRIC_NOTE, type SeedCriterion } from "../seed-data/rubrics";
import { SEED_STUDENTS } from "../seed-data/students";
import { SEED_POSTINGS } from "../seed-data/postings";
import { SEED_CALIBRATION } from "../seed-data/calibration";
import { heuristicParse } from "../parse/heuristic";
import { mockAnalyzePosting } from "../llm/mock/posting";
import { overallFromLevels, runReview } from "../review/pipeline";
import { STATION_IDS } from "../resume/types";
import { refreshSuggestions } from "../admin/suggestions";
import { withMockLlm } from "../llm";
import { categoryFor } from "../review/categories";

// Small deterministic PRNG so every reset produces the same demo.
let seed = 1821;
function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];

const DAY = 24 * 60 * 60 * 1000;
const WEEKS = 8;
let NOW = Date.now();
let START = NOW - WEEKS * 7 * DAY;
const WORKSHOP_WEEK = 4; // 0-based: the "fall workshop" week; usage climbs after it

/** Wipes every table and writes the demo. Always uses the mock LLM, so it is offline, free and identical each time. */
export function seedAll() {
  seed = 1821;
  NOW = Date.now();
  START = NOW - WEEKS * 7 * DAY;
  return withMockLlm(seedInner);
}

async function seedInner() {
  // wipe (children first)
  await db.suggestionAction.deleteMany();
  await db.reviewChat.deleteMany();
  await db.review.deleteMany();
  await db.sourceDocument.deleteMany();
  await db.coachSession.deleteMany();
  await db.resume.deleteMany();
  await db.usageEvent.deleteMany();
  await db.user.deleteMany();
  await db.rubricCriterion.deleteMany();
  await db.rubric.deleteMany();
  await db.keyword.deleteMany();
  await db.keywordList.deleteMany();
  await db.keywordSuggestion.deleteMany();
  await db.jobPosting.deleteMany();
  await db.calibrationSample.deleteMany();
  await db.llmCall.deleteMany();
  await db.appState.deleteMany();

  // Rubrics
  const mkRubric = async (name: string, version: number, status: string, appliesTo: string, crit: SeedCriterion[], publishedAt: Date | null, changeNote: string) =>
    db.rubric.create({
      data: {
        name, version, status, appliesTo, notes: RUBRIC_NOTE, changeNote, publishedAt, createdBy: "CDD Staff (Demo)",
        criteria: { create: crit.map((c, i) => ({ key: c.key, name: c.name, description: c.description, weight: c.weight, category: categoryFor(c.key), levels: c.levels, order: i })) },
      },
    });
  const v0 = await mkRubric("Resume Rubric", 0, "ARCHIVED", "RESUME", RESUME_RUBRIC_V0, new Date(START - 30 * DAY), "Original checklist-style rubric.");
  await mkRubric("Resume Rubric", 1, "PUBLISHED", "RESUME", RESUME_RUBRIC_V1, new Date(START + WORKSHOP_WEEK * 7 * DAY - 2 * DAY), "Rewrote descriptors with concrete evidence; split results from accomplishment statements; added relevance and concision.");
  await mkRubric("CV Rubric", 1, "PUBLISHED", "CV", CV_RUBRIC_V1, new Date(START - 10 * DAY), "First CV rubric, adapted from the resume rubric with research and citation criteria.");

  // Keyword lists
  for (const l of ALL_LISTS) {
    await db.keywordList.create({
      data: {
        name: l.name, category: l.category, industry: l.industry ?? null,
        keywords: { create: l.keywords.map((k) => ({ term: k.term, synonyms: k.synonyms ?? [], weight: k.weight ?? 1, replacement: k.replacement ?? null })) },
      },
    });
  }
  const lists = await db.keywordList.findMany();
  const industryId = (name: string) => lists.find((l) => l.name === name)?.id ?? null;

  // Postings (admin-saved samples)
  const postings = [];
  for (const p of SEED_POSTINGS) postings.push(await db.jobPosting.create({ data: { title: p.title, org: p.org, text: p.text, analysis: mockAnalyzePosting(p.text), savedByAdmin: true, createdAt: new Date(START - 5 * DAY) } }));
  const postingFor: Record<string, string> = { priya: postings[0].id, terrence: postings[1].id, marcus: postings[2].id, dana: postings[3].id, lena: postings[4].id };

  // Calibration
  for (const c of SEED_CALIBRATION) await db.calibrationSample.create({ data: c });

  // Admin
  await db.user.create({ data: { name: "CDD Staff (Demo)", email: "cdd-staff@demo.widener.edu", role: "ADMIN", isDemo: true, createdAt: new Date(START - 40 * DAY) } });

  // Named demo students: resume + one real (mock) review each
  for (const [i, s] of SEED_STUDENTS.entries()) {
    const created = new Date(START + (1 + i) * 3 * DAY);
    const u = await db.user.create({ data: { name: s.name, email: s.email, classYear: s.classYear, major: s.major, isDemo: true, createdAt: created } });
    const data = heuristicParse(s.resumeText);
    data.industryListId = industryId(s.industry) ?? undefined;
    for (const st of STATION_IDS) data.meta.insideTrack[st] = { status: "empty" };
    const resume = await db.resume.create({ data: { userId: u.id, title: `${s.name.split(" ")[0]}'s Resume`, data, templateId: s.template, pathway: "UPLOAD", createdAt: created, updatedAt: created } });
    const at = new Date(NOW - (8 - i) * DAY);
    const postingId = postingFor[s.key];
    await runReview({
      userId: u.id, text: s.resumeText, resumeId: resume.id, createdAt: at, skipEvents: true,
      reviewType: postingId ? "POSTING" : "RUBRIC_KEYWORDS", postingId, industryListId: postingId ? null : industryId(s.industry), docType: s.key === "dana" ? "CV" : "RESUME",
    });
    await db.usageEvent.createMany({
      data: [
        { userId: u.id, type: "session_start", payload: {}, createdAt: at },
        { userId: u.id, type: "path_selected", payload: { path: "review" }, createdAt: at },
        { userId: u.id, type: "review_started", payload: { reviewType: postingId ? "POSTING" : "RUBRIC_KEYWORDS" }, createdAt: at },
        { userId: u.id, type: "review_completed", payload: { reviewType: postingId ? "POSTING" : "RUBRIC_KEYWORDS" }, createdAt: at },
      ],
    });
  }

  // Background usage: ~60 fictional students over 8 weeks
  const FIRST = ["Avery", "Brianna", "Caleb", "Destiny", "Elijah", "Fatima", "Gabriel", "Hannah", "Isaiah", "Jasmine", "Kevin", "Layla", "Malik", "Nadia", "Omar", "Paige", "Quinn", "Rosa", "Santiago", "Tiana", "Umar", "Valeria", "Wesley", "Ximena", "Yusuf", "Zoe", "Andre", "Bethany", "Carlos", "Dominique"];
  const LAST = ["Abbott", "Brennan", "Castillo", "Donovan", "Esposito", "Fischer", "Greene", "Huang", "Ibarra", "Jenkins", "Kaplan", "Lombardi", "Mensah", "Nguyen", "Okafor", "Pereira", "Quigley", "Russo", "Sullivan", "Tran", "Underwood", "Vasquez", "Walsh", "Yamamoto", "Zielinski"];
  const MAJORS: Array<[string, string]> = [["Nursing", "Nursing & Health"], ["Business Administration", "Business & Finance"], ["Mechanical Engineering", "Engineering"], ["Computer Science", "Computer Science & IT"], ["Psychology", "Psychology & Social Sciences"], ["Education", "Education"], ["Communication Studies", "Communications & Media"], ["Criminal Justice", "Criminal Justice"], ["Hospitality Management", "Hospitality & Tourism"], ["Biology", "Natural Sciences"], ["Undeclared", "Hospitality & Tourism"]];
  const YEARS = ["2027", "2028", "2029", "2030"];
  const TEMPLATES = ["basic", "basic", "basic", "professional", "professional", "creative", "academic"];
  const PATHWAYS = ["COACH", "INSIDE_TRACK", "INSIDE_TRACK", "FORM", "FORM"];
  const usedEmails = new Set<string>();

  const perturb = (text: string, quality: number) =>
    text
      .split("\n")
      .map((l) => {
        if (!/^\s*•/.test(l)) return l;
        let t = l;
        if (rand() > quality) t = t.replace(/\d[\d,.]*\+?%?/g, "").replace(/\$\s*M?/g, "").replace(/\s{2,}/g, " ");
        if (rand() > quality + 0.25) t = t.replace(/^(\s*•\s*)([A-Z][a-z]+)/, (_m, b, w) => `${b}Responsible for ${w.toLowerCase().replace(/ed$/, "ing")}`);
        return t;
      })
      .join("\n");

  for (let n = 0; n < 60; n++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    let email = `${first[0].toLowerCase()}${last.toLowerCase()}@demo.widener.edu`;
    let k = 2;
    while (usedEmails.has(email)) email = `${first[0].toLowerCase()}${last.toLowerCase()}${k++}@demo.widener.edu`;
    usedEmails.add(email);
    const [major, industry] = pick(MAJORS);
    // more students join after the workshop week
    const joinWeek = rand() < 0.4 ? Math.floor(rand() * WORKSHOP_WEEK) : WORKSHOP_WEEK + Math.floor(rand() * (WEEKS - WORKSHOP_WEEK));
    const joinAt = START + joinWeek * 7 * DAY + Math.floor(rand() * 6 * DAY) + 9 * 3600 * 1000;
    const u = await db.user.create({ data: { name: `${first} ${last}`, email, major, classYear: pick(YEARS), isDemo: true, createdAt: new Date(joinAt) } });
    const sessions = 1 + Math.floor(rand() * (joinWeek >= WORKSHOP_WEEK ? 4 : 2));
    for (let si = 0; si < sessions; si++) {
      const at = Math.min(NOW - 3600 * 1000, joinAt + si * (2 + Math.floor(rand() * 6)) * DAY);
      const ev = (type: string, payload: object = {}, offsetMin = 0) => ({ userId: u.id, type, payload, createdAt: new Date(at + offsetMin * 60000) });
      const events = [ev("session_start")];
      const week = Math.floor((at - START) / (7 * DAY));
      const quality = week >= WORKSHOP_WEEK ? 0.7 : 0.45;
      if (rand() < 0.55) {
        // review
        events.push(ev("path_selected", { path: "review" }, 1));
        const base = pick(SEED_STUDENTS);
        const typeRoll = rand();
        const reviewType = typeRoll < 0.4 ? "RUBRIC" : typeRoll < 0.75 ? "RUBRIC_KEYWORDS" : "POSTING";
        const review = await runReview({
          userId: u.id, text: perturb(base.resumeText, quality), createdAt: new Date(at + 3 * 60000), skipEvents: true,
          reviewType, industryListId: reviewType === "RUBRIC_KEYWORDS" ? industryId(industry) : null, postingId: reviewType === "POSTING" ? pick(postings).id : null,
          // reviews before the new rubric was published used v0
        });
        // Demo shaping (BUILD_PLAN §10): Results & Quantification is the weakest criterion across the cohort.
        {
          const cs = (review.criterionScores as Array<{ key: string; level: number; weight: number }>).map((c) => (c.key === "impact" ? { ...c, level: Math.max(1, c.level - 1 - (rand() < 0.5 ? 1 : 0)) } : c));
          review.overallScore = overallFromLevels(cs);
          await db.review.update({ where: { id: review.id }, data: { criterionScores: cs, overallScore: review.overallScore } });
        }
        if (at < START + WORKSHOP_WEEK * 7 * DAY - 2 * DAY) await db.review.update({ where: { id: review.id }, data: { rubricVersionId: v0.id, overallScore: Math.max(20, review.overallScore - 4 - Math.floor(rand() * 6)) } });
        events.push(ev("review_started", { reviewType }, 2), ev("review_completed", { reviewId: review.id, reviewType, overallScore: review.overallScore }, 3));
        const fb = (review.lineFeedback as Array<{ id: string; lineId: string; severity: string }>).filter((f) => f.severity !== "strength");
        for (const f of fb.slice(0, Math.floor(rand() * 5))) {
          const action = rand() < 0.62 ? "ACCEPTED" : rand() < 0.6 ? "DISMISSED" : "EDITED";
          await db.suggestionAction.create({ data: { reviewId: review.id, lineId: f.lineId, action, createdAt: new Date(at + 6 * 60000) } });
          events.push(ev("suggestion_action", { reviewId: review.id, lineId: f.lineId, action }, 6));
        }
        if (rand() < 0.35) events.push(ev("review_chat_message", { reviewId: review.id }, 8));
      } else {
        // build
        events.push(ev("path_selected", { path: "build" }, 1));
        const pathway = pick(PATHWAYS);
        events.push(ev("build_pathway_selected", { pathway }, 2));
        if (pathway === "INSIDE_TRACK") {
          const reach = 2 + Math.floor(rand() * rand() * 11);
          STATION_IDS.slice(0, reach).forEach((st, i) => events.push(ev("inside_track_station_completed", { station: st }, 3 + i * 2)));
        }
        if (pathway === "COACH") for (let m = 0; m < 4 + Math.floor(rand() * 12); m++) events.push(ev("coach_message", {}, 3 + m));
        const base = pick(SEED_STUDENTS);
        const data = heuristicParse(base.resumeText);
        data.contact = { name: u.name, email: u.email };
        const template = pick(TEMPLATES);
        await db.resume.create({ data: { userId: u.id, title: "Demo resume", data, templateId: template, pathway, createdAt: new Date(at), updatedAt: new Date(at + 20 * 60000) } });
        events.push(ev("template_selected", { templateId: template }, 25));
        if (rand() < 0.7) events.push(ev(rand() < 0.65 ? "export_docx" : "export_pdf", { templateId: template }, 27));
      }
      await db.usageEvent.createMany({ data: events.filter((e) => e.createdAt.getTime() <= NOW) });
    }
  }

  // Illustrative LLM call history so Settings has realistic numbers. Labelled provider "seeded-example" and shown as such.
  const tasks = ["parseResume", "analyzePosting", "scoreResume", "lineFeedback", "coachTurn", "polishEntry", "reviewChat"];
  for (let i = 0; i < 40; i++) {
    const task = pick(tasks);
    const fast = task === "parseResume" || task === "analyzePosting";
    await db.llmCall.create({ data: { task, provider: "seeded-example", model: fast ? "claude-haiku-5-5" : "claude-sonnet-5-5", inputTokens: 1500 + Math.floor(rand() * 3000), outputTokens: 300 + Math.floor(rand() * 1500), latencyMs: 1200 + Math.floor(rand() * 5000), ok: rand() > 0.03, createdAt: new Date(START + rand() * WEEKS * 7 * DAY) } });
  }
  // Fill the keyword suggestion queue from the sample postings so Admin > Keywords is not empty.
  await refreshSuggestions();
  await db.appState.create({ data: { key: "lastSeededAt", value: new Date().toISOString() } });
}
