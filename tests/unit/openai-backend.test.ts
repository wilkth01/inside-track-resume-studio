import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { openaiBackend } from "@/lib/llm/providers/openai";
import { LlmError } from "@/lib/llm/types";

// A stand-in for the OpenAI Responses API, so the backend's request shape and fallbacks are tested offline.
type Handler = (body: Record<string, unknown>) => { status: number; json: unknown };
let handler: Handler;
const bodies: Array<Record<string, unknown>> = [];
let server: Server;

const ok = (text: string) => ({
  status: 200,
  json: {
    id: "resp_1", object: "response", created_at: 0, status: "completed", model: "gpt-6-luna",
    output: [{ type: "message", id: "msg_1", role: "assistant", status: "completed", content: [{ type: "output_text", text, annotations: [] }] }],
    usage: { input_tokens: 120, output_tokens: 30, total_tokens: 150 },
  },
});

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw || "{}");
      bodies.push(body);
      const { status, json } = handler(body);
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(json));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.OPENAI_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  process.env.OPENAI_API_KEY = "sk-test";
  process.env.LLM_MODEL = "gpt-6-luna";
});
afterAll(() => server.close());
beforeEach(() => {
  bodies.length = 0;
  delete process.env.OPENAI_REASONING_EFFORT;
});

const args = { system: "sys", messages: [{ role: "user" as const, content: "hi" }], jsonSchema: { type: "object" }, maxTokens: 500, temperature: 0 };

describe("openai backend", () => {
  it("sends reasoning effort none and no temperature, and parses JSON output", async () => {
    handler = () => ok('{"a":1}');
    const res = await openaiBackend().jsonRaw("scoreResume", args);
    expect(res.value).toEqual({ a: 1 });
    expect(res.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
    expect(bodies[0].reasoning).toEqual({ effort: "none" });
    expect(bodies[0]).not.toHaveProperty("temperature");
    expect(bodies[0].model).toBe("gpt-6-luna");
  });

  it("retries once without reasoning when the model rejects it, then stops sending it", async () => {
    handler = (b) => (b.reasoning ? { status: 400, json: { error: { message: "Unsupported value: 'reasoning.effort' does not support 'none' with this model.", type: "invalid_request_error" } } } : ok('{"b":2}'));
    const backend = openaiBackend();
    expect((await backend.jsonRaw("scoreResume", args)).value).toEqual({ b: 2 });
    expect(bodies).toHaveLength(2);
    await backend.jsonRaw("scoreResume", args);
    expect(bodies).toHaveLength(3);
    expect(bodies[2]).not.toHaveProperty("reasoning");
  });

  it("leaves reasoning out when OPENAI_REASONING_EFFORT=off", async () => {
    process.env.OPENAI_REASONING_EFFORT = "off";
    handler = () => ok("{}");
    await openaiBackend().jsonRaw("scoreResume", args);
    expect(bodies[0]).not.toHaveProperty("reasoning");
  });

  it("turns a bad key into a plain message for staff", async () => {
    handler = () => ({ status: 401, json: { error: { message: "Incorrect API key provided", type: "invalid_request_error" } } });
    const err = await openaiBackend().jsonRaw("scoreResume", args).catch((e) => e);
    expect(err).toBeInstanceOf(LlmError);
    expect((err as LlmError).userMessage).toMatch(/API key/);
  });
});
