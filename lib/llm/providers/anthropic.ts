import Anthropic from "@anthropic-ai/sdk";
import { FAST_TASKS, LlmError, type RawBackend, type TaskName } from "../types";

export function anthropicBackend(): RawBackend {
  if (!process.env.ANTHROPIC_API_KEY) throw new LlmError("ANTHROPIC_API_KEY missing", "The AI service isn't configured. Ask CDD staff to check the API key.");
  const client = new Anthropic();
  const main = process.env.LLM_MODEL || "claude-sonnet-5-5";
  const fast = process.env.LLM_MODEL_FAST || "claude-haiku-5-5";
  const model = (task: TaskName) => (FAST_TASKS.includes(task) ? fast : main);
  // Note: current Claude models reject non-default sampling parameters, so temperature is not sent.
  // Consistency for scoring comes from low effort, a fixed prompt and schema-constrained output.
  const effort = (task: TaskName) => (task === "coachTurn" || task === "reviewChat" || task === "polishEntry" ? "low" : "medium");
  return {
    name: "anthropic",
    model,
    async jsonRaw(task, { system, messages, jsonSchema, maxTokens }) {
      const res = await client.messages.create({
        model: model(task),
        max_tokens: maxTokens,
        system,
        messages,
        output_config: { effort: effort(task), format: { type: "json_schema", schema: jsonSchema } },
      });
      if (res.stop_reason === "refusal") throw new LlmError("refusal", "The AI service declined this request. Try rephrasing, or talk with a counselor.");
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      let value: unknown;
      try {
        value = JSON.parse(text);
      } catch {
        value = text;
      }
      return { value, usage: { inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens } };
    },
    async *streamRaw(task, { system, messages, maxTokens }) {
      const stream = client.messages.stream({ model: model(task), max_tokens: maxTokens, system, messages, output_config: { effort: "low" } });
      for await (const ev of stream) {
        if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield { text: ev.delta.text };
      }
      const final = await stream.finalMessage();
      yield { usage: { inputTokens: final.usage.input_tokens, outputTokens: final.usage.output_tokens } };
    },
  };
}
