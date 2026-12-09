"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ResumeData } from "@/lib/resume/types";
import type { SectionId } from "@/lib/resume/sections";
import type { TemplateId } from "@/lib/templates/meta";

export type Draft = { id: string; title: string; data: ResumeData; templateId: TemplateId; sectionOrder: SectionId[] | null; pathway: string; updatedAt: string };
export type SaveState = "idle" | "saving" | "saved" | "error";

/** Shared draft state for every build pathway: local edits apply instantly and autosave after a short pause. */
export function useDraft(initial: Draft, opts: { delay?: number; pathway?: Draft["pathway"] } = {}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [save, setSave] = useState<SaveState>("idle");
  const pending = useRef<Partial<Draft>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const delay = opts.delay ?? 700;

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const body = pending.current;
    if (!Object.keys(body).length) return true;
    pending.current = {};
    setSave("saving");
    try {
      const res = await fetch(`/api/resume/${initial.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      setSave("saved");
      return true;
    } catch {
      pending.current = { ...body, ...pending.current };
      setSave("error");
      return false;
    }
  }, [initial.id]);

  const update = useCallback((patch: Partial<Pick<Draft, "data" | "templateId" | "sectionOrder" | "title" | "pathway">>, immediate = false) => {
    setDraft((d) => ({ ...d, ...patch }));
    pending.current = { ...pending.current, ...patch };
    if (timer.current) clearTimeout(timer.current);
    if (immediate) void flush();
    else timer.current = setTimeout(() => void flush(), delay);
  }, [delay, flush]);

  const setData = useCallback((fn: (d: ResumeData) => ResumeData) => {
    setDraft((d) => {
      const data = fn(d.data);
      pending.current = { ...pending.current, data };
      return { ...d, data };
    });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  }, [delay, flush]);

  // Record the pathway once.
  useEffect(() => {
    if (!opts.pathway || opts.pathway === initial.pathway) return;
    pending.current = { ...pending.current, pathway: opts.pathway };
    const t = setTimeout(() => void flush(), 0);
    return () => clearTimeout(t);
  }, [initial.pathway, opts.pathway, flush]);

  // Save anything pending when the tab closes.
  useEffect(() => {
    const onHide = () => { if (Object.keys(pending.current).length) navigator.sendBeacon?.(`/api/resume/${initial.id}/beacon`, JSON.stringify(pending.current)); };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [initial.id]);

  /** Take server-side changes (coach turns) without re-saving them. */
  const replaceLocal = useCallback((data: ResumeData) => {
    const { data: _drop, ...rest } = pending.current;
    pending.current = rest;
    setDraft((d) => ({ ...d, data }));
  }, []);

  return { draft, update, setData, flush, save, replaceLocal };
}

export function SaveStatus({ state }: { state: SaveState }) {
  const label = state === "saving" ? "Saving..." : state === "saved" ? "All changes saved" : state === "error" ? "Not saved. Check your connection." : "";
  return <span role="status" aria-live="polite" className={state === "error" ? "text-sm font-semibold text-danger-500" : "text-sm text-secondary"}>{label}</span>;
}
