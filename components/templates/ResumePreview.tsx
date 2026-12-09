"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { ResumeData } from "@/lib/resume/types";
import type { SectionId } from "@/lib/resume/sections";
import type { TemplateId } from "@/lib/templates/meta";
import { ResumeDocument } from "./ResumeDocument";
import { cn } from "@/lib/cn";

const PAGE_W = 816; // 8.5in at 96dpi
const PAGE_H = 1056; // 11in

/** True letter-size page scaled to fit its container, with page-break guides when content runs long. */
export function ResumePreview({ data, template, order, className, printable = false, label = "Resume preview" }: { data: ResumeData; template: TemplateId; order?: SectionId[] | null; className?: string; printable?: boolean; label?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(PAGE_H);

  useLayoutEffect(() => {
    const o = outer.current, p = page.current;
    if (!o || !p) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1.25, o.clientWidth / PAGE_W));
      setHeight(Math.max(PAGE_H, p.scrollHeight));
    });
    ro.observe(o);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);

  const pages = Math.ceil(height / PAGE_H - 0.02);
  return (
    <div ref={outer} className={cn("w-full", className)} role="region" aria-label={label}>
      <div className="resume-frame relative" style={{ height: height * scale }}>
        <div
          ref={page}
          className={cn("resume-page shadow-md", printable && "print-root")}
          style={{ transform: `scale(${scale})`, transformOrigin: "top left", position: "absolute", top: 0, left: 0 }}
        >
          <ResumeDocument data={data} template={template} order={order} />
          {Array.from({ length: pages - 1 }, (_, i) => (
            <div key={i} aria-hidden="true" className="no-print pointer-events-none absolute right-0 left-0 border-t-2 border-dashed border-neutral-300" style={{ top: (i + 1) * PAGE_H }}>
              <span className="absolute right-2 -top-6 bg-white px-1 font-sans text-xs text-neutral-500">Page {i + 2}</span>
            </div>
          ))}
        </div>
      </div>
      {pages > 1 && template !== "academic" && (
        <p className="no-print m-0 mt-2 text-xs text-secondary">This runs to {pages} pages. Most undergraduate resumes fit on one; trim older or less relevant entries first.</p>
      )}
    </div>
  );
}
