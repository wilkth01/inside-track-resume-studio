"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FileText, FileUp, ClipboardPaste, MessagesSquare, Route, ListChecks, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TrackProgress } from "@/components/ui/Track";
import type { Draft } from "./useDraft";
import { EXPERIENCE_KIND_LABELS } from "@/lib/resume/types";
import { cn } from "@/lib/cn";

const PATHWAYS = [
  { href: "/build/coach", title: "Coach Me Through It", guidance: "Full guidance", time: "About 20 minutes", body: "Answer questions one at a time. We'll help you see the skills in what you've done.", frame: "frame-blue", Icon: MessagesSquare },
  { href: "/build/inside-track", title: "Take the Inside Track", guidance: "Partial guidance", time: "About 15 minutes", body: "Move station by station through your Widener experience, with help when you want it.", frame: "frame-yellow", Icon: Route },
  { href: "/build/form", title: "I'll Fill It In", guidance: "Low guidance", time: "About 10 minutes", body: "A quick form with tips beside each field.", frame: "frame-navy", Icon: ListChecks },
] as const;

export function BuildStart({ chosen, current }: { chosen: Draft | null; current: Draft | null }) {
  const [draft, setDraft] = useState<Draft | null>(chosen);
  const [stage, setStage] = useState<"ask" | "upload" | "confirm" | "path">(chosen ? "confirm" : "ask");
  const [mode, setMode] = useState<"upload" | "paste">("upload");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (chosen) void fetch(`/api/resume/${chosen.id}/select`, { method: "POST" });
  }, [chosen]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus();
  }, [stage]);

  async function create(fromText?: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fromText ? { text: fromText } : {}) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDraft(json);
      setStage(fromText ? "confirm" : "path");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "We couldn't start your resume. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      await create(json.text);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "We couldn't read that file. Try a PDF or Word document, or paste your text.");
      setBusy(false);
    }
  }

  const step = stage === "ask" || stage === "upload" ? 0 : stage === "confirm" ? 1 : 2;
  return (
    <div className="mx-auto max-w-[1040px]">
      <TrackProgress steps={["Start Point", "Check the Details", "Pick Your Pathway"]} current={step} label="Build steps" className="mx-auto mb-10 max-w-[760px]" />

      {stage === "ask" && (
        <section aria-labelledby="ask-h">
          {current && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-4 border-wu-blue bg-white p-5 shadow-sm">
              <div>
                <p className="label-caps m-0 text-secondary">In Progress</p>
                <p className="m-0 mt-1 text-lg font-semibold text-heading">{current.title}</p>
              </div>
              <Button onClick={() => { setDraft(current); setStage("path"); }}>Continue This Resume</Button>
            </div>
          )}
          <h2 id="ask-h" ref={heading} tabIndex={-1} className="mb-5 outline-none">Do You Have a Resume Already?</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <button type="button" onClick={() => setStage("upload")} className="frame-blue card-interactive flex cursor-pointer flex-col items-start gap-2 p-6 text-left">
              <FileText size={28} className="text-wu-blue" aria-hidden="true" />
              <span className="font-headline text-xl font-extrabold text-heading">Yes, Start From Mine</span>
              <span className="text-body">Upload or paste it. We&apos;ll fill in what we can, and you&apos;ll check it.</span>
            </button>
            <button type="button" onClick={() => void create()} disabled={busy} className="frame-yellow card-interactive flex cursor-pointer flex-col items-start gap-2 p-6 text-left">
              <ArrowRight size={28} className="text-navy" aria-hidden="true" />
              <span className="font-headline text-xl font-extrabold text-heading">No, Start Fresh</span>
              <span className="text-body">Begin with a blank resume. Every pathway helps you fill it in.</span>
            </button>
          </div>
          {error && <p role="alert" className="field-error mt-4 text-sm!">{error}</p>}
        </section>
      )}

      {stage === "upload" && (
        <section aria-labelledby="up-h" className="mx-auto max-w-[760px]">
          <h2 id="up-h" ref={heading} tabIndex={-1} className="mb-5 outline-none">Add Your Resume</h2>
          <div className="mb-0 flex border-b-2 border-line" role="tablist" aria-label="How to add your resume">
            {([["upload", "Upload a File", FileUp], ["paste", "Paste Text", ClipboardPaste]] as const).map(([id, label, Icon]) => (
              <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={cn("-mb-[2px] flex min-h-11 cursor-pointer items-center gap-2 border-0 border-b-4 bg-transparent px-4 text-sm font-semibold", mode === id ? "border-wu-yellow text-heading" : "border-transparent text-secondary")}>
                <Icon size={18} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          <div className="bg-white p-6 shadow-sm" role="tabpanel">
            {mode === "upload" ? (
              <>
                <label htmlFor="build-file" className="bracket-box flex cursor-pointer flex-col items-center gap-2 px-6 py-10 text-center">
                  <FileText size={36} className="text-wu-blue" aria-hidden="true" />
                  <span className="text-lg font-semibold text-heading">{busy ? "Reading your resume..." : "Choose a PDF, Word or text file"}</span>
                  <span className="text-sm text-secondary">Up to 5 MB</span>
                </label>
                <input id="build-file" type="file" className="sr-only" accept=".pdf,.docx,.txt" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
              </>
            ) : (
              <>
                <label htmlFor="build-text" className="field-label">Resume Text</label>
                <textarea id="build-text" className="field min-h-[260px]" value={text} onChange={(e) => setText(e.target.value)} />
                <Button className="mt-3" loading={busy} disabled={text.trim().length < 40} onClick={() => void create(text)}>Read My Resume</Button>
              </>
            )}
            {error && <p role="alert" className="field-error mt-4 text-sm!">{error}</p>}
          </div>
          <Button variant="ghost" className="mt-6" onClick={() => setStage("ask")}>Back</Button>
        </section>
      )}

      {stage === "confirm" && draft && (
        <section aria-labelledby="conf-h" className="mx-auto max-w-[760px]">
          <h2 id="conf-h" ref={heading} tabIndex={-1} className="mb-2 outline-none">Here&apos;s What We Found</h2>
          <p className="mb-5 text-secondary">Give it a quick look. You can fix anything in the next step, in whichever pathway you choose.</p>
          <dl className="m-0 grid gap-0 bg-white shadow-sm">
            {[
              ["Name", draft.data.contact.name || "Not found"],
              ["Contact", [draft.data.contact.email, draft.data.contact.phone, draft.data.contact.location].filter(Boolean).join(" · ") || "Not found"],
              ["Education", draft.data.education.map((e) => [e.school, e.degree].filter(Boolean).join(", ")).join("; ") || "None yet"],
              ["Experience", draft.data.experience.length ? draft.data.experience.map((e) => `${e.title || "Role"}, ${e.org || "Organization"} (${EXPERIENCE_KIND_LABELS[e.kind]}, ${e.bullets.length} bullet${e.bullets.length === 1 ? "" : "s"})`).join("; ") : "None yet"],
              ["Skills", [...draft.data.skills.technical, ...draft.data.skills.languages, ...draft.data.skills.certifications, ...draft.data.skills.other].join(", ") || "None yet"],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 border-b border-line-subtle px-5 py-3 last:border-0 sm:grid-cols-[140px_1fr]">
                <dt className="text-sm font-semibold text-heading">{k}</dt>
                <dd className={cn("m-0 text-sm", /^(Not found|None yet)$/.test(v) ? "text-secondary italic" : "text-body")}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex justify-end"><Button onClick={() => setStage("path")}>Looks Right, Pick a Pathway</Button></div>
        </section>
      )}

      {stage === "path" && draft && (
        <section aria-labelledby="path-h">
          <h2 id="path-h" ref={heading} tabIndex={-1} className="mb-2 outline-none">How Much Guidance Do You Want?</h2>
          <p className="mb-6 text-secondary">All three pathways edit the same resume, so you can switch whenever you like.</p>
          <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
            {PATHWAYS.map(({ href, title, guidance, time, body, frame, Icon }) => (
              <li key={href}>
                <Link href={href} className={cn(frame, "card-interactive flex h-full flex-col gap-3 p-6 text-body no-underline")}>
                  <Icon size={30} className="text-wu-blue" aria-hidden="true" />
                  <span className="label-caps text-secondary">{guidance}</span>
                  <span className="font-headline text-2xl font-extrabold text-heading">{title}</span>
                  <span className="flex-1 text-[15px]">{body}</span>
                  <span className="flex items-center gap-1.5 text-sm text-secondary"><Clock size={16} aria-hidden="true" /> {time}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-secondary">Already happy with the content? <Link href="/build/finish">Go straight to templates and downloads</Link>.</p>
        </section>
      )}
    </div>
  );
}
