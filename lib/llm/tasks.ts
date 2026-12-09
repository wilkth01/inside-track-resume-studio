import "server-only";
import { getLlm } from "./index";
import * as parse from "./prompts/parseResume";
import * as posting from "./prompts/analyzePosting";
import * as score from "./prompts/scoreResume";
import * as feedback from "./prompts/lineFeedback";
import * as polish from "./prompts/polishEntry";
import * as coach from "./prompts/coachTurn";
import * as chat from "./prompts/reviewChat";
import * as suggest from "./prompts/suggestKeywords";
import { heuristicParse } from "@/lib/parse/heuristic";
import { newId, aggregateCompetencies, emptyResume, type ResumeData } from "@/lib/resume/types";
import type { ScoreContext } from "./mock/score";
import type { FeedbackContext } from "./mock/feedback";
import type { ChatContext } from "./mock/chat";

export function normalizeParsed(p: parse.ParsedResume): ResumeData {
  const d = emptyResume(p.contact.name);
  d.contact = { ...p.contact };
  d.targetRole = p.targetRole;
  d.summary = p.summary;
  d.education = p.education.map((e) => ({ id: newId("edu"), ...e }));
  d.experience = p.experience.map((e) => ({ id: newId("exp"), ...e, bullets: e.bullets.map((b) => ({ id: newId("b"), ...b })) }));
  d.skills = p.skills;
  const entries = (xs?: string[]) => xs?.map((t) => ({ id: newId("en"), text: t }));
  d.publications = entries(p.publications);
  d.presentations = entries(p.presentations);
  d.teaching = p.teaching?.map((t) => {
    const [text, detail] = t.split(" | ");
    return { id: newId("en"), text, detail };
  });
  d.awards = entries(p.awards);
  d.competencies = aggregateCompetencies(d);
  return d;
}

export async function parseResumeText(text: string): Promise<ResumeData> {
  const guess = heuristicParse(text);
  const parsed = await getLlm().json("parseResume", {
    system: parse.SYSTEM,
    messages: parse.buildMessages(text),
    schema: parse.ParsedResumeSchema,
    maxTokens: 8000,
    context: { text, contact: guess.contact },
  });
  return normalizeParsed(parsed);
}

export async function analyzePosting(text: string) {
  return getLlm().json("analyzePosting", { system: posting.SYSTEM, messages: posting.buildMessages(text), schema: posting.PostingAnalysisSchema, maxTokens: 3000, context: { text } });
}

export async function scoreResume(input: score.ScoreInput & { mock: ScoreContext; contact?: Record<string, string | undefined> }) {
  return getLlm().json("scoreResume", { system: score.SYSTEM, messages: score.buildMessages(input), schema: score.ScoreSchema, maxTokens: 4000, context: { ...input.mock, contact: input.contact } });
}

export async function lineFeedback(input: { numberedText: string; checksSummary: string; postingSummary?: string; mock: FeedbackContext; contact?: Record<string, string | undefined> }) {
  return getLlm().json("lineFeedback", { system: feedback.SYSTEM, messages: feedback.buildMessages(input), schema: feedback.LineFeedbackSchema, maxTokens: 8000, context: { ...input.mock, contact: input.contact } });
}

export async function polishEntry(input: { station: string; title?: string; org?: string; current?: boolean; notes: string; contact?: Record<string, string | undefined> }) {
  return getLlm().json("polishEntry", { system: polish.SYSTEM, messages: polish.buildMessages(input), schema: polish.PolishSchema, maxTokens: 1500, context: input });
}

export async function coachTurn(input: { resume: ResumeData; step: string; history: Array<{ role: "user" | "assistant"; content: string }>; studentMessage: string }) {
  return getLlm().json("coachTurn", { system: coach.SYSTEM, messages: coach.buildMessages(input), schema: coach.CoachTurnSchema, maxTokens: 2000, context: { ...input, contact: input.resume.contact } });
}

export function reviewChatStream(input: { question: string; history: Array<{ role: "user" | "assistant"; content: string }>; numberedText: string; reviewSummary: string; mock: ChatContext; contact?: Record<string, string | undefined> }) {
  return getLlm().stream("reviewChat", {
    system: `${chat.SYSTEM}\n\n${chat.buildContext(input)}`,
    messages: [...input.history.slice(-8), { role: "user", content: input.question }],
    context: { ...input.mock, contact: input.contact },
  });
}

export async function suggestKeywords(candidates: Array<{ term: string; count: number; postings: string[]; industry?: string }>, industries: string[]) {
  return getLlm().json("suggestKeywords", { system: suggest.SYSTEM, messages: suggest.buildMessages({ candidates, industries }), schema: suggest.SuggestKeywordsSchema, maxTokens: 2000, context: { candidates } });
}
