"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Flag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ResumePreview } from "@/components/templates/ResumePreview";
import { SaveStatus, type Draft, type SaveState } from "./useDraft";
import { cn } from "@/lib/cn";

const PATHS = [
  { href: "/build/coach", label: "Coach Me", id: "COACH" },
  { href: "/build/inside-track", label: "Inside Track", id: "INSIDE_TRACK" },
  { href: "/build/form", label: "Fill It In", id: "FORM" },
] as const;

/** Shared frame for the three build pathways: pathway switcher, save status, live preview, Finish. */
export function BuildShell({ draft, save, flush, pathway, title, children, previewExtra, wide = false, ownPreview = false }: {
  draft: Draft; save: SaveState; flush: () => Promise<boolean>; pathway: "COACH" | "INSIDE_TRACK" | "FORM"; title: string; children: ReactNode; previewExtra?: ReactNode; wide?: boolean;
  /** The pathway shows the live preview itself (Inside Track docks it beside the map). */
  ownPreview?: boolean;
}) {
  const router = useRouter();
  const [showPreview, setShowPreview] = useState(false);
  async function go(href: string) {
    await flush();
    router.push(href);
  }
  return (
    <div className="bg-sunken">
      <div className="border-b border-line-subtle bg-white">
        <div className="container-page flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
          <h1 className="m-0 text-2xl! md:text-3xl!">{title}</h1>
          <nav aria-label="Switch pathway" className="flex border-2 border-navy">
            {PATHS.map((p) => (
              <Link
                key={p.id}
                href={p.href}
                onClick={(e) => { e.preventDefault(); void go(p.href); }}
                aria-current={p.id === pathway ? "page" : undefined}
                className={cn("flex min-h-10 items-center px-3 text-sm font-semibold no-underline", p.id === pathway ? "bg-navy text-white" : "bg-white text-heading hover:bg-blue-50")}
              >
                {p.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <SaveStatus state={save} />
            {!ownPreview && <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setShowPreview((s) => !s)} aria-pressed={showPreview}>
              {showPreview ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />} {showPreview ? "Hide Preview" : "Show Preview"}
            </Button>}
            <Button size="sm" onClick={() => void go(`/build/finish?id=${draft.id}`)}><Flag size={16} aria-hidden="true" /> Finish and Download</Button>
          </div>
        </div>
      </div>
      {ownPreview ? <div className="container-page py-4 md:py-6">{children}</div> : (
      <div className={cn("container-page grid gap-8 py-8", wide ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]" : "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]")}>
        <div className={cn("min-w-0", showPreview && "hidden lg:block")}>{children}</div>
        <aside aria-label="Live preview" className={cn("min-w-0 lg:sticky lg:top-[104px] lg:block lg:self-start", !showPreview && "hidden")}>
          <div className="mb-2 flex items-center justify-between">
            <p className="label-caps m-0 text-secondary">Live Preview</p>
            <Link href={`/build/finish?id=${draft.id}`} onClick={(e) => { e.preventDefault(); void go(`/build/finish?id=${draft.id}`); }} className="text-sm">Change Template</Link>
          </div>
          {previewExtra}
          <div className="lg:max-h-[calc(100vh-160px)] lg:overflow-y-auto">
            <ResumePreview data={draft.data} template={draft.templateId} order={draft.sectionOrder} label="Live resume preview" />
          </div>
        </aside>
      </div>
      )}
    </div>
  );
}
