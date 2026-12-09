import "server-only";
import { NextResponse } from "next/server";
import { LlmError } from "@/lib/llm/types";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Map thrown errors to a student-friendly message; never leak stack traces. */
export function handleError(e: unknown) {
  if (e instanceof LlmError) return jsonError(e.userMessage, 502);
  console.error(e);
  const msg = e instanceof Error && e.message.length < 160 && !/prisma|sqlite|ECONN|undefined/i.test(e.message) ? e.message : "Something went wrong on our side. Try again in a moment.";
  return jsonError(msg, 500);
}

/** For admin actions whose own errors are written for staff: report them as 400s, everything else as handleError does. */
export function actionError(e: unknown) {
  if (e instanceof Error && e.constructor === Error && e.message.length < 300) return jsonError(e.message, 400);
  return handleError(e);
}
