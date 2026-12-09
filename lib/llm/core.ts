/** Provider-independent wrapper: schema validation with one retry, redaction, and call logging. */
import { z } from "zod";
import { LlmError, TASK_TEMPERATURE, type JsonArgs, type LlmProvider, type RawBackend, type StreamArgs, type TaskName, type Usage } from "./types";
import { redact, restore, restoreDeep, type KnownContact, type RedactionMap } from "./redact";

export type CallLog = { task: TaskName; provider: string; model: string; inputTokens: number; outputTokens: number; latencyMs: number; ok: boolean };
export type Logger = (c: CallLog) => Promise<void> | void;

function toJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const js = z.toJSONSchema(schema, { target: "draft-2020-12", unrepresentable: "any" }) as Record<string, unknown>;
  delete js.$schema;
  return js;
}

export function makeProvider(backend: RawBackend, log: Logger, opts: { redactFor?: (args: { context?: Record<string, unknown> }) => KnownContact | null } = {}): LlmProvider {
  const shouldRedact = backend.name !== "mock";
  const prep = (system: string, messages: JsonArgs<unknown>["messages"], context?: Record<string, unknown>) => {
    if (!shouldRedact) return { system, messages, map: [] as RedactionMap };
    const known = opts.redactFor?.({ context }) ?? (context?.contact as KnownContact | undefined) ?? {};
    const map: RedactionMap = [];
    const sys = redact(system, known, map).text;
    const msgs = messages.map((m) => ({ ...m, content: redact(m.content, known, map).text }));
    return { system: sys, messages: msgs, map };
  };

  return {
    name: backend.name,
    async json<T>(task: TaskName, args: JsonArgs<T>): Promise<T> {
      const jsonSchema = toJsonSchema(args.schema as z.ZodType);
      const { system, messages, map } = prep(args.system, args.messages, args.context);
      let convo = messages;
      let lastErr = "";
      for (let attempt = 0; attempt < 2; attempt++) {
        const t0 = Date.now();
        let usage: Usage = { inputTokens: 0, outputTokens: 0 };
        try {
          const res = await backend.jsonRaw(task, { system, messages: convo, jsonSchema, maxTokens: args.maxTokens ?? 4096, temperature: TASK_TEMPERATURE[task], context: args.context });
          usage = res.usage;
          const parsed = args.schema.safeParse(res.value);
          await log({ task, provider: backend.name, model: backend.model(task), ...usage, latencyMs: Date.now() - t0, ok: parsed.success });
          if (parsed.success) return restoreDeep(parsed.data, map);
          lastErr = z.prettifyError(parsed.error);
          convo = [
            ...messages,
            { role: "assistant", content: typeof res.value === "string" ? res.value : JSON.stringify(res.value) },
            { role: "user", content: `Your reply did not match the required schema:\n${lastErr}\nReply again with valid JSON that matches the schema exactly.` },
          ];
        } catch (e) {
          await log({ task, provider: backend.name, model: backend.model(task), ...usage, latencyMs: Date.now() - t0, ok: false });
          if (e instanceof LlmError) throw e;
          lastErr = e instanceof Error ? e.message : String(e);
        }
      }
      throw new LlmError(`${task} failed after retry: ${lastErr}`);
    },
    async *stream(task: TaskName, args: StreamArgs): AsyncIterable<string> {
      const { system, messages, map } = prep(args.system, args.messages, args.context);
      const t0 = Date.now();
      let usage: Usage = { inputTokens: 0, outputTokens: 0 };
      let ok = true;
      // Tokens can be split across chunks; hold back a small tail so restore() sees whole tokens.
      let pending = "";
      try {
        for await (const chunk of backend.streamRaw(task, { system, messages, maxTokens: args.maxTokens ?? 1500, temperature: TASK_TEMPERATURE[task], context: args.context })) {
          if (chunk.usage) usage = chunk.usage;
          if (!chunk.text) continue;
          pending += chunk.text;
          const open = pending.lastIndexOf("[[");
          const safeEnd = open >= 0 && pending.indexOf("]]", open) < 0 ? open : pending.length;
          const out = pending.slice(0, safeEnd);
          pending = pending.slice(safeEnd);
          if (out) yield map.length ? restore(out, map) : out;
        }
        if (pending) yield map.length ? restore(pending, map) : pending;
      } catch (e) {
        ok = false;
        throw e instanceof LlmError ? e : new LlmError(String(e));
      } finally {
        await log({ task, provider: backend.name, model: backend.model(task), ...usage, latencyMs: Date.now() - t0, ok });
      }
    },
  };
}
