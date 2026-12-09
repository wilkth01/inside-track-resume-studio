import OpenAI from "openai";
import { FAST_TASKS, LlmError, type RawBackend, type TaskName } from "../types";

export function openaiBackend(): RawBackend {
  const main = process.env.LLM_MODEL;
  if (!main) throw new LlmError("LLM_MODEL not set for openai", "OpenAI is selected but LLM_MODEL is not set. Set LLM_MODEL in .env.local.");
  if (!process.env.OPENAI_API_KEY) throw new LlmError("OPENAI_API_KEY missing", "The AI service isn't configured. Ask CDD staff to check the API key.");
  const client = new OpenAI();
  const fast = process.env.LLM_MODEL_FAST || main;
  const model = (task: TaskName) => (FAST_TASKS.includes(task) ? fast : main);
  return {
    name: "openai",
    model,
    async jsonRaw(task, { system, messages, jsonSchema, maxTokens, temperature }) {
      const res = await client.responses.create({
        model: model(task),
        instructions: system,
        input: messages.map((m) => ({ role: m.role, content: m.content })),
        max_output_tokens: maxTokens,
        temperature,
        text: { format: { type: "json_schema", name: task, schema: jsonSchema, strict: false } },
      });
      let value: unknown;
      try {
        value = JSON.parse(res.output_text);
      } catch {
        value = res.output_text;
      }
      return { value, usage: { inputTokens: res.usage?.input_tokens ?? 0, outputTokens: res.usage?.output_tokens ?? 0 } };
    },
    async *streamRaw(task, { system, messages, maxTokens, temperature }) {
      const stream = await client.responses.create({
        model: model(task),
        instructions: system,
        input: messages.map((m) => ({ role: m.role, content: m.content })),
        max_output_tokens: maxTokens,
        temperature,
        stream: true,
      });
      for await (const ev of stream) {
        if (ev.type === "response.output_text.delta") yield { text: ev.delta };
        if (ev.type === "response.completed") yield { usage: { inputTokens: ev.response.usage?.input_tokens ?? 0, outputTokens: ev.response.usage?.output_tokens ?? 0 } };
      }
    },
  };
}
