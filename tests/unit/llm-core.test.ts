import { describe, it, expect } from "vitest";
import { z } from "zod";
import { makeProvider, type CallLog } from "@/lib/llm/core";
import { LlmError, type RawBackend } from "@/lib/llm/types";
import { mockBackend } from "@/lib/llm/mock";
import { ScoreSchema } from "@/lib/llm/prompts/scoreResume";
import { LineFeedbackSchema } from "@/lib/llm/prompts/lineFeedback";
import { CoachTurnSchema } from "@/lib/llm/prompts/coachTurn";
import { PolishSchema } from "@/lib/llm/prompts/polishEntry";
import { PostingAnalysisSchema } from "@/lib/llm/prompts/analyzePosting";
import { ParsedResumeSchema } from "@/lib/llm/prompts/parseResume";
import { SEED_STUDENTS } from "@/lib/seed-data/students";
import { SEED_POSTINGS } from "@/lib/seed-data/postings";
import { emptyResume } from "@/lib/resume/types";

function fakeBackend(replies: unknown[], name: RawBackend["name"] = "anthropic"): RawBackend & { calls: Array<{ messages: Array<{ role: string; content: string }>; system: string }> } {
  const calls: Array<{ messages: Array<{ role: string; content: string }>; system: string }> = [];
  return {
    name,
    calls,
    model: () => "fake-model",
    async jsonRaw(_t, args) {
      calls.push({ messages: args.messages, system: args.system });
      const v = replies.shift();
      if (v instanceof Error) throw v;
      return { value: v, usage: { inputTokens: 10, outputTokens: 5 } };
    },
    async *streamRaw() {
      yield { text: "Hello [[NA" };
      yield { text: "ME]], here" };
      yield { usage: { inputTokens: 3, outputTokens: 4 } };
    },
  };
}
const Schema = z.object({ answer: z.string(), n: z.number() });

describe("schema validation and retry", () => {
  it("returns validated data on the first try and logs the call", async () => {
    const logs: CallLog[] = [];
    const p = makeProvider(fakeBackend([{ answer: "ok", n: 1 }]), (c) => void logs.push(c));
    await expect(p.json("scoreResume", { system: "s", messages: [{ role: "user", content: "q" }], schema: Schema })).resolves.toEqual({ answer: "ok", n: 1 });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ task: "scoreResume", ok: true, inputTokens: 10, outputTokens: 5 });
  });
  it("retries once with the validation error appended", async () => {
    const be = fakeBackend([{ answer: "ok" }, { answer: "fixed", n: 2 }]);
    const logs: CallLog[] = [];
    const p = makeProvider(be, (c) => void logs.push(c));
    await expect(p.json("scoreResume", { system: "s", messages: [{ role: "user", content: "q" }], schema: Schema })).resolves.toEqual({ answer: "fixed", n: 2 });
    expect(be.calls).toHaveLength(2);
    const retry = be.calls[1].messages;
    expect(retry[retry.length - 1].content).toMatch(/did not match the required schema/);
    expect(retry[retry.length - 1].content).toMatch(/n/);
    expect(logs.map((l) => l.ok)).toEqual([false, true]);
  });
  it("throws a graceful LlmError after a second failure", async () => {
    const p = makeProvider(fakeBackend([{ bad: 1 }, "not json"]), () => {});
    const err = await p.json("scoreResume", { system: "s", messages: [{ role: "user", content: "q" }], schema: Schema }).catch((e) => e);
    expect(err).toBeInstanceOf(LlmError);
    expect((err as LlmError).userMessage).toMatch(/try again/i);
  });
  it("redacts contact details before a real provider sees them and restores output", async () => {
    const be = fakeBackend([{ answer: "Thanks [[NAME]]", n: 1 }]);
    const p = makeProvider(be, () => {});
    const out = await p.json("scoreResume", { system: "Resume of Jordan Ellis", messages: [{ role: "user", content: "Email jellis@demo.widener.edu" }], schema: Schema, context: { contact: { name: "Jordan Ellis" } } });
    expect(be.calls[0].system).not.toContain("Jordan Ellis");
    expect(be.calls[0].messages[0].content).not.toContain("jellis@");
    expect(out.answer).toBe("Thanks Jordan Ellis");
  });
  it("restores tokens split across stream chunks", async () => {
    const p = makeProvider(fakeBackend([]), () => {});
    let s = "";
    for await (const chunk of p.stream("reviewChat", { system: "Jordan Ellis", messages: [{ role: "user", content: "hi" }], context: { contact: { name: "Jordan Ellis" } } })) s += chunk;
    expect(s).toBe("Hello Jordan Ellis, here");
  });
});

describe("mock provider fixtures validate against every task schema", () => {
  const p = makeProvider(mockBackend({ delayMs: 0 }), () => {});
  it("parseResume", async () => {
    for (const s of SEED_STUDENTS) {
      const r = await p.json("parseResume", { system: "", messages: [], schema: ParsedResumeSchema, context: { text: s.resumeText } });
      expect(r.contact.name).toBe(s.name);
      expect(r.experience.length).toBeGreaterThan(0);
    }
  });
  it("analyzePosting", async () => {
    for (const post of SEED_POSTINGS) {
      const r = await p.json("analyzePosting", { system: "", messages: [], schema: PostingAnalysisSchema, context: { text: post.text } });
      expect(r.requiredSkills.length).toBeGreaterThan(2);
      expect(r.org).toBe(post.org);
    }
  });
  it("polishEntry never invents numbers", async () => {
    const r = await p.json("polishEntry", { system: "", messages: [], schema: PolishSchema, context: { notes: "I helped customers find shoes and I restocked the floor. I trained new hires.", current: false } });
    expect(r.bullets.length).toBeGreaterThanOrEqual(2);
    for (const b of r.bullets) expect(b.text).not.toMatch(/\d/);
    expect(r.bullets.map((b) => b.text).join(" ")).toMatch(/Helped|Restocked|Trained/);
  });
  it("coachTurn starts a conversation", async () => {
    const r = await p.json("coachTurn", { system: "", messages: [], schema: CoachTurnSchema, context: { resume: emptyResume(), step: "start", history: [], studentMessage: "" } });
    expect(r.nextStep).toBe("name:name");
    expect(r.reply).toMatch(/name/i);
  });
  it("score and line feedback schemas accept mock output shapes", () => {
    expect(ScoreSchema.safeParse({ criteria: [{ key: "x", level: 3, rationale: "r", evidenceLineIds: [] }], overallComment: "c" }).success).toBe(true);
    expect(LineFeedbackSchema.safeParse({ items: [{ lineId: "L1", severity: "issue", category: "c", comment: "c", competencies: ["teamwork"] }] }).success).toBe(true);
    expect(LineFeedbackSchema.safeParse({ items: [{ lineId: "L1", severity: "bad", category: "c", comment: "c", competencies: [] }] }).success).toBe(false);
  });
});
