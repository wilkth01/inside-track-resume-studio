"use client";

import { useEffect, useRef, useState } from "react";
import { X, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

type Msg = { role: "user" | "assistant"; content: string };

/** "Ask about this review" drawer. Streams answers grounded in the review results and resume text. */
export function ReviewChat({ reviewId, initial, open, onOpenChange, firstIssueLine }: { reviewId: string; initial: Msg[]; open: boolean; onOpenChange: (o: boolean) => void; firstIssueLine?: string }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement;
      setTimeout(() => inputRef.current?.focus(), 30);
    } else returnFocus.current?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onOpenChange(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || streaming) return;
    setError(null);
    setInput("");
    inputRef.current?.focus();
    setMessages((m) => [...m, { role: "user", content: question }, { role: "assistant", content: "" }]);
    setStreaming(true);
    try {
      const res = await fetch(`/api/review/${reviewId}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "We couldn't answer that. Try again in a moment.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: copy[copy.length - 1].content + chunk };
          return copy;
        });
      }
    } catch (e) {
      setMessages((m) => m.slice(0, -1));
      setError(e instanceof Error ? e.message : "We couldn't answer that. Try again in a moment.");
    } finally {
      setStreaming(false);
    }
  }

  const starters = ["What should I fix first?", "Why did I get this score?", "Which keywords am I missing?", ...(firstIssueLine ? [`How do I improve line ${firstIssueLine.slice(1)}?`] : [])];
  const lastDone = !streaming ? messages[messages.length - 1] : undefined;

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[300] flex justify-end">
      <div className="absolute inset-0 bg-navy/40" aria-hidden="true" onClick={() => onOpenChange(false)} />
      <section role="dialog" aria-modal="true" aria-labelledby="chat-h" className="relative flex h-full w-full max-w-[460px] flex-col bg-white shadow-xl fade-in">
        <header className="flex items-center justify-between bg-navy px-5 py-4 text-white">
          <div>
            <h2 id="chat-h" className="m-0 text-lg! text-white!">Ask About This Review</h2>
            <p className="m-0 text-xs text-inverse-muted">Answers use your review results and resume text.</p>
          </div>
          <button type="button" onClick={() => onOpenChange(false)} className="btn btn-inverse btn-sm px-2!" aria-label="Close chat"><X size={18} aria-hidden="true" /></button>
        </header>
        <div ref={listRef} className="flex-1 overflow-y-auto bg-sunken px-5 py-5" aria-live="polite" aria-busy={streaming} aria-relevant="additions text">
          {messages.length === 0 && (
            <div className="bracket-box bg-white p-4 text-sm text-body">
              Ask what to fix first, why a criterion scored the way it did, or how to phrase a line. For a full review, bring this to a Career Design & Development counselor.
            </div>
          )}
          <ul className="m-0 list-none space-y-3 p-0">
            {messages.map((m, i) => (
              <li key={i} className={cn("max-w-[88%] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap", m.role === "user" ? "ml-auto bg-navy text-white" : "border border-line-subtle bg-white text-body")}>
                <span className="sr-only">{m.role === "user" ? "You said: " : "Answer: "}</span>
                {m.content || (streaming && i === messages.length - 1 ? <span className="inline-flex gap-1" aria-label="Writing an answer"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-wu-blue" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-wu-blue [animation-delay:150ms]" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-wu-blue [animation-delay:300ms]" /></span> : null)}
              </li>
            ))}
          </ul>
          {error && <p role="alert" className="field-error mt-3 text-sm!">{error}</p>}
        </div>
        <div className="border-t border-line-subtle bg-white p-4">
          {(messages.length === 0 || lastDone?.role === "assistant") && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {starters.map((s) => <button key={s} type="button" className="tag" onClick={() => ask(s)} disabled={streaming}>{s}</button>)}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); void ask(input); }} className="flex items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">Your question</label>
            <textarea
              id="chat-input"
              ref={inputRef}
              rows={2}
              className="field min-h-0! flex-1 resize-none"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(input); } }}
              placeholder="Ask a question about your review"
              maxLength={1000}
            />
            <Button type="submit" loading={streaming} disabled={!input.trim()} aria-label="Send question"><Send size={18} aria-hidden="true" /></Button>
          </form>
        </div>
      </section>
    </div>
  );
}
