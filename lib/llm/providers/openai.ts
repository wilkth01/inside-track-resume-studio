import OpenAI from "openai";
import { FAST_TASKS, LlmError, type RawBackend, type TaskName } from "../types";

/**
 * OpenAI backend (Responses API).
 * - temperature is not sent: GPT-5 and GPT-6 models reject it unless reasoning is off, and scoring
 *   consistency comes from the fixed prompt and the JSON schema instead.
 * - Reasoning effort comes from OPENAI_REASONING_EFFORT (default "none", the cheapest and fastest;
 *   gpt-6-luna, gpt-6-sol and gpt-6.1-terra accept it). Set it to "low" for models that don't,
 *   or to "off" to leave the parameter out entirely.
 * - If the API rejects the reasoning setting, the call is retried once without it.
 */
type Effort = "none" | "minimal" | "low" | "medium" | "high";

function effortSetting(): Effort | null {
  const v = (process.env.OPENAI_REASONING_EFFORT || "none").trim().toLowerCase();
  if (v === "off") return null;
  return (["none", "minimal", "low", "medium", "high"] as const).includes(v as Effort) ? (v as Effort) : "none";
}

function isReasoningParamError(err: unknown): boolean {
  if (!(err instanceof OpenAI.APIError) || err.status !== 400) return false;
  return /reasoning|effort/i.test(err.message);
}

function friendly(err: unknown): never {
  if (err instanceof LlmError) throw err;
  if (err instanceof OpenAI.APIError) {
    if (err.status === 401) throw new LlmError(`openai 401: ${err.message}`, "The AI service rejected the API key. Ask Tom to check OPENAI_API_KEY.");
    if (err.status === 429) throw new LlmError(`openai 429: ${err.message}`, "The AI service is busy or the monthly spending limit was reached. Try again later, or ask Tom.");
    if (err.status === 404) throw new LlmError(`openai 404: ${err.message}`, "The AI model setting is wrong. Ask Tom to check LLM_MODEL.");
  }
  throw err;
}

export function openaiBackend(): RawBackend {
  const main = process.env.LLM_MODEL;
  if (!main) throw new LlmError("LLM_MODEL not set for openai", "OpenAI is selected but LLM_MODEL is not set. Set LLM_MODEL in .env.local.");
  if (!process.env.OPENAI_API_KEY) throw new LlmError("OPENAI_API_KEY missing", "The AI service isn't configured. Ask CDD staff to check the API key.");
  const client = new OpenAI({ maxRetries: 2, timeout: 120_000 });
  const fast = process.env.LLM_MODEL_FAST || main;
  const model = (task: TaskName) => (FAST_TASKS.includes(task) ? fast : main);
  // Remembers, per model, that the reasoning setting was rejected, so later calls skip it.
  const noReasoning = new Set<string>();
  const reasoningFor = (m: string) => {
    const e = effortSetting();
    return e && !noReasoning.has(m) ? { reasoning: { effort: e } } : {};
  };

  async function withReasoningFallback<T>(m: string, call: (extra: object) => Promise<T>): Promise<T> {
    try {
      return await call(reasoningFor(m));
    } catch (err) {
      if (Object.keys(reasoningFor(m)).length && isReasoningParamError(err)) {
        noReasoning.add(m);
        try {
          return await call({});
        } catch (err2) {
          friendly(err2);
        }
      }
      friendly(err);
    }
  }

  return {
    name: "openai",
    model,
    async jsonRaw(task, { system, messages, jsonSchema, maxTokens }) {
      const m = model(task);
      const res = await withReasoningFallback(m, (extra) =>
        client.responses.create({
          model: m,
          instructions: system,
          input: messages.map((msg) => ({ role: msg.role, content: msg.content })),
          max_output_tokens: maxTokens,
          text: { format: { type: "json_schema", name: task, schema: jsonSchema, strict: false } },
          ...extra,
        }),
      );
      if (res.status === "incomplete") {
        throw new LlmError(`openai incomplete: ${res.incomplete_details?.reason ?? "unknown"}`, "The AI response was cut off. Try again, or try a shorter resume.");
      }
      let value: unknown;
      try {
        value = JSON.parse(res.output_text);
      } catch {
        value = res.output_text;
      }
      return { value, usage: { inputTokens: res.usage?.input_tokens ?? 0, outputTokens: res.usage?.output_tokens ?? 0 } };
    },
    async *streamRaw(task, { system, messages, maxTokens }) {
      const m = model(task);
      const stream = await withReasoningFallback(m, (extra) =>
        client.responses.create({
          model: m,
          instructions: system,
          input: messages.map((msg) => ({ role: msg.role, content: msg.content })),
          max_output_tokens: maxTokens,
          stream: true,
          ...extra,
        }),
      );
      for await (const ev of stream) {
        if (ev.type === "response.output_text.delta") yield { text: ev.delta };
        if (ev.type === "response.completed" || ev.type === "response.incomplete") {
          yield { usage: { inputTokens: ev.response.usage?.input_tokens ?? 0, outputTokens: ev.response.usage?.output_tokens ?? 0 } };
        }
      }
    },
  };
}
