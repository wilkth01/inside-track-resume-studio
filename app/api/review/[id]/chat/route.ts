import { z } from "zod";
import { db } from "@/lib/db";
import { loadReviewFor } from "@/lib/review/access";
import { chatInputs } from "@/lib/review/summary";
import { numbered } from "@/lib/review/pipeline";
import { toLines } from "@/lib/resume/lines";
import { heuristicParse } from "@/lib/parse/heuristic";
import { reviewChatStream } from "@/lib/llm/tasks";
import { logEvent } from "@/lib/usage";
import { jsonError, handleError } from "@/lib/api";
import { LlmError } from "@/lib/llm/types";

type ChatMsg = { role: "user" | "assistant"; content: string };
const Body = z.object({ question: z.string().trim().min(1).max(1000) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const review = await loadReviewFor(id);
    if (!review) return jsonError("We couldn't find that review.", 404);
    const b = Body.safeParse(await req.json());
    if (!b.success) return jsonError("Type a question first.");
    const question = b.data.question;
    const chat = review.chats[0] ?? (await db.reviewChat.create({ data: { reviewId: id, messages: [] } }));
    const history = (chat.messages as ChatMsg[]) ?? [];
    const text = review.workingText ?? review.sourceText;
    const { reviewSummary, mock } = chatInputs(review, question);
    const iter = reviewChatStream({ question, history, numberedText: numbered(toLines(text)), reviewSummary, mock, contact: heuristicParse(text).contact });
    await logEvent(review.userId, "review_chat_message", { reviewId: id });
    const enc = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let answer = "";
        try {
          for await (const chunk of iter) {
            answer += chunk;
            controller.enqueue(enc.encode(chunk));
          }
        } catch (e) {
          const msg = e instanceof LlmError ? e.userMessage : "We couldn't finish that answer. Try asking again.";
          answer += (answer ? "\n\n" : "") + msg;
          controller.enqueue(enc.encode((answer === msg ? "" : "\n\n") + msg));
        }
        await db.reviewChat.update({ where: { id: chat.id }, data: { messages: [...history, { role: "user", content: question }, { role: "assistant", content: answer }] } });
        controller.close();
      },
    });
    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
  } catch (e) {
    return handleError(e);
  }
}
