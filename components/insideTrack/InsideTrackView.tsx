"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { animate } from "motion";
import { Map as MapIcon, FileText, X, Flag, FastForward, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BuildShell } from "@/components/build/BuildShell";
import { SkillsTray } from "@/components/build/SkillsTray";
import { useDraft, type Draft } from "@/components/build/useDraft";
import { ResumePreview } from "@/components/templates/ResumePreview";
import { STATIONS, aroundStation, polyD, polyLength, routeBetween, stationCenter } from "@/lib/insideTrack/map";
import { canFinish, furthestReached, stationSummary, statusOf } from "@/lib/insideTrack/stations";
import type { ResumeData } from "@/lib/resume/types";
import { cn } from "@/lib/cn";
import { DotsLayer, IntroDraw, HOP_LEN, INTRO, TrackMap } from "./TrackMap";
import { StationPanel } from "./StationPanel";
import "./insideTrack.css";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const INTRO_KEY = "its-inside-track-intro";

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the camera sits: the whole map, or one station centred in the part of the stage the panel leaves visible. */
function cameraFor(W: number, H: number, target: number | null, dockFrac: number) {
  const fit = Math.min(W / 1200, H / 750);
  if (target == null || !W) return { s: fit, x: (W - 1200 * fit) / 2, y: (H - 750 * fit) / 2 };
  const st = STATIONS[target];
  const areaW = W * (1 - dockFrac);
  const s = clamp(Math.min(areaW / (st.w * 2.3), H / (st.h * 3.2)), fit, 1.75);
  const c = stationCenter(st);
  let x = areaW / 2 - c.x * s;
  let y = H / 2 - c.y * s;
  x = 1200 * s > areaW ? clamp(x, areaW - 1200 * s, 0) : (areaW - 1200 * s) / 2;
  y = 750 * s > H ? clamp(y, H - 750 * s, 0) : (H - 750 * s) / 2;
  return { s, x, y };
}

function firstOpen(data: ResumeData) {
  const i = STATIONS.findIndex((s) => statusOf(data, s.id) !== "done");
  return i < 0 ? STATIONS.length - 1 : i;
}

export function InsideTrackView({ initial, industries }: { initial: Draft; industries: { id: string; name: string }[] }) {
  const router = useRouter();
  const { draft, setData, flush, save } = useDraft(initial, { pathway: "INSIDE_TRACK" });
  const data = draft.data;
  const mounted = useMounted();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const mobile = useMedia("(max-width: 767px)");
  const wideDock = useMedia("(min-width: 1024px)");

  const [current, setCurrent] = useState(() => firstOpen(initial.data));
  const [open, setOpen] = useState<number | null>(null);
  const [dock, setDock] = useState<null | "station" | "preview">(null);
  const [intro, setIntro] = useState(false);
  const [moving, setMoving] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [entering, setEntering] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const markerRef = useRef<SVGGElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const stationRefs = useRef<(SVGGElement | null)[]>([]);
  const hopRefs = useRef<(SVGPathElement | null)[]>([]);
  const vItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const finishRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef(current);
  const trail = useRef(Math.max(furthestReached(initial.data), current));
  const travelId = useRef(0);
  const flipFrom = useRef<DOMRect | null>(null);
  const returnFocus = useRef<number | null>(null);

  const statuses = useMemo(() => STATIONS.map((s) => statusOf(data, s.id)), [data]);
  const summaries = useMemo(() => STATIONS.map((s) => stationSummary(data, s)), [data]);
  const finishable = canFinish(data);

  // Stage size drives the camera maths.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ W: e.contentRect.width, H: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mounted, mobile]);

  // Put the marker and solid track where they belong whenever nothing is travelling.
  const syncTrack = useCallback(() => {
    const p = STATIONS[currentRef.current].entry;
    markerRef.current?.setAttribute("transform", `translate(${p.x} ${p.y})`);
    hopRefs.current.forEach((el, k) => { if (el) el.style.strokeDashoffset = String(k < trail.current ? 0 : HOP_LEN[k]); });
  }, []);
  useLayoutEffect(() => { if (mounted && !mobile) syncTrack(); }, [mounted, mobile, syncTrack]);

  // Intro: once per browser session, never under reduced motion or on the mobile track.
  useEffect(() => {
    if (!mounted || mobile || reduced) return;
    if (sessionStorage.getItem(INTRO_KEY)) return;
    // Mark it seen inside the timer so a StrictMode double effect doesn't swallow the intro.
    const a = setTimeout(() => { sessionStorage.setItem(INTRO_KEY, "1"); setIntro(true); }, 0);
    const b = setTimeout(() => setIntro(false), INTRO.end);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [mounted, mobile, reduced]);

  /** Moves the marker along the real track geometry, turning newly travelled hops solid blue. */
  const travel = useCallback((to: number) => {
    const from = currentRef.current;
    if (from === to) return;
    const id = ++travelId.current;
    currentRef.current = to;
    setCurrent(to);
    const forward = to > from;
    const path = routeRef.current;
    if (mobile || reduced || !path) {
      if (forward) trail.current = Math.max(trail.current, to);
      syncTrack();
      return;
    }
    const pts = routeBetween(from, to);
    path.setAttribute("d", polyD(pts));
    const L = path.getTotalLength();
    const hops: { k: number; start: number }[] = [];
    if (forward) {
      let acc = 0;
      for (let k = from; k < to; k++) {
        acc += polyLength(aroundStation(STATIONS[k]));
        if (k >= trail.current) hops.push({ k, start: acc });
        acc += HOP_LEN[k];
      }
    }
    const dur = clamp(L * 1.25, 650, 1700);
    const t0 = performance.now();
    const step = (now: number) => {
      if (id !== travelId.current) return;
      const t = Math.min(1, (now - t0) / dur);
      const d = easeInOut(t) * L;
      const p = path.getPointAtLength(d);
      markerRef.current?.setAttribute("transform", `translate(${p.x} ${p.y})`);
      for (const h of hops) {
        const el = hopRefs.current[h.k];
        if (el) el.style.strokeDashoffset = String(HOP_LEN[h.k] - clamp(d - h.start, 0, HOP_LEN[h.k]));
      }
      if (t < 1) requestAnimationFrame(step);
      else {
        if (forward) trail.current = Math.max(trail.current, to);
        syncTrack();
      }
    };
    requestAnimationFrame(step);
  }, [mobile, reduced, syncTrack]);

  const stopIntro = useCallback(() => setIntro(false), []);

  /** Open a station: the marker travels there, the camera follows, and the box expands into the panel. */
  const activate = useCallback((i: number) => {
    stopIntro();
    const src = mobile ? vItemRefs.current[i] : stationRefs.current[i];
    if (dock !== "station") {
      flipFrom.current = src?.getBoundingClientRect() ?? null;
      setEntering(true);
      setTimeout(() => setEntering(false), 450);
    }
    returnFocus.current = i;
    setMoving(true);
    setOpen(i);
    setDock("station");
    travel(i);
  }, [dock, mobile, stopIntro, travel]);

  const close = useCallback(() => {
    setMoving(true);
    setOpen(null);
    setDock(null);
    const i = returnFocus.current;
    setTimeout(() => {
      if (i == null) return;
      const el = mobile ? vItemRefs.current[i] : stationRefs.current[i];
      el?.focus({ preventScroll: true });
    }, 0);
  }, [mobile]);

  // Shared-layout expansion: animate the panel from the station's box (transform and opacity only).
  useLayoutEffect(() => {
    const el = dockRef.current;
    const from = flipFrom.current;
    flipFrom.current = null;
    if (!el || dock == null) return;
    if (!from || reduced) {
      animate(el, { opacity: [0, 1] }, { duration: reduced ? 0.2 : 0.3 });
    } else {
      const to = el.getBoundingClientRect();
      const sx = Math.max(0.05, from.width / to.width), sy = Math.max(0.05, from.height / to.height);
      animate(el, { x: [from.left - to.left, 0], y: [from.top - to.top, 0], scaleX: [sx, 1], scaleY: [sy, 1], opacity: [0.5, 1] }, { duration: 0.6, ease: EASE });
    }
    // Defer focus until the panel is in place so the page does not jump.
    const t = setTimeout(() => headingRef.current?.focus({ preventScroll: true }), reduced ? 0 : 320);
    return () => clearTimeout(t);
  }, [dock, open, reduced]);

  useEffect(() => {
    if (dock == null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dock, close]);

  // Lock the page behind the full-height mobile sheet.
  useEffect(() => {
    if (!mobile || dock == null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [mobile, dock]);

  function completeStation(i: number) {
    const s = STATIONS[i];
    const already = statusOf(data, s.id) === "done";
    setData((d) => ({ ...d, meta: { ...d.meta, insideTrack: { ...d.meta.insideTrack, [s.id]: { ...d.meta.insideTrack[s.id], status: "done" } } } }));
    if (!already) void fetch(`/api/resume/${draft.id}/event`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "inside_track_station_completed", payload: { station: s.id } }) });
    if (i < STATIONS.length - 1) activate(i + 1);
    else {
      close();
      setTimeout(() => finishRef.current?.focus({ preventScroll: true }), 50);
    }
  }

  async function finish() {
    await flush();
    router.push(`/build/finish?id=${draft.id}`);
  }

  const cam = cameraFor(size.W, size.H, mobile ? null : open, dock == null ? 0 : wideDock ? 0.4 : 0.46);
  const station = open != null ? STATIONS[open] : null;
  const status = station ? `Station ${station.n} of 12: ${station.title}` : `Overview. Marker at ${STATIONS[current].title}.`;

  const panel = station && (
    <div key={station.id} className={cn("it-panel-body", entering && "is-entering")}>
      <StationPanel
        station={station}
        data={data}
        setData={setData}
        industries={industries}
        onSkill={() => setPulse((p) => p + 1)}
        onComplete={() => completeStation(open!)}
        onSkip={() => activate(Math.min(open! + 1, STATIONS.length - 1))}
        isLast={open === STATIONS.length - 1}
        headingRef={headingRef}
      />
    </div>
  );
  const preview = (
    <div>
      <h2 ref={dock === "preview" ? headingRef : undefined} tabIndex={-1} className="m-0 mb-3 text-xl!">Live Preview</h2>
      <ResumePreview data={data} template={draft.templateId} order={draft.sectionOrder} label="Live resume preview" />
    </div>
  );

  const toolbar = (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <p className="m-0 mr-auto text-[15px] font-semibold text-heading" aria-live="polite">{status}</p>
      {intro && <Button variant="ghost" size="sm" onClick={stopIntro}><FastForward size={16} aria-hidden="true" /> Skip Intro</Button>}
      {!mobile && <Button variant="secondary" size="sm" onClick={close} disabled={open == null && dock == null}><MapIcon size={16} aria-hidden="true" /> Overview</Button>}
      <Button variant="secondary" size="sm" aria-pressed={dock === "preview"} onClick={() => { if (dock === "preview") close(); else { flipFrom.current = null; setOpen(null); setDock("preview"); } }}>
        <FileText size={16} aria-hidden="true" /> {dock === "preview" ? "Hide Live Preview" : "Show Live Preview"}
      </Button>
    </div>
  );

  const finishBar = (
    <div className="flex flex-wrap items-center gap-3">
      {finishable
        ? <Button ref={finishRef} variant="accent" className="fade-in" onClick={() => void finish()}><Flag size={18} aria-hidden="true" /> Finish My Resume</Button>
        : <p className="m-0 text-sm text-inverse-muted">Complete Name and Major &amp; Minor to finish.</p>}
    </div>
  );

  return (
    <BuildShell draft={draft} save={save} flush={flush} pathway="INSIDE_TRACK" title="Take the Inside Track" ownPreview>
      {toolbar}
      {!mounted ? (
        <div className="h-[calc(100dvh-340px)] min-h-[460px] bg-white" aria-busy="true" />
      ) : mobile ? (
        <MobileTrack
          statuses={statuses}
          summaries={summaries}
          current={current}
          open={open}
          onActivate={activate}
          itemRefs={vItemRefs}
          reduced={reduced}
          footer={finishBar}
        />
      ) : (
        <div ref={stageRef} className="relative h-[calc(100dvh-340px)] min-h-[460px] overflow-clip bg-white shadow-sm">
          <div
            className={cn("it-camera bg-white", moving && !reduced && "is-moving", intro && "it-intro")}
            style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})` }}
            onTransitionEnd={() => setMoving(false)}
          >
            <DotsLayer />
            <TrackMap
              statuses={statuses}
              summaries={summaries}
              open={open}
              onActivate={activate}
              stationRefs={stationRefs}
              hopRefs={hopRefs}
              markerRef={markerRef}
              routeRef={routeRef}
            />
            {intro && <IntroDraw />}
            <div className="absolute right-[30px] top-[684px] flex h-[52px] items-center" style={{ opacity: intro ? 0 : 1 }}>
              {finishable
                ? <Button ref={finishRef} variant="accent" className="fade-in" onClick={() => void finish()}><Flag size={18} aria-hidden="true" /> Finish My Resume</Button>
                : <span className="text-sm font-semibold text-white/80">Complete Name and Major &amp; Minor to finish.</span>}
            </div>
          </div>
          {dock && (
            <div
              ref={dockRef}
              role="region"
              aria-label={dock === "preview" ? "Live preview" : `${station?.title} entry panel`}
              className="absolute top-0 right-0 bottom-0 z-10 flex w-[46%] origin-top-left flex-col bg-white shadow-xl lg:w-[40%]"
            >
              <div className="flex items-center justify-end border-b border-line-subtle px-2 py-1">
                <Button variant="ghost" size="sm" onClick={close} aria-label={dock === "preview" ? "Close live preview" : "Close station and show the whole map"}><X size={18} aria-hidden="true" /> Close</Button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 md:px-6">{dock === "preview" ? <div className="pb-6">{preview}</div> : panel}</div>
            </div>
          )}
        </div>
      )}
      {mounted && mobile && dock && (
        <div ref={dockRef} role="dialog" aria-modal="true" aria-label={dock === "preview" ? "Live preview" : `${station?.title} entry panel`} className="fixed inset-0 z-[300] flex origin-top-left flex-col bg-white">
          <div className="flex items-center border-b border-line-subtle px-3 py-2">
            <Button variant="ghost" size="sm" onClick={close}><ArrowLeft size={18} aria-hidden="true" /> Back to Map</Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4">{dock === "preview" ? <div className="pb-6">{preview}</div> : panel}</div>
        </div>
      )}
      <SkillsTray data={data} pulse={pulse} className="sticky bottom-0 z-20 mt-3" />
    </BuildShell>
  );
}

function MobileTrack({ statuses, summaries, current, open, onActivate, itemRefs, reduced, footer }: {
  statuses: string[]; summaries: string[]; current: number; open: number | null; onActivate: (i: number) => void;
  itemRefs: React.RefObject<(HTMLButtonElement | null)[]>; reduced: boolean; footer: React.ReactNode;
}) {
  const markerRef = useRef<HTMLSpanElement>(null);
  const solidRef = useRef<HTMLSpanElement>(null);
  const reached = Math.max(current, ...statuses.map((s, i) => (s !== "empty" ? i : 0)));
  useLayoutEffect(() => {
    const el = itemRefs.current[current];
    if (el && markerRef.current) markerRef.current.style.transform = `translateY(${el.offsetTop + 22}px)`;
    const far = itemRefs.current[reached];
    if (far && solidRef.current) solidRef.current.style.height = `${Math.max(0, far.offsetTop + 22 - 24)}px`;
  }, [current, reached, itemRefs, statuses]);
  return (
    <div className="bg-white shadow-sm">
      <div className="px-4 pt-4">
        <p aria-hidden="true" className="m-0 font-condensed text-[44px] leading-none font-black tracking-wide text-navy">MY INSIDE TRACK</p>
      </div>
      <ol className="relative m-0 flex list-none flex-col gap-5 py-5 pr-4 pl-11" aria-label="Inside Track stations">
        <span aria-hidden="true" className="absolute top-6 bottom-6 left-[17px] w-0 border-l-[3px] border-dotted border-neutral-400" />
        <span ref={solidRef} aria-hidden="true" className="absolute top-6 left-[17px] w-[3px] origin-top bg-wu-blue" style={{ height: 0 }} />
        <span ref={markerRef} aria-hidden="true" className={cn("it-vmarker z-10", reduced && "transition-none")} />
        {STATIONS.map((s, i) => {
          const done = statuses[i] === "done";
          return (
            <li key={s.id} className={s.style === "circle" ? "flex justify-center" : undefined}>
              <button
                ref={(el) => { itemRefs.current[i] = el; }}
                type="button"
                className="it-vbox"
                data-style={s.style}
                data-done={done}
                aria-expanded={open === i}
                aria-label={`${s.title}, station ${s.n} of 12, ${done ? `complete: ${summaries[i]}` : statuses[i] === "started" ? "in progress" : "not started"}`}
                onClick={() => onActivate(i)}
              >
                <span className="block text-[17px] font-semibold">{s.title}</span>
                {s.subtitle && <span className="mt-0.5 block text-[13px] text-body">{s.subtitle}</span>}
                {done && <span className="mt-2 inline-block rounded-[3px] bg-blue-50 px-2 py-0.5 text-[13px] font-semibold">{summaries[i]}</span>}
                {done && (
                  <span aria-hidden="true" className="absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-navy">
                    <svg width="12" height="12" viewBox="-6 -6 12 12"><path d="M-4.5 0.5 L-1.5 3.5 L4.5 -3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="bg-navy px-4 py-4">
        <p className="m-0 mb-2 font-condensed text-lg font-extrabold tracking-wide text-white">CAREER DESIGN AND DEVELOPMENT</p>
        {footer}
      </div>
    </div>
  );
}
