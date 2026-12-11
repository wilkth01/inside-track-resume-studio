"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DocLayout } from "@/lib/review/docLayout";
import type { StoredFeedback } from "@/lib/review/pipeline";
import { cn } from "@/lib/cn";
import { SEVERITY_LABEL } from "./parts";

type Status = "ACCEPTED" | "EDITED" | "DISMISSED" | "RESTORED" | undefined;

const FILL: Record<StoredFeedback["severity"], string> = {
  issue: "color-mix(in srgb, var(--wu-yellow) 45%, transparent)",
  suggestion: "color-mix(in srgb, var(--wu-light-blue) 55%, transparent)",
  strength: "color-mix(in srgb, var(--wu-blue) 16%, transparent)",
};

/**
 * Shows the uploaded file as it looks (rendered with pdf.js) with each marked line highlighted in place.
 * Highlight positions come from `layout`, computed on the server when the review ran.
 */
export function OriginalDocument({ reviewId, layout, byLine, status, selected, highlight, onSelect, registerRef, inlineCard, onFailed }: {
  reviewId: string;
  layout: DocLayout | null;
  byLine: Record<string, StoredFeedback>;
  status: Record<string, Status>;
  selected: string | null;
  highlight: Set<string>;
  onSelect: (lineId: string) => void;
  registerRef: (lineId: string, el: HTMLElement | null) => void;
  inlineCard: (lineId: string) => ReactNode;
  onFailed: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvases = useRef<Array<HTMLCanvasElement | null>>([]);
  const [pages, setPages] = useState<Array<{ w: number; h: number }> | null>(null);
  const [width, setWidth] = useState(0);
  const docRef = useRef<import("pdfjs-dist").PDFDocumentProxy | null>(null);

  // Load the PDF once.
  useEffect(() => {
    let cancelled = false;
    let loading: import("pdfjs-dist").PDFDocumentLoadingTask | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        if (cancelled) return;
        loading = pdfjs.getDocument({ url: `/api/review/${reviewId}/document` });
        const doc = await loading.promise;
        if (cancelled) return;
        docRef.current = doc;
        const sizes: Array<{ w: number; h: number }> = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const vp = (await doc.getPage(i)).getViewport({ scale: 1 });
          sizes.push({ w: vp.width, h: vp.height });
        }
        if (!cancelled) setPages(sizes);
      } catch {
        if (!cancelled) onFailed();
      }
    })();
    return () => {
      cancelled = true;
      void loading?.destroy();
      docRef.current = null;
    };
  }, [reviewId, onFailed]);

  // Track the available width so pages re-render sharply when the layout changes.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Draw each page at the current width.
  useEffect(() => {
    const doc = docRef.current;
    if (!doc || !pages || !width) return;
    let cancelled = false;
    const tasks: Array<{ cancel: () => void }> = [];
    (async () => {
      for (let i = 0; i < pages.length; i++) {
        const canvas = canvases.current[i];
        if (!canvas || cancelled) continue;
        const page = await doc.getPage(i + 1);
        const scale = (width / pages[i].w) * Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const task = page.render({ canvas, viewport });
        tasks.push(task);
        await task.promise.catch(() => {});
      }
    })();
    return () => { cancelled = true; tasks.forEach((t) => t.cancel()); };
  }, [pages, width]);

  const unplaced = layout ? Object.keys(byLine).filter((id) => !layout.boxes[id]?.length) : Object.keys(byLine);
  const selectedPage = selected && layout?.boxes[selected]?.[0]?.p;

  return (
    <div ref={wrapRef} className="flex flex-col gap-4">
      {!pages && <div className="flex aspect-[8.5/11] items-center justify-center border border-line-subtle bg-white text-sm text-secondary shadow-md">Loading your document...</div>}
      {pages?.map((pg, i) => (
        <div key={i}>
          <div className="relative border border-line-subtle bg-white shadow-md" style={{ aspectRatio: `${pg.w} / ${pg.h}` }}>
            <canvas ref={(el) => { canvases.current[i] = el; }} className="absolute inset-0 h-full w-full" role="img" aria-label={`Page ${i + 1} of ${pages.length} of your uploaded resume`} />
            {layout && Object.entries(layout.boxes).map(([lineId, boxes]) => {
              const f = byLine[lineId];
              const hi = highlight.has(lineId);
              if (!f && !hi) return null;
              const st = status[lineId];
              const isSel = selected === lineId;
              return boxes.map((b, bi) => {
                if (b.p !== i) return null;
                const style = {
                  left: `${(b.x / pg.w) * 100}%`,
                  top: `${(b.y / pg.h) * 100}%`,
                  width: `${(b.w / pg.w) * 100}%`,
                  height: `${(b.h / pg.h) * 100}%`,
                  background: hi && !isSel ? "color-mix(in srgb, var(--wu-yellow) 55%, transparent)" : f ? FILL[f.severity] : undefined,
                };
                const first = bi === 0;
                if (!f) {
                  return <div key={`${lineId}-${bi}`} ref={first ? (el) => registerRef(lineId, el) : undefined} tabIndex={first ? -1 : undefined} className="absolute outline-2 outline-wu-yellow" style={style} aria-hidden={!first} />;
                }
                return (
                  <button
                    key={`${lineId}-${bi}`}
                    ref={first ? (el) => registerRef(lineId, el) : undefined}
                    type="button"
                    tabIndex={first ? 0 : -1}
                    aria-hidden={first ? undefined : true}
                    aria-pressed={first ? isSel : undefined}
                    onClick={() => onSelect(lineId)}
                    title={SEVERITY_LABEL[f.severity]}
                    className={cn(
                      "absolute cursor-pointer border-0 p-0 mix-blend-multiply transition-shadow",
                      isSel ? "shadow-[0_0_0_2px_var(--wu-dark-blue)]" : "hover:shadow-[0_0_0_1px_var(--wu-dark-blue)]",
                      (st === "DISMISSED") && "opacity-30",
                      (st === "ACCEPTED" || st === "EDITED") && "opacity-50",
                    )}
                    style={style}
                  >
                    {first && <span className="sr-only">Line {lineId.slice(1)}, {st === "ACCEPTED" || st === "EDITED" ? "revised" : st === "DISMISSED" ? "dismissed" : SEVERITY_LABEL[f.severity]}</span>}
                  </button>
                );
              });
            })}
          </div>
          {selected && selectedPage === i && byLine[selected] && <div className="my-3 lg:hidden">{inlineCard(selected)}</div>}
        </div>
      ))}
      {pages && unplaced.length > 0 && (
        <div className="border-l-4 border-wu-blue bg-white px-4 py-3 text-sm">
          <p className="m-0 text-body">We couldn&apos;t find {unplaced.length === 1 ? "one marked line" : `${unplaced.length} marked lines`} on the page. You can still open {unplaced.length === 1 ? "it" : "them"} here:</p>
          <p className="m-0 mt-2 flex flex-wrap gap-1.5">
            {unplaced.map((id) => (
              <button key={id} ref={(el) => registerRef(id, el)} type="button" className="tag tag-blue" aria-pressed={selected === id} onClick={() => onSelect(id)}>Line {id.slice(1)}</button>
            ))}
          </p>
          {selected && unplaced.includes(selected) && <div className="mt-3 lg:hidden">{inlineCard(selected)}</div>}
        </div>
      )}
    </div>
  );
}
