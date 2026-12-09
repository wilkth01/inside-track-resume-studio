/** Mock backend: deterministic, offline fixtures for every task, computed from the task context. */
import type { RawBackend, TaskContext, TaskName } from "../types";
import { heuristicParse } from "@/lib/parse/heuristic";
import { mockScore, type ScoreContext } from "./score";
import { mockLineFeedback, type FeedbackContext } from "./feedback";
import { mockAnalyzePosting } from "./posting";
import { mockPolish } from "./polish";
import { mockCoachTurn } from "./coach";
import { mockChatAnswer, type ChatContext } from "./chat";
import { mockSuggest } from "./suggest";
import type { ResumeData } from "@/lib/resume/types";

const approxTokens = (s: string) => Math.ceil(s.length / 4);

function toParsedShape(d: ResumeData) {
  return {
    contact: d.contact,
    summary: d.summary,
    education: d.education.map(({ id: _id, ...e }) => e),
    experience: d.experience.map(({ id: _id, bullets, ...e }) => ({ ...e, bullets: bullets.map(({ id: _b, ...b }) => b) })),
    skills: d.skills,
    publications: d.publications?.map((e) => e.text),
    presentations: d.presentations?.map((e) => e.text),
    teaching: d.teaching?.map((e) => [e.text, e.detail].filter(Boolean).join(" | ")),
    awards: d.awards?.map((e) => e.text),
  };
}

function run(task: TaskName, ctx: TaskContext): unknown {
  switch (task) {
    case "parseResume":
      return toParsedShape(heuristicParse(String(ctx.text ?? "")));
    case "analyzePosting":
      return mockAnalyzePosting(String(ctx.text ?? ""));
    case "scoreResume":
      return mockScore(ctx as unknown as ScoreContext);
    case "lineFeedback":
      return mockLineFeedback(ctx as unknown as FeedbackContext);
    case "polishEntry":
      return mockPolish(ctx as unknown as { notes: string; current?: boolean; title?: string });
    case "coachTurn":
      return mockCoachTurn(ctx as unknown as Parameters<typeof mockCoachTurn>[0]);
    case "suggestKeywords":
      return mockSuggest((ctx.candidates ?? []) as Parameters<typeof mockSuggest>[0]);
    case "reviewChat":
      return mockChatAnswer(ctx as unknown as ChatContext);
  }
}

export function mockBackend(opts: { delayMs?: number } = {}): RawBackend {
  const delay = opts.delayMs ?? Number(process.env.MOCK_STREAM_DELAY_MS ?? 18);
  return {
    name: "mock",
    model: () => "mock",
    async jsonRaw(task, { system, messages, context }) {
      const value = run(task, context ?? {});
      return { value, usage: { inputTokens: approxTokens(system + messages.map((m) => m.content).join("")), outputTokens: approxTokens(JSON.stringify(value)) } };
    },
    async *streamRaw(task, { system, messages, context }) {
      const text = String(run(task, context ?? {}));
      const parts = text.split(/(\s+)/);
      for (const p of parts) {
        if (!p) continue;
        if (delay) await new Promise((r) => setTimeout(r, delay));
        yield { text: p };
      }
      yield { usage: { inputTokens: approxTokens(system + messages.map((m) => m.content).join("")), outputTokens: approxTokens(text) } };
    },
  };
}
