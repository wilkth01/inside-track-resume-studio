"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Check, PencilLine, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BuildShell } from "./BuildShell";
import { useDraft, type Draft } from "./useDraft";
import { COMPETENCIES, COMPETENCY_LABELS, competencyCounts } from "@/lib/resume/types";
import { RAIL, railIndex, type CoachMsg, type Proposal } from "@/lib/coach/types";
import { cn } from "@/lib/cn";

/** Mini Inside Track rail: the 12 stations as small nodes on a track line. */
function CoachRail({ step }: { step: string }) {
  const cur = railIndex(step);
  return (
    <nav aria-label="Inside Track progress" className="bg-white px-4 pt-4 pb-3 shadow-sm">
      <p className="m-0 mb-3 text-sm text-body">
        <span className="font-semibold text-heading">{cur >= RAIL.length ? "All stations visited" : `Station ${cur + 1} of ${RAIL.length}: ${RAIL[cur].label}`}</span>
      </p>
      <ol className="relative m-0 flex list-none justify-between p-0">
        <span aria-hidden="true" className="absolute top-[7px] right-[7px] left-[7px] h-[3px] bg-neutral-200" />
        <span aria-hidden="true" className="absolute top-[7px] left-[7px] h-[3px] bg-navy transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `calc((100% - 14px) * ${Math.min(cur, RAIL.length - 1) / (RAIL.length - 1)})` }} />
        {RAIL.map((r, i) => {
          const state = i < cur ? "done" : i === cur ? "current" : "upcoming";
          return (
            <li key={r.id} className="relative z-10 flex flex-col items-center" aria-current={state === "current" ? "step" : undefined}>
              <span
                className={cn("block h-[17px] w-[17px] rounded-full", state === "upcoming" && "border-2 border-neutral-400 bg-white")}
                style={state === "done" ? { background: "var(--wu-dark-blue)" } : state === "current" ? { background: "var(--wu-dark-blue)", boxShadow: "0 0 0 3px var(--wu-yellow), 0 0 0 4px var(--wu-dark-blue)" } : undefined}
                title={r.label}
              />
              <span className="sr-only">{r.label} ({state})</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ProposalCard({ p, onDecide, busy }: { p: Proposal; onDecide: (status: "added" | "rejected", text?: string) => void; busy: boolean }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(p.text);
  if (p.status) {
    return (
      <div className={cn("mt-2 border-l-4 bg-white px-3 py-2 text-sm", p.status === "added" ? "border-wu-blue" : "border-neutral-300 text-secondary")}>
        <span className="font-semibold">{p.status === "added" ? "Added: " : "Skipped: "}</span>{p.text}
      </div>
    );
  }
  return (
    <div className="mt-2 border-2 border-navy bg-white p-3">
      <p className="label-caps m-0 mb-1 text-secondary">Proposed Bullet</p>
      {editing ? (
        <>
          <label className="sr-only" htmlFor={`prop-${p.text.slice(0, 12)}`}>Edit the proposed bullet</label>
          <textarea id={`prop-${p.text.slice(0, 12)}`} className="field min-h-[72px]" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        </>
      ) : (
        <p className="m-0 text-[15px] text-heading">{p.text}</p>
      )}
      {p.competencies.length > 0 && (
        <p className="m-0 mt-2 flex flex-wrap gap-1">{p.competencies.map((c) => <span key={c} className="tag tag-navy">{COMPETENCY_LABELS[c]}</span>)}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" loading={busy} onClick={() => onDecide("added", editing ? text : undefined)} disabled={!text.trim()}><Check size={16} aria-hidden="true" /> {editing ? "Add My Version" : "Add to Resume"}</Button>
        {!editing && <Button size="sm" variant="secondary" onClick={() => setEditing(true)}><PencilLine size={16} aria-hidden="true" /> Edit</Button>}
        <Button size="sm" variant="ghost" onClick={() => onDecide("rejected")}><X size={16} aria-hidden="true" /> Not Quite</Button>
      </div>
    </div>
  );
}

export function CoachView({ initial, initialMessages, initialStep }: { initial: Draft; initialMessages: CoachMsg[]; initialStep: string }) {
  const router = useRouter();
  const { draft, flush, save, replaceLocal } = useDraft(initial, { pathway: "COACH" });
  const [messages, setMessages] = useState<CoachMsg[]>(initialMessages);
  const [step, setStep] = useState(initialStep);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const counts = useMemo(() => competencyCounts(draft.data), [draft.data]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  async function send(text: string) {
    if (busy) return;
    setBusy("send");
    setError(null);
    const message = text.trim();
    if (message) setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    try {
      await flush();
      const res = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resumeId: draft.id, message }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setMessages(json.messages);
      setStep(json.step);
      replaceLocal(json.data);
    } catch (e) {
      if (message) { setMessages((m) => m.slice(0, -1)); setInput(message); }
      setError(e instanceof Error && e.message ? e.message : "The coach didn't answer. Try sending that again.");
    } finally {
      setBusy(null);
      inputRef.current?.focus();
    }
  }

  async function decide(mi: number, pi: number, status: "added" | "rejected", text?: string) {
    setBusy(`p${mi}-${pi}`);
    setError(null);
    try {
      await flush();
      const res = await fetch("/api/coach/proposal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resumeId: draft.id, messageIndex: mi, proposalIndex: pi, status, text }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setMessages(json.messages);
      replaceLocal(json.data);
      if (status === "added") setPulse((p) => p + 1);
      else { setInput("That's not quite right: "); inputRef.current?.focus(); }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That didn't save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    if (messages.length === 0) {
      const t = setTimeout(() => void send(""), 0);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [messages]);

  const last = messages[messages.length - 1];
  const done = step === "done";

  return (
    <BuildShell draft={draft} save={save} flush={flush} pathway="COACH" title="Coach Me Through It">
      <div className="flex flex-col gap-3">
        <CoachRail step={step} />
        <section aria-label="Conversation with your coach" className="flex flex-col bg-white shadow-sm">
          <div ref={listRef} className="h-[min(46vh,520px)] overflow-y-auto px-4 py-5 md:px-6" aria-live="polite" aria-busy={busy === "send"}>
            <ol className="m-0 flex list-none flex-col gap-4 p-0">
              {messages.map((m, mi) => (
                <li key={mi} className={cn("fade-in", m.role === "user" ? "ml-auto max-w-[80%]" : "max-w-[92%]")}>
                  {m.role === "user" ? (
                    <div className="bg-blue-100 px-4 py-2.5 text-[15px] text-heading"><span className="sr-only">You: </span>{m.content}</div>
                  ) : (
                    <div>
                      <div className="border-l-4 border-navy bg-sunken px-4 py-3 text-[15px] leading-relaxed text-body"><span className="sr-only">Coach: </span>{m.content}</div>
                      {m.proposals?.map((p, pi) => <ProposalCard key={pi} p={p} busy={busy === `p${mi}-${pi}`} onDecide={(s, t) => void decide(mi, pi, s, t)} />)}
                    </div>
                  )}
                </li>
              ))}
              {busy === "send" && (
                <li className="max-w-[92%]"><div className="border-l-4 border-navy bg-sunken px-4 py-3"><span className="track-loader-dots inline-flex gap-1" aria-label="Coach is typing"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-wu-blue" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-wu-blue [animation-delay:150ms]" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-wu-blue [animation-delay:300ms]" /></span></div></li>
              )}
            </ol>
          </div>
          <div className="border-t border-line-subtle p-3 md:p-4">
            {last?.role === "assistant" && last.quickReplies?.length && !busy ? (
              <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Quick replies">
                {last.quickReplies.map((q) => (
                  <button key={q} type="button" className="tag" onClick={() => (q === "Choose a Template" ? void flush().then(() => router.push(`/build/finish?id=${draft.id}`)) : void send(q))}>{q}</button>
                ))}
              </div>
            ) : null}
            {done && <Button className="mb-3" onClick={async () => { await flush(); router.push(`/build/finish?id=${draft.id}`); }}>Choose a Template</Button>}
            {error && <p role="alert" className="field-error mb-2 text-sm!">{error}</p>}
            <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="flex items-end gap-2">
              <label htmlFor="coach-input" className="sr-only">Your answer</label>
              <textarea
                id="coach-input"
                ref={inputRef}
                rows={2}
                className="field min-h-0! flex-1 resize-none"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
                placeholder="Type your answer"
                maxLength={2000}
              />
              <Button type="submit" loading={busy === "send"} disabled={!input.trim()} aria-label="Send answer"><Send size={18} aria-hidden="true" /></Button>
            </form>
          </div>
        </section>

        <section aria-labelledby="tray-h" className="sticky bottom-0 z-20 border-t-4 border-wu-yellow bg-white px-4 py-3 shadow-lg">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id="tray-h" className="m-0 flex items-center gap-2 text-base!">
              Skills Shown
              <span key={pulse} className={cn("inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-navy px-1.5 text-xs text-white", pulse > 0 && "tray-pulse")} aria-label={`${total} confirmed`}>{total}</span>
            </h2>
            {total === 0 ? (
              <p className="m-0 text-sm text-secondary">Skills appear here as you add bullets.</p>
            ) : (
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {COMPETENCIES.filter((c) => counts[c] > 0).map((c) => (
                  <li key={c} className="tag tag-navy fade-in">{COMPETENCY_LABELS[c]} <span className="ml-1 font-bold text-wu-yellow">{counts[c]}</span></li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </BuildShell>
  );
}
