"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, ClipboardPaste, FolderOpen, Check, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TrackProgress } from "@/components/ui/Track";
import { NumberedPreview } from "./NumberedPreview";
import { ProcessingTrack } from "./ProcessingTrack";
import { cn } from "@/lib/cn";

type Source = "upload" | "paste" | "saved";
type ReviewType = "RUBRIC" | "RUBRIC_KEYWORDS" | "POSTING";

const TYPES: Array<{ id: ReviewType; title: string; body: string; frame: string }> = [
  { id: "RUBRIC", title: "Rubric Review", body: "Scored against Career Design & Development's published rubric, with line-by-line feedback.", frame: "frame-blue" },
  { id: "RUBRIC_KEYWORDS", title: "Rubric + Keywords", body: "The rubric review plus a keyword check for the field you're aiming at.", frame: "frame-yellow" },
  { id: "POSTING", title: "Match a Job Posting", body: "Paste a posting or pick a sample. See which requirements your resume already shows.", frame: "frame-navy" },
];

export function ReviewStart({
  resumes,
  lists,
  postings,
  initialResumeId,
}: {
  resumes: Array<{ id: string; title: string; updated: string }>;
  lists: Array<{ id: string; name: string }>;
  postings: Array<{ id: string; title: string; org: string }>;
  initialResumeId?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(initialResumeId ? 1 : 0);
  const [source, setSource] = useState<Source>(initialResumeId ? "saved" : "upload");
  const [text, setText] = useState("");
  const [filename, setFilename] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | undefined>(initialResumeId ?? resumes[0]?.id);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewType, setReviewType] = useState<ReviewType>("RUBRIC");
  const [docType, setDocType] = useState<"RESUME" | "CV">("RESUME");
  const [industryListId, setIndustryListId] = useState("");
  const [postingMode, setPostingMode] = useState<"sample" | "paste">("sample");
  const [postingId, setPostingId] = useState(postings[0]?.id ?? "");
  const [postingText, setPostingText] = useState("");
  const [stage, setStage] = useState(-1);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus();
  }, [step]);

  const hasText = text.trim().length >= 40;
  const canContinue = source === "saved" ? !!savedId : hasText;

  async function upload(file: File) {
    setError(null);
    if (file.size > 5 * 1024 * 1024) return setError("That file is larger than 5 MB. Try a smaller file, or paste your text.");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "We couldn't read that file. Try a PDF or Word document, or paste your text.");
      setText(json.text);
      setFilename(json.filename);
      setDocumentId(json.documentId ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't read that file. Try a PDF or Word document, or paste your text.");
    } finally {
      setUploading(false);
    }
  }

  async function start() {
    setError(null);
    if (reviewType === "RUBRIC_KEYWORDS" && !industryListId) return setError("Choose a field for the keyword check.");
    if (reviewType === "POSTING" && postingMode === "paste" && postingText.trim().length < 80) return setError("Paste the full job posting so we can find its requirements.");
    setStep(2);
    setStage(0);
    const began = Date.now();
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, 3)), 650);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: source === "saved" ? undefined : text,
          resumeId: source === "saved" ? savedId : undefined,
          documentId: source === "upload" ? documentId : null,
          reviewType,
          docType,
          industryListId: reviewType === "RUBRIC_KEYWORDS" ? industryListId : null,
          postingId: reviewType === "POSTING" && postingMode === "sample" ? postingId : null,
          postingText: reviewType === "POSTING" && postingMode === "paste" ? postingText : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "We couldn't finish the review. Try again in a moment.");
      const wait = Math.max(0, 2400 - (Date.now() - began));
      await new Promise((r) => setTimeout(r, wait));
      clearInterval(timer);
      setStage(4);
      await new Promise((r) => setTimeout(r, 350));
      router.push(`/review/${json.id}`);
    } catch (e) {
      clearInterval(timer);
      setStage(-1);
      setStep(1);
      setError(e instanceof Error ? e.message : "We couldn't finish the review. Try again in a moment.");
    }
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <TrackProgress steps={["Add Your Resume", "Choose a Review", "Get Feedback"]} current={step} label="Review steps" className="mb-10" />

      {step === 0 && (
        <section aria-labelledby="add-h">
          <h2 id="add-h" ref={headingRef} tabIndex={-1} className="mb-5 outline-none">Add Your Resume</h2>
          <div role="tablist" aria-label="How to add your resume" className="mb-0 flex flex-wrap gap-0 border-b-2 border-line">
            {([
              ["upload", "Upload a File", FileUp],
              ["paste", "Paste Text", ClipboardPaste],
              ...(resumes.length ? [["saved", "Use a Saved Resume", FolderOpen] as const] : []),
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                role="tab"
                id={`tab-${id}`}
                aria-selected={source === id}
                aria-controls={`panel-${id}`}
                onClick={() => { setSource(id); setError(null); }}
                className={cn(
                  "-mb-[2px] flex min-h-11 cursor-pointer items-center gap-2 border-0 border-b-4 bg-transparent px-4 py-2 text-sm font-semibold",
                  source === id ? "border-wu-yellow text-heading" : "border-transparent text-secondary hover:text-heading",
                )}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <div className="bg-white p-6 shadow-sm" role="tabpanel" id={`panel-${source}`} aria-labelledby={`tab-${source}`}>
            {source === "upload" && (
              <div>
                <label
                  htmlFor="resume-file"
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) void upload(f); }}
                  className={cn("bracket-box flex cursor-pointer flex-col items-center gap-3 px-6 py-10 text-center transition-colors", dragging && "bg-blue-50")}
                >
                  <FileText size={36} className="text-wu-blue" aria-hidden="true" />
                  <span className="text-lg font-semibold text-heading">{uploading ? "Reading your file..." : filename ? `Read ${filename}` : "Drag your resume here, or choose a file"}</span>
                  <span className="text-sm text-secondary">PDF, Word (.docx) or plain text, up to 5 MB</span>
                  <span className="btn btn-secondary btn-sm mt-1" aria-hidden="true">Choose a File</span>
                </label>
                <input id="resume-file" type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
              </div>
            )}
            {source === "paste" && (
              <div>
                <label className="field-label" htmlFor="resume-text">Resume Text</label>
                <textarea id="resume-text" className="field min-h-[280px] font-mono text-sm!" value={text} onChange={(e) => { setText(e.target.value); setFilename(null); }} placeholder={"Paste your whole resume here, from your name to your last section."} />
                <p className="field-tip">Keep one bullet per line. We&apos;ll number the lines so feedback can point to them.</p>
              </div>
            )}
            {source === "saved" && (
              <fieldset className="m-0 border-0 p-0">
                <legend className="field-label">Your Saved Resumes</legend>
                <div className="grid gap-2">
                  {resumes.map((r) => (
                    <label key={r.id} className={cn("choice flex cursor-pointer items-center gap-3 border-2 px-4 py-3", savedId === r.id ? "border-navy bg-blue-50" : "border-line-subtle")}>
                      <input type="radio" name="saved" value={r.id} checked={savedId === r.id} onChange={() => setSavedId(r.id)} className="h-4 w-4 accent-[var(--wu-dark-blue)]" />
                      <span className="font-semibold text-heading">{r.title}</span>
                      <span className="ml-auto text-xs text-secondary">Updated {new Date(r.updated).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {error && <p role="alert" className="field-error mt-4 text-sm!">{error}</p>}
          </div>

          {source !== "saved" && hasText && (
            <div className="mt-8 fade-in">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="m-0">Check How We Read It</h3>
                  <p className="m-0 mt-1 text-sm text-secondary">Each line gets a number so feedback can point to it. If something looks off, fix the text before you continue.</p>
                </div>
                {source === "upload" && <Button variant="ghost" size="sm" onClick={() => setSource("paste")}>Fix the Text</Button>}
              </div>
              <NumberedPreview text={text} className="max-h-[420px] overflow-auto" />
            </div>
          )}

          <div className="mt-8 flex justify-end">
            <Button disabled={!canContinue || uploading} onClick={() => { setError(null); setStep(1); }}>
              Continue to Review Type
            </Button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section aria-labelledby="type-h">
          <h2 id="type-h" ref={headingRef} tabIndex={-1} className="mb-5 outline-none">Choose a Review</h2>
          <fieldset className="m-0 border-0 p-0">
            <legend className="sr-only">Review type</legend>
            <div className="grid gap-5 md:grid-cols-3">
              {TYPES.map((t) => {
                const on = reviewType === t.id;
                return (
                  <label key={t.id} className={cn(t.frame, "choice relative flex cursor-pointer flex-col gap-2 p-5 transition-shadow", on ? "shadow-lg" : "opacity-90 hover:opacity-100")}>
                    <input type="radio" name="reviewType" value={t.id} checked={on} onChange={() => setReviewType(t.id)} className="sr-only" />
                    <span className={cn("absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full border-2", on ? "border-navy bg-navy" : "border-neutral-400 bg-white")} aria-hidden="true">
                      {on && <Check size={16} color="white" strokeWidth={3} />}
                    </span>
                    <span className="pr-8 font-headline text-xl font-extrabold text-heading">{t.title}</span>
                    <span className="text-sm text-body">{t.body}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-8 grid gap-6 bg-white p-6 shadow-sm md:grid-cols-2">
            <fieldset className="m-0 border-0 p-0">
              <legend className="field-label">Document Type</legend>
              <div className="inline-flex border-2 border-navy" role="presentation">
                {(["RESUME", "CV"] as const).map((d) => (
                  <label key={d} className={cn("choice flex min-h-11 cursor-pointer items-center px-5 text-sm font-semibold", docType === d ? "bg-navy text-white" : "bg-white text-heading")}>
                    <input type="radio" name="docType" className="sr-only" checked={docType === d} onChange={() => setDocType(d)} />
                    {d === "RESUME" ? "Resume" : "Academic CV"}
                  </label>
                ))}
              </div>
              <p className="field-tip">Pick Academic CV for graduate school, research or teaching applications. It uses the CV rubric.</p>
            </fieldset>

            {reviewType === "RUBRIC_KEYWORDS" && (
              <div>
                <label htmlFor="industry" className="field-label">Your Field</label>
                <select id="industry" className="field" value={industryListId} onChange={(e) => setIndustryListId(e.target.value)} aria-invalid={!!error && !industryListId}>
                  <option value="">Choose a field</option>
                  {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                <p className="field-tip">The NACE competency list always applies on top of the field list.</p>
              </div>
            )}

            {reviewType === "POSTING" && (
              <div className="md:col-span-2">
                <fieldset className="m-0 mb-4 border-0 p-0">
                  <legend className="field-label">Job Posting</legend>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2"><input type="radio" name="pm" checked={postingMode === "sample"} onChange={() => setPostingMode("sample")} className="h-4 w-4 accent-[var(--wu-dark-blue)]" /> Pick a sample posting</label>
                    <label className="flex items-center gap-2"><input type="radio" name="pm" checked={postingMode === "paste"} onChange={() => setPostingMode("paste")} className="h-4 w-4 accent-[var(--wu-dark-blue)]" /> Paste a posting</label>
                  </div>
                </fieldset>
                {postingMode === "sample" ? (
                  <>
                    <label htmlFor="posting" className="sr-only">Sample posting</label>
                    <select id="posting" className="field" value={postingId} onChange={(e) => setPostingId(e.target.value)}>
                      {postings.map((p) => <option key={p.id} value={p.id}>{p.title}, {p.org}</option>)}
                    </select>
                    <p className="field-tip">Sample postings are fictional and saved by Career Design & Development staff.</p>
                  </>
                ) : (
                  <>
                    <label htmlFor="posting-text" className="sr-only">Posting text</label>
                    <textarea id="posting-text" className="field min-h-[180px]" value={postingText} onChange={(e) => setPostingText(e.target.value)} placeholder="Paste the full posting, including the qualifications." />
                  </>
                )}
              </div>
            )}
          </div>

          {error && <p role="alert" className="field-error mt-4 text-sm!">{error}</p>}
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <Button variant="ghost" onClick={() => { setError(null); setStep(0); }}>Back to Your Resume</Button>
            <Button onClick={start}>Start My Review</Button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section aria-labelledby="proc-h" className="bg-white px-6 py-12 shadow-sm">
          <h2 id="proc-h" ref={headingRef} tabIndex={-1} className="mb-2 text-center outline-none">Reviewing Your Resume</h2>
          <p className="mb-10 text-center text-secondary">This usually takes a few seconds.</p>
          <ProcessingTrack stage={stage} />
        </section>
      )}
    </div>
  );
}
