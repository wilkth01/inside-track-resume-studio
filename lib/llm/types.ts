import type { z } from "zod";

export type TaskName =
  | "parseResume"
  | "analyzePosting"
  | "scoreResume"
  | "lineFeedback"
  | "coachTurn"
  | "polishEntry"
  | "reviewChat"
  | "suggestKeywords";

export type Msg = { role: "user" | "assistant"; content: string };
export type Usage = { inputTokens: number; outputTokens: number };

/** Structured context the mock provider reads; real providers only see system + messages. */
export type TaskContext = Record<string, unknown>;

export type JsonArgs<T> = {
  system: string;
  messages: Msg[];
  schema: z.ZodType<T>;
  maxTokens?: number;
  context?: TaskContext;
};
export type StreamArgs = { system: string; messages: Msg[]; context?: TaskContext; maxTokens?: number };

/** The public interface the app uses (BUILD_PLAN §5.1). */
export interface LlmProvider {
  readonly name: "anthropic" | "openai" | "mock";
  json<T>(task: TaskName, args: JsonArgs<T>): Promise<T>;
  stream(task: TaskName, args: StreamArgs): AsyncIterable<string>;
}

/** What each backend implements: one raw structured call and one raw text stream. */
export interface RawBackend {
  readonly name: "anthropic" | "openai" | "mock";
  model(task: TaskName): string;
  jsonRaw(task: TaskName, args: { system: string; messages: Msg[]; jsonSchema: Record<string, unknown>; maxTokens: number; temperature: number; context?: TaskContext }): Promise<{ value: unknown; usage: Usage }>;
  streamRaw(task: TaskName, args: { system: string; messages: Msg[]; maxTokens: number; temperature: number; context?: TaskContext }): AsyncIterable<{ text?: string; usage?: Usage }>;
}

export class LlmError extends Error {
  constructor(message: string, public readonly userMessage = "We couldn't finish that step. Try again in a moment.") {
    super(message);
    this.name = "LlmError";
  }
}

/** Deterministic tasks run at temperature 0; the coach gets a moderate temperature. */
export const TASK_TEMPERATURE: Record<TaskName, number> = {
  parseResume: 0,
  analyzePosting: 0,
  scoreResume: 0,
  lineFeedback: 0,
  coachTurn: 0.6,
  polishEntry: 0.4,
  reviewChat: 0.3,
  suggestKeywords: 0,
};
export const FAST_TASKS: TaskName[] = ["parseResume", "analyzePosting", "suggestKeywords"];
