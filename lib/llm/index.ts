import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { db } from "@/lib/db";
import { makeProvider } from "./core";
import { mockBackend } from "./mock";
import { anthropicBackend } from "./providers/anthropic";
import { openaiBackend } from "./providers/openai";
import { LlmError, type LlmProvider, type RawBackend } from "./types";

export type ProviderName = "mock" | "anthropic" | "openai";

const forceMock = new AsyncLocalStorage<true>();
/** Runs fn with the mock provider whatever LLM_PROVIDER says (demo seeding must never spend tokens). */
export function withMockLlm<T>(fn: () => Promise<T>): Promise<T> {
  return forceMock.run(true, fn);
}

export function providerName(): ProviderName {
  if (forceMock.getStore()) return "mock";
  const p = (process.env.LLM_PROVIDER || "mock").toLowerCase();
  return p === "anthropic" || p === "openai" ? p : "mock";
}

let cached: { key: string; provider: LlmProvider } | null = null;

export function getLlm(): LlmProvider {
  const name = providerName();
  const key = `${name}:${process.env.LLM_MODEL ?? ""}:${process.env.LLM_MODEL_FAST ?? ""}`;
  if (cached?.key === key) return cached.provider;
  let backend: RawBackend;
  if (name === "anthropic") backend = anthropicBackend();
  else if (name === "openai") backend = openaiBackend();
  else backend = mockBackend();
  const provider = makeProvider(backend, async (c) => {
    try {
      await db.llmCall.create({ data: c });
    } catch {
      /* logging must never break a request */
    }
  });
  cached = { key, provider };
  return provider;
}

export function llmStatus() {
  const name = providerName();
  const status = { provider: name, model: "mock", fastModel: "mock", keyPresent: false, error: null as string | null };
  if (name === "anthropic") {
    status.model = process.env.LLM_MODEL || "claude-sonnet-5-5";
    status.fastModel = process.env.LLM_MODEL_FAST || "claude-haiku-5-5";
    status.keyPresent = !!process.env.ANTHROPIC_API_KEY;
    if (!status.keyPresent) status.error = "ANTHROPIC_API_KEY is missing.";
  } else if (name === "openai") {
    status.model = process.env.LLM_MODEL || "(not set)";
    status.fastModel = process.env.LLM_MODEL_FAST || status.model;
    status.keyPresent = !!process.env.OPENAI_API_KEY;
    if (!process.env.LLM_MODEL) status.error = "LLM_MODEL must be set when LLM_PROVIDER=openai.";
    else if (!status.keyPresent) status.error = "OPENAI_API_KEY is missing.";
  } else {
    status.keyPresent = true;
  }
  return status;
}

export { LlmError };
