"use client";

import { scoreBand } from "@/lib/review/band";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Download, FilePenLine, RefreshCw, MessageSquare, ChevronLeft, ChevronRight, Undo2, Check } from "lucide-react";
import type { CriterionScore, KeywordReport, StoredFeedback } from "@/lib/review/pipeline";
import type { ResumeLine } from "@/lib/resume/lines";
import { AI_SCORING_NOTE, COUNSELOR_BOOKING_URL } from "@/lib/config";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { CompetencyTags, DiffText, LevelMeter, Marker, SEVERITY_LABEL, WithPlaceholders, type Severity } from "./parts";
import { ReviewChat } from "./ReviewChat";
import { OriginalDocument } from "./OriginalDocument";
import type { DocLayout } from "@/lib/review/docLayout";
import { CATEGORY_INFO, categoryFor, type CategoryScore } from "@/lib/review/categories";

export type ResultsData = {
  id: string;
  createdAt: string;
  reviewType: "RUBRIC" | "RUBRIC_KEYWORDS" | "POSTING";
  overallScore: number;
  overallComment: string;
  rubricName: string;
  rubricVersion: number;
  appliesTo: string;
  criteria: CriterionScore[];
  categories: CategoryScore[];
  keywords: KeywordReport;
  feedback: StoredFeedback[];
  sourceLines: ResumeLine[];
  workingText: string;
  previousScore: number | null;
  previousSameRubric: boolean;
  postingTitle: string | null;
  document: { filename: string; conversion: string; hasPdf: boolean; layout: DocLayout | null } | null;
};

const TYPE_LABEL = { RUBRIC: "Rubric Review", RUBRIC_KEYWORDS: "Rubric + Keywords", POSTING: "Match a Job Posting" } as const;
type Status = "ACCEPTED" | "EDITED" | "DISMISSED" | "RESTORED" | undefined;
type Tab = "feedback" | "rubric" | "keywords";

function workingLines(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0;
  for (const l of text.split("\n")) if (l.trim()) out[`L${++n}`] = l.trim().replace(/^[•●▪◦‣∙*·]\s*|^[-–—]\s+/, "");
  return out;
}

export function ReviewResults({ review, initialStatus, initialChat, readOnly = false }: { review: ResultsData; initialStatus: Record<string, string>; initialChat: Array<{ role: "user" | "assistant"; content: string }>; readOnly?: boolean }) {
  const router = useRouter();
  const [working, setWorking] = useState(review.workingText);
  const [status, setStatus] = useState<Record<string, Status>>(initialStatus as Record<string, Status>);
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<Tab>("feedback");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [rubricFocus, setRubricFocus] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const lineRefs = useRef<Record<string, HTMLElement | null>>({});
  const canShowOriginal = !!review.document?.hasPdf;
  // A whole page is too small to read on a phone, so phones start in the text view.
  const isPhone = useSyncExternalStore(
    (cb) => { const m = window.matchMedia("(max-width: 767px)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false,
  );
  const [chosenView, setView] = useState<"original" | "text" | null>(null);
  const view = chosenView ?? (canShowOriginal && !isPhone ? "original" : "text");
  const [docFailed, setDocFailed] = useState(false);
  const showOriginal = canShowOriginal && view === "original" && !docFailed;
  const onDocFailed = useCallback(() => setDocFailed(true), []);
  const registerRef = useCallback((id: string, el: HTMLElement | null) => { lineRefs.current[id] = el; }, []);

  const byLine = useMemo(() => Object.fromEntries(review.feedback.map((f) => [f.lineId, f])), [review.feedback]);
  const flagged = useMemo(() => [...review.feedback].sort((a, b) => Number(a.lineId.slice(1)) - Number(b.lineId.slice(1))).map((f) => f.lineId), [review.feedback]);
  const current = useMemo(() => workingLines(working), [working]);
  const counts = useMemo(() => {
    const c = { issue: 0, suggestion: 0, strength: 0 };
    for (const f of review.feedback) c[f.severity]++;
    return c;
  }, [review.feedback]);
  const handled = review.feedback.filter((f) => f.severity !== "strength" && status[f.lineId] && status[f.lineId] !== "RESTORED").length;
  const actionable = counts.issue + counts.suggestion;
  const edited = Object.values(status).some((s) => s === "ACCEPTED" || s === "EDITED");

  const scrollToLine = useCallback((id: string) => {
    const el = lineRefs.current[id];
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, []);

  const select = useCallback((id: string, focus = false) => {
    setSelected(id);
    setTab("feedback");
    setHighlight(new Set());
    scrollToLine(id);
    if (focus) lineRefs.current[id]?.focus({ preventScroll: true });
    const f = byLine[id];
    if (f) setAnnounce(`Line ${id.slice(1)}: ${SEVERITY_LABEL[f.severity]}, ${f.category}.`);
  }, [byLine, scrollToLine]);

  const move = useCallback((dir: 1 | -1) => {
    if (!flagged.length) return;
    const i = selected ? flagged.indexOf(selected) : -1;
    const next = i === -1 ? (dir === 1 ? 0 : flagged.length - 1) : Math.min(flagged.length - 1, Math.max(0, i + dir));
    select(flagged[next], true);
  }, [flagged, selected, select]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (chatOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable=true]")) return;
      if (e.key === "j") { e.preventDefault(); move(1); }
      if (e.key === "k") { e.preventDefault(); move(-1); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, chatOpen]);

  function showEvidence(ids: string[]) {
    if (!ids.length) return;
    setHighlight(new Set(ids));
    setSelected(null);
    scrollToLine(ids[0]);
    setAnnounce(`Highlighted line${ids.length > 1 ? "s" : ""} ${ids.map((i) => i.slice(1)).join(", ")}.`);
  }

  async function act(lineId: string, action: "ACCEPTED" | "EDITED" | "DISMISSED" | "RESTORED", text?: string) {
    setBusy(lineId + action);
    setError(null);
    try {
      const res = await fetch(`/api/review/${review.id}/action`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lineId, action, text }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setWorking(json.workingText);
      setStatus((s) => ({ ...s, [lineId]: action }));
      setAnnounce(action === "ACCEPTED" ? "Suggestion accepted. Your working copy is updated." : action === "EDITED" ? "Your edit is saved to the working copy." : action === "DISMISSED" ? "Suggestion dismissed." : "Original line restored.");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That change didn't save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function post(path: string, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(`/api/review/${review.id}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      return json;
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That didn't work. Try again in a moment.");
      setBusy(null);
      return null;
    }
  }

  const delta = review.previousScore !== null ? review.overallScore - review.previousScore : null;
  const selectedFb = selected ? byLine[selected] : undefined;

  const feedbackCard = (f: StoredFeedback, inline: boolean) => (
    <FeedbackCard
      key={f.id + (inline ? "i" : "s")}
      f={f}
      original={review.sourceLines.find((l) => l.id === f.lineId)?.text ?? ""}
      current={current[f.lineId] ?? ""}
      status={status[f.lineId]}
      busy={busy}
      onAct={act}
      onPrev={() => move(-1)}
      onNext={() => move(1)}
      position={`${flagged.indexOf(f.lineId) + 1} of ${flagged.length}`}
      inline={inline}
      readOnly={readOnly}
    />
  );

  return (
    <div className="bg-sunken pb-24">
      {/* Top band */}
      <section aria-labelledby="score-h" className="dot-grid border-b border-line-subtle">
        <div className="container-page grid gap-8 py-10 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-start">
          <div className="flex items-end gap-5">
            <div>
              <h1 id="score-h" className="eyebrow m-0 mb-2 text-xs!">Overall Score</h1>
              <p className="m-0 flex items-baseline gap-1">
                <span className="stat-number text-[96px] md:text-[112px]">{review.overallScore}</span>
                <span className="font-headline text-2xl font-bold text-secondary">/100</span>
              </p>
              <p className="m-0 mt-2 font-condensed text-lg font-extrabold tracking-wide text-navy uppercase">{scoreBand(review.overallScore)}</p>
            </div>
            {delta !== null && (
              <div className={cn("mb-10 flex items-center gap-1 border-2 px-3 py-1.5 text-sm font-bold", delta >= 0 ? "border-wu-blue bg-blue-50 text-blue-800" : "border-navy bg-white text-navy")}>
                {delta >= 0 ? <ArrowUp size={16} aria-hidden="true" /> : <ArrowDown size={16} aria-hidden="true" />}
                <span>{delta >= 0 ? "+" : ""}{delta} since last review</span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="m-0 mb-3 flex flex-wrap gap-2">
              <span className="tag tag-navy">{TYPE_LABEL[review.reviewType]}</span>
              <span className="tag tag-blue">{review.rubricName} v{review.rubricVersion}</span>
              {review.postingTitle && <span className="tag tag-blue">{review.postingTitle}</span>}
            </p>
            <p className="m-0 max-w-[680px] text-md leading-relaxed text-body">{review.overallComment}</p>
            {delta !== null && (
              <p className="m-0 mt-3 text-sm text-secondary">
                Your score went from {review.previousScore} to {review.overallScore} after your edits.
                {!review.previousSameRubric && " The rubric changed between these reviews, so compare them with care."}
              </p>
            )}
            <p className="m-0 mt-4 border-l-4 border-wu-yellow bg-white px-4 py-3 text-sm text-body">
              {AI_SCORING_NOTE}{" "}
              <a href={COUNSELOR_BOOKING_URL} target="_blank" rel="noreferrer" className="font-semibold">Schedule a Counselor Review</a>
            </p>
          </div>

          {readOnly ? (
            <p className="m-0 self-start border-l-4 border-navy bg-white px-4 py-3 text-sm lg:w-[240px]"><strong className="text-heading">Staff view.</strong> This review is read-only. Only the student can act on suggestions or re-review.</p>
          ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:w-[240px] lg:flex-col lg:items-stretch">
            <Button variant="primary" loading={busy === "rereview"} onClick={async () => { const j = await post("rereview", "rereview"); if (j) router.push(`/review/${j.id}`); }}>
              <RefreshCw size={18} aria-hidden="true" /> Re-Review My Edits
            </Button>
            <Button variant="secondary" loading={busy === "builder"} onClick={async () => { const j = await post("builder", "builder"); if (j) router.push(j.next); }}>
              <FilePenLine size={18} aria-hidden="true" /> Open in Builder
            </Button>
            <Button variant="secondary" className="hidden lg:inline-flex" onClick={() => setChatOpen(true)}>
              <MessageSquare size={18} aria-hidden="true" /> Ask About This Review
            </Button>
            <a className="btn btn-ghost" href={`/api/review/${review.id}/docx`} download>
              <Download size={18} aria-hidden="true" /> Download Revised DOCX
            </a>
            {!edited && <p className="m-0 text-xs text-secondary sm:basis-full">Accept or edit a few suggestions, then re-review to see your score change.</p>}
          </div>
          )}
        </div>
        <div className="container-page pb-10">
          <h2 className="sr-only">Score by Category</h2>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
            {review.categories.map((c) => (
              <li key={c.category}>
                <button
                  type="button"
                  onClick={() => { setTab("rubric"); setRubricFocus(c.category); }}
                  className="flex h-full w-full cursor-pointer flex-col border-0 border-t-4 border-solid border-navy bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-md"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-condensed text-lg font-extrabold tracking-wide text-navy uppercase">{c.label}</span>
                    <span className="text-xs text-secondary">{c.share}% of overall</span>
                  </span>
                  <span className="mt-1 flex items-baseline gap-1">
                    <span className="stat-number text-5xl">{c.score ?? "--"}</span>
                    <span className="font-headline text-lg font-bold text-secondary">/100</span>
                  </span>
                  <span className="mt-2 block h-2 w-full bg-neutral-100" aria-hidden="true"><span className="block h-full bg-wu-blue" style={{ width: `${c.score ?? 0}%` }} /></span>
                  <span className="mt-3 text-sm text-body">{CATEGORY_INFO[c.category].blurb}</span>
                  <span className="mt-2 text-sm font-semibold text-wu-blue">See {c.label.toLowerCase()} criteria</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {error && <div role="alert" className="container-page mt-4"><p className="m-0 border-l-4 border-danger-500 bg-white px-4 py-3 font-semibold text-danger-500">{error}</p></div>}
      <p className="sr-only" aria-live="polite">{announce}</p>

      <div className="container-page mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Document pane */}
        <section aria-labelledby="doc-h">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="doc-h" className="m-0 text-2xl!">{showOriginal ? "Your Resume as Uploaded" : "Line by Line"}</h2>
              <p className="m-0 mt-1 text-sm text-secondary">Select a marked line to see feedback. Press <kbd className="border border-line bg-white px-1 font-mono text-xs">j</kbd> and <kbd className="border border-line bg-white px-1 font-mono text-xs">k</kbd> to move between marked lines.</p>
            </div>
            <ul className="m-0 flex list-none flex-wrap gap-4 p-0 text-xs text-secondary" aria-label="Marker key">
              {(["issue", "suggestion", "strength"] as Severity[]).map((s) => (
                <li key={s} className="flex items-center gap-1.5"><Marker severity={s} /> {SEVERITY_LABEL[s]} ({counts[s]})</li>
              ))}
            </ul>
          </div>
          {canShowOriginal && (
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="inline-flex border-2 border-navy" role="group" aria-label="Resume view">
                {([["original", "Original Document"], ["text", "Text View"]] as const).map(([v, label]) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("min-h-10 cursor-pointer border-0 px-4 text-sm font-semibold", view === v ? "bg-navy text-white" : "bg-white text-heading hover:bg-neutral-50")}>{label}</button>
                ))}
              </div>
              <p className="m-0 text-xs text-secondary">
                {showOriginal
                  ? `${review.document!.filename}${review.document!.conversion === "WORD" || review.document!.conversion === "LIBREOFFICE" ? ", converted to PDF" : ""}. Edits you accept show in the Text View and the revised DOCX; your file doesn't change.`
                  : "The text we read from your file, with your edits."}
              </p>
            </div>
          )}
          {review.document && !review.document.hasPdf && (
            <p className="m-0 mb-3 border-l-4 border-wu-blue bg-white px-4 py-2 text-sm text-body">
              We couldn&apos;t turn {review.document.filename} into a PDF on this computer, so this shows the text we read from it.
            </p>
          )}
          {docFailed && (
            <p className="m-0 mb-3 border-l-4 border-wu-blue bg-white px-4 py-2 text-sm text-body">We couldn&apos;t display your original file, so this shows the text we read from it.</p>
          )}
          {showOriginal ? (
            <OriginalDocument
              reviewId={review.id}
              layout={review.document!.layout}
              byLine={byLine}
              status={status}
              selected={selected}
              highlight={highlight}
              onSelect={(id) => select(id)}
              registerRef={registerRef}
              inlineCard={(id) => feedbackCard(byLine[id], true)}
              onFailed={onDocFailed}
            />
          ) : (
          <div className="border border-line-subtle bg-white px-2 py-6 shadow-md sm:px-6 md:px-10">
            <ol className="m-0 list-none p-0" aria-label="Your resume, line by line">
              {review.sourceLines.map((l) => {
                const f = byLine[l.id];
                const st = status[l.id];
                const text = current[l.id] ?? l.text;
                const changed = text !== l.text;
                const isSel = selected === l.id;
                const isHi = highlight.has(l.id);
                const body = (
                  <>
                    <span className="flex w-12 shrink-0 items-center justify-end gap-2 pt-[3px] self-start" aria-hidden="true">
                      <span className="font-mono text-[11px] text-muted">{l.n}</span>
                      {f ? (st === "ACCEPTED" || st === "EDITED" ? <span className="flex h-3.5 w-3.5 items-center justify-center bg-navy"><Check size={11} strokeWidth={3.5} color="white" /></span> : <Marker severity={f.severity} className={cn(st === "DISMISSED" && "opacity-30")} />) : <span className="inline-block w-3.5" />}
                    </span>
                    <span className={cn("min-w-0 flex-1 leading-6", l.kind === "heading" && "font-bold tracking-wide text-heading uppercase", l.kind === "bullet" && "pl-4 -indent-3", l.n === 1 && "font-headline text-xl font-extrabold text-heading")}>
                      {l.kind === "bullet" && <span aria-hidden="true" className="mr-1.5">•</span>}
                      <WithPlaceholders text={text} />
                      {changed && <span className="ml-2 align-middle text-[11px] font-bold tracking-wide text-wu-blue uppercase">{st === "EDITED" ? "Edited" : "Revised"}</span>}
                    </span>
                  </>
                );
                return (
                  <li key={l.id} className={cn(l.kind === "heading" && "mt-3")}>
                    {f ? (
                      <button
                        ref={(el) => { lineRefs.current[l.id] = el; }}
                        type="button"
                        onClick={() => select(l.id)}
                        aria-pressed={isSel}
                        className={cn(
                          "flex w-full cursor-pointer gap-3 border-0 border-l-4 border-solid px-2 py-1 text-left text-[15px] text-body transition-colors",
                          isSel ? "border-navy bg-blue-50" : isHi ? "border-wu-yellow bg-yellow-100" : "border-transparent bg-white hover:bg-neutral-50",
                        )}
                      >
                        <span className="sr-only">Line {l.n}, {st === "ACCEPTED" || st === "EDITED" ? "revised" : st === "DISMISSED" ? "dismissed" : SEVERITY_LABEL[f.severity]}: </span>
                        {body}
                      </button>
                    ) : (
                      <div ref={(el) => { lineRefs.current[l.id] = el; }} tabIndex={isHi ? -1 : undefined} className={cn("flex gap-3 border-l-4 px-2 py-1 text-[15px]", isHi ? "border-wu-yellow bg-yellow-100" : "border-transparent")}>{body}</div>
                    )}
                    {isSel && f && <div className="my-2 lg:hidden">{feedbackCard(f, true)}</div>}
                  </li>
                );
              })}
            </ol>
          </div>
          )}
        </section>

        {/* Side panel */}
        <aside aria-label="Review details" className="lg:sticky lg:top-[104px] lg:max-h-[calc(100vh-120px)] lg:self-start lg:overflow-y-auto">
          <div role="tablist" aria-label="Review details" className="flex border-b-2 border-line bg-white">
            {([["feedback", "Line Feedback"], ["rubric", "Rubric"], ["keywords", "Keywords"]] as const).map(([id, label]) => (
              <button
                key={id}
                id={`rtab-${id}`}
                role="tab"
                aria-selected={tab === id}
                aria-controls={`rpanel-${id}`}
                onClick={() => setTab(id)}
                onKeyDown={(e) => {
                  const order: Tab[] = ["feedback", "rubric", "keywords"];
                  const i = order.indexOf(tab);
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    const n = order[(i + (e.key === "ArrowRight" ? 1 : 2)) % 3];
                    setTab(n);
                    document.getElementById(`rtab-${n}`)?.focus();
                  }
                }}
                tabIndex={tab === id ? 0 : -1}
                className={cn("-mb-[2px] flex-1 cursor-pointer border-0 border-b-4 bg-transparent px-3 py-3 text-sm font-semibold", tab === id ? "border-wu-yellow text-heading" : "border-transparent text-secondary hover:text-heading")}
              >
                {label}
              </button>
            ))}
          </div>
          <div id={`rpanel-${tab}`} role="tabpanel" aria-labelledby={`rtab-${tab}`} className="bg-white p-5 shadow-sm">
            {tab === "feedback" && (
              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <p className="m-0 text-sm text-body"><strong className="text-heading">{handled} of {actionable}</strong> suggestions handled</p>
                  <div className="h-2 w-32 bg-neutral-100" aria-hidden="true"><div className="h-full bg-navy" style={{ width: `${actionable ? (handled / actionable) * 100 : 0}%` }} /></div>
                </div>
                {selectedFb ? (
                  <div className="hidden lg:block">{feedbackCard(selectedFb, false)}</div>
                ) : null}
                {!selectedFb && (
                  <div className="bracket-box p-5">
                    <p className="m-0 font-semibold text-heading">Pick a marked line to start.</p>
                    <p className="m-0 mt-1 text-sm text-secondary">Start with the yellow markers. Those are the lines that need a fix.</p>
                    <Button className="mt-4" size="sm" onClick={() => select(flagged.find((id) => byLine[id].severity === "issue") ?? flagged[0], true)} disabled={!flagged.length}>Go to the First Fix</Button>
                  </div>
                )}
                {selectedFb && <p className="m-0 mt-3 text-sm text-secondary lg:hidden">The feedback for this line is open in your resume above.</p>}
              </div>
            )}
            {tab === "rubric" && <CriteriaPanel criteria={review.criteria} categories={review.categories} focus={rubricFocus} onEvidence={showEvidence} />}
            {tab === "keywords" && <KeywordPanel report={review.keywords} onEvidence={showEvidence} />}
          </div>
        </aside>
      </div>

      {!readOnly && <ReviewChat reviewId={review.id} initial={initialChat} open={chatOpen} onOpenChange={setChatOpen} firstIssueLine={flagged.find((id) => byLine[id].severity === "issue")} />}
      {!chatOpen && !readOnly && (
        <button type="button" onClick={() => setChatOpen(true)} className="btn btn-primary fixed right-4 bottom-4 z-30 shadow-lg md:right-8 md:bottom-8 lg:hidden">
          <MessageSquare size={18} aria-hidden="true" /> Ask About This Review
        </button>
      )}
    </div>
  );
}

function FeedbackCard({ f, original, current, status, busy, onAct, onPrev, onNext, position, inline, readOnly }: {
  f: StoredFeedback; original: string; current: string; status: Status; busy: string | null;
  onAct: (lineId: string, a: "ACCEPTED" | "EDITED" | "DISMISSED" | "RESTORED", text?: string) => void;
  onPrev: () => void; onNext: () => void; position: string; inline: boolean; readOnly?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(f.rewrite ?? current);
  const done = status && status !== "RESTORED";
  const hasRewrite = !!f.rewrite && f.severity !== "strength";
  return (
    <article aria-label={`Feedback for line ${f.lineId.slice(1)}`} className={cn("border-2 bg-white p-5", f.severity === "issue" ? "border-navy" : f.severity === "suggestion" ? "border-blue-300" : "border-wu-blue", inline && "shadow-md")}>
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <Marker severity={f.severity} />
        <span className="font-condensed text-base font-extrabold tracking-wide text-heading uppercase">{SEVERITY_LABEL[f.severity]}</span>
        <span className="tag tag-blue">{f.category}</span>
        <span className="ml-auto text-xs text-secondary">Line {f.lineId.slice(1)} · {position}</span>
      </header>
      <p className="m-0 text-[15px] leading-relaxed text-body">{f.comment}</p>
      {hasRewrite && !editing && (
        <div className="mt-4">
          <p className="label-caps m-0 mb-1.5 text-secondary">{done ? "Your Line Now" : "Suggested Rewrite"}</p>
          <div className="border-l-4 border-wu-blue bg-sunken px-3 py-2 text-[15px]">
            {done ? <p className="m-0"><WithPlaceholders text={current} /></p> : <DiffText from={original} to={f.rewrite!} />}
          </div>
          {!done && /\[(#|%|\$)\]/.test(f.rewrite!) && <p className="m-0 mt-2 text-xs text-secondary">Replace each highlighted placeholder with your real number before you send this resume.</p>}
        </div>
      )}
      {editing && (
        <div className="mt-4">
          <label className="field-label" htmlFor={`edit-${f.id}`}>Your Version of Line {f.lineId.slice(1)}</label>
          <textarea id={`edit-${f.id}`} className="field min-h-[88px]" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
        </div>
      )}
      <div className="mt-3"><CompetencyTags items={f.competencies} /></div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {readOnly ? (
          <span className="text-sm text-secondary">{status && status !== "RESTORED" ? `Student ${status.toLowerCase()} this suggestion.` : "No action taken yet."}</span>
        ) : editing ? (
          <>
            <Button size="sm" loading={busy === f.lineId + "EDITED"} onClick={() => { onAct(f.lineId, "EDITED", draft); setEditing(false); }} disabled={!draft.trim()}>Save My Edit</Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </>
        ) : done ? (
          <>
            <span className="text-sm font-semibold text-heading">{status === "ACCEPTED" ? "Accepted" : status === "EDITED" ? "Edited" : "Dismissed"}</span>
            {status !== "DISMISSED" && <Button size="sm" variant="ghost" onClick={() => { setDraft(current); setEditing(true); }}>Edit Again</Button>}
            <Button size="sm" variant="ghost" loading={busy === f.lineId + "RESTORED"} onClick={() => onAct(f.lineId, "RESTORED")}><Undo2 size={16} aria-hidden="true" /> Undo</Button>
          </>
        ) : f.severity === "strength" ? (
          <span className="text-sm text-secondary">Keep this line as it is.</span>
        ) : (
          <>
            {hasRewrite && <Button size="sm" loading={busy === f.lineId + "ACCEPTED"} onClick={() => onAct(f.lineId, "ACCEPTED", f.rewrite)}>Accept</Button>}
            <Button size="sm" variant="secondary" onClick={() => { setDraft(f.rewrite ?? current); setEditing(true); }}>Edit</Button>
            <Button size="sm" variant="ghost" loading={busy === f.lineId + "DISMISSED"} onClick={() => onAct(f.lineId, "DISMISSED")}>Dismiss</Button>
          </>
        )}
        <span className="ml-auto flex gap-1">
          <button type="button" className="btn btn-ghost btn-sm px-2!" onClick={onPrev} aria-label="Previous marked line"><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" className="btn btn-ghost btn-sm px-2!" onClick={onNext} aria-label="Next marked line"><ChevronRight size={18} aria-hidden="true" /></button>
        </span>
      </div>
    </article>
  );
}

function CriteriaPanel({ criteria, categories, focus, onEvidence }: { criteria: CriterionScore[]; categories: CategoryScore[]; focus: string | null; onEvidence: (ids: string[]) => void }) {
  const total = criteria.reduce((a, c) => a + c.weight, 0) || 1;
  useEffect(() => {
    if (!focus) return;
    const el = document.getElementById(`cat-${focus}`);
    el?.scrollIntoView({ block: "start", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <div>
      <h2 className="m-0 mb-1 text-xl!">Rubric Scores</h2>
      <p className="m-0 mb-4 text-sm text-secondary">Each criterion is scored 1 to 4 and counts toward one category. Weights show how much it counts toward your overall score.</p>
      {categories.filter((cat) => cat.score !== null).map((cat) => (
        <section key={cat.category} aria-labelledby={`cat-${cat.category}`} className="mb-4">
          <h3 id={`cat-${cat.category}`} tabIndex={-1} className="m-0 flex items-baseline justify-between gap-3 border-b-2 border-navy pb-1 text-base! outline-none">
            <span className="font-condensed text-lg font-extrabold tracking-wide text-navy uppercase">{cat.label}</span>
            <span className="text-sm font-bold text-heading">{cat.score}/100</span>
          </h3>
          <ul className="m-0 list-none divide-y divide-line-subtle p-0">
            {criteria.filter((c) => categoryFor(c.key, c.category) === cat.category).map((c) => {
              const label = c.levels.find((l) => l.level === c.level)?.label ?? `Level ${c.level}`;
              return (
                <li key={c.key} className="py-4">
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <h4 className="m-0 text-base! font-bold">{c.name}</h4>
                    <span className="shrink-0 text-xs text-secondary">Weight {Math.round((c.weight / total) * 100)}%</span>
                  </div>
                  <LevelMeter level={c.level} label={label} />
                  <p className="m-0 mt-2 text-sm leading-relaxed text-body">{c.rationale}</p>
                  {c.evidenceLineIds.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-secondary">Evidence:</span>
                      {c.evidenceLineIds.slice(0, 6).map((id) => (
                        <button key={id} type="button" className="tag tag-blue" onClick={() => onEvidence([id])}>Line {id.slice(1)}</button>
                      ))}
                      {c.evidenceLineIds.length > 1 && <button type="button" className="tag" onClick={() => onEvidence(c.evidenceLineIds)}>Show All</button>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function KeywordPanel({ report, onEvidence }: { report: KeywordReport; onEvidence: (ids: string[]) => void }) {
  return (
    <div>
      <h2 className="m-0 mb-1 text-xl!">Keywords</h2>
      <p className="m-0 mb-4 text-sm text-secondary">Add a missing term only where you have real experience with it, ideally inside a bullet that shows how you used it.</p>
      {report.coverage && (
        <div className="mb-5 grid grid-cols-2 gap-3">
          {(["required", "preferred"] as const).map((k) => (
            <div key={k} className="border-t-4 border-wu-blue bg-sunken p-3">
              <div className="stat-number text-3xl">{Math.round(report.coverage![k] * 100)}%</div>
              <div className="mt-1 text-xs text-body">{k === "required" ? "Required" : "Preferred"} qualifications shown</div>
            </div>
          ))}
        </div>
      )}
      {report.industryCoverage !== undefined && (
        <div className="mb-5 border-t-4 border-wu-blue bg-sunken p-3">
          <div className="stat-number text-3xl">{Math.round(report.industryCoverage * 100)}%</div>
          <div className="mt-1 text-xs text-body">of the field&apos;s keywords appear in your resume</div>
        </div>
      )}
      {report.groups.map((g) => (
        <section key={g.name} className="mb-5" aria-label={g.name}>
          <h3 className="m-0 mb-2 text-base! font-bold">{g.name} <span className="text-sm font-normal text-secondary">({g.matched.length} of {g.matched.length + g.missing.length})</span></h3>
          {g.matched.length > 0 && (
            <>
              <p className="label-caps m-0 mb-1 text-secondary">Found</p>
              <ul className="m-0 mb-2 flex list-none flex-wrap gap-1.5 p-0">
                {g.matched.map((m) => (
                  <li key={m.term}>
                    <button type="button" className="tag tag-blue max-w-full text-left" onClick={() => onEvidence(m.lineIds)} title={`Found as "${m.variant}"`}>
                      {m.term}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {g.missing.length > 0 && (
            <>
              <p className="label-caps m-0 mb-1 text-secondary">Not Found</p>
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {g.missing.map((m) => <li key={m} className="tag tag-missing">{m}</li>)}
              </ul>
            </>
          )}
        </section>
      ))}
      <section aria-label="Weak phrases">
        <h3 className="m-0 mb-2 text-base! font-bold">Weak Phrases</h3>
        {report.weakPhrases.length === 0 ? (
          <p className="m-0 text-sm text-secondary">None found. Nice work.</p>
        ) : (
          <ul className="m-0 list-none space-y-2 p-0">
            {report.weakPhrases.map((w, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                <button type="button" className="tag tag-warn" onClick={() => onEvidence([w.lineId])}>&ldquo;{w.phrase}&rdquo; · Line {w.lineId.slice(1)}</button>
                {w.replacement && <span className="text-body">Try: <strong className="text-heading">{w.replacement}</strong></span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
