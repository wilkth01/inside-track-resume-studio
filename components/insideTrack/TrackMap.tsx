"use client";

import { forwardRef, useEffect, useRef, type CSSProperties, type KeyboardEvent, type Ref } from "react";
import { CONNECTORS, LEAD_IN, STATIONS, introTimings, polyD, polyLength, type Station } from "@/lib/insideTrack/map";
import type { StationStatus } from "@/lib/insideTrack/stations";

export const INTRO = { dots: 0, title: 400, draw: 900, drawMs: 1800, marker: 2800, end: 3300 };
const T = introTimings();
export const HOP_LEN = CONNECTORS.map(polyLength);
const FULL_TRACK = [polyD(LEAD_IN), ...CONNECTORS.map(polyD)].join(" ");
const BANDS = Array.from({ length: 10 }, (_, i) => i);

const STROKE: Record<Station["style"], string> = { yellow: "var(--wu-yellow)", blue: "var(--wu-blue)", navy: "var(--wu-dark-blue)", bracket: "var(--wu-blue)", circle: "var(--wu-dark-blue)" };

function Bracket({ s, w }: { s: Station; w: number }) {
  const L = 14;
  const { x, y } = s, r = s.x + s.w, b = s.y + s.h;
  const d = `M${x} ${y + L} V${y} H${x + L} M${r - L} ${y} H${r} V${y + L} M${r} ${b - L} V${b} H${r - L} M${x + L} ${b} H${x} V${b - L}`;
  return <path d={d} fill="none" stroke={STROKE.bracket} strokeWidth={w} strokeLinecap="square" className="it-stroke" />;
}

function Shape({ s, done }: { s: Station; done: boolean }) {
  const w = done ? 6 : 3;
  if (s.style === "circle") return <circle cx={s.x + s.w / 2} cy={s.y + s.h / 2} r={s.w / 2} fill="#fff" stroke={STROKE.circle} strokeWidth={w} className="it-stroke" />;
  if (s.style === "bracket") return (<><rect x={s.x} y={s.y} width={s.w} height={s.h} fill="#fff" /><Bracket s={s} w={done ? 4 : 2} /></>);
  return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.id === "name" ? 14 : 10} fill="#fff" stroke={STROKE[s.style]} strokeWidth={w} className="it-stroke" />;
}

export type TrackMapProps = {
  statuses: StationStatus[];
  summaries: string[];
  open: number | null;
  onActivate: (i: number) => void;
  stationRefs: React.RefObject<(SVGGElement | null)[]>;
  hopRefs: React.RefObject<(SVGPathElement | null)[]>;
  markerRef: Ref<SVGGElement>;
  routeRef: Ref<SVGPathElement>;
};

/**
 * The dotted ground, outside the SVG. For the intro wave, solid white diagonal strips fade out over it
 * (opacity only). Fading ten clipped copies of the dots instead measured at about 30fps; solid strips hold 60.
 */
export function DotsLayer() {
  const w = 196 / Math.SQRT2;
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[670px] overflow-hidden">
      <div className="it-dots" />
      <div className="it-wipe absolute top-0 left-0 origin-top-left rotate-45">
        {BANDS.map((i) => <div key={i} className="it-band absolute bg-white" style={{ left: i * w, top: -870, width: w + 1, height: 1360, "--d": `${i * 60}ms` } as CSSProperties} />)}
      </div>
    </div>
  );
}

/**
 * The intro line, in its own SVG layer and driven by requestAnimationFrame (like marker travel):
 * a CSS stroke-dashoffset animation on this path measured at about 30fps in a headless trace; this holds 60.
 */
export function IntroDraw() {
  const ref = useRef<SVGPathElement>(null);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + INTRO.draw;
    const step = (now: number) => {
      const t = clamp01((now - t0) / INTRO.drawMs);
      if (ref.current) ref.current.style.strokeDashoffset = String(T.total * (1 - t));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <svg viewBox="0 0 1200 750" width={1200} height={750} aria-hidden="true" className="pointer-events-none absolute inset-0 will-change-transform">
      <path ref={ref} d={FULL_TRACK} fill="none" stroke="var(--neutral-400)" strokeWidth="2" strokeLinejoin="round" strokeDasharray={`${T.total} ${T.total}`} strokeDashoffset={T.total} />
    </svg>
  );
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The poster rebuilt as SVG (viewBox 1200 x 750). The PNG is only a reference; nothing here is an image. */
export const TrackMap = forwardRef<SVGSVGElement, TrackMapProps>(function TrackMap({ statuses, summaries, open, onActivate, stationRefs, hopRefs, markerRef, routeRef }, ref) {
  const onKey = (i: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onActivate(i); }
  };
  return (
    <svg ref={ref} viewBox="0 0 1200 750" width={1200} height={750} className="it-map relative" role="group" aria-label="My Inside Track map">
      <defs>
      </defs>


      <g aria-hidden="true" className="it-title">
        <rect x="58" y="34" width="664" height="108" fill="#fff" />
        <text x="76" y="129" textLength="628" lengthAdjust="spacingAndGlyphs" className="it-title-text" stroke="var(--wu-dark-blue)" strokeWidth="5" strokeLinejoin="round">MY INSIDE TRACK</text>
        <text x="76" y="129" textLength="628" lengthAdjust="spacingAndGlyphs" className="it-title-text" fill="var(--wu-dark-blue)" stroke="#fff" strokeWidth="1.1" strokeLinejoin="round">MY INSIDE TRACK</text>
      </g>

      {/* Track: dotted gray until travelled, then solid royal blue. */}
      {/* Intro: a solid line draws along the route (stroke-dashoffset), then hands over to the dotted track. */}
      <g aria-hidden="true" className="it-track">
        <path d={FULL_TRACK} fill="none" stroke="var(--neutral-400)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.1 6.5" />
        <path d={polyD(LEAD_IN)} fill="none" stroke="var(--wu-blue)" strokeWidth="3" strokeLinejoin="round" />
        {CONNECTORS.map((c, k) => (
          <path
            key={k}
            ref={(el) => { hopRefs.current[k] = el; }}
            d={polyD(c)}
            fill="none"
            stroke="var(--wu-blue)"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeDasharray={HOP_LEN[k]}
            strokeDashoffset={HOP_LEN[k]}
          />
        ))}
        <path d="M113 158 L118 166 L123 158" fill="none" stroke="var(--wu-blue)" strokeWidth="2" />
      </g>
      <path ref={routeRef} d="M0 0" fill="none" stroke="none" />

      {STATIONS.map((s, i) => {
        const done = statuses[i] === "done";
        // The name comes from the visible box text plus a screen-reader-only status, so voice-control users can say what they see.
        const status = done ? "complete" : statuses[i] === "started" ? "in progress" : "not started";
        const pad = s.style === "circle" ? 34 : 14;
        return (
          <g
            key={s.id}
            ref={(el) => { stationRefs.current[i] = el; }}
            role="button"
            tabIndex={0}
            aria-expanded={open === i}
            data-station={s.id}
            className="it-station"
            onClick={() => onActivate(i)}
            onKeyDown={onKey(i)}
            style={{ "--d": `${Math.round(INTRO.draw + T.stationAt[i] * INTRO.drawMs - 120)}ms` } as CSSProperties}
          >
            {s.style === "circle"
              ? <circle cx={s.x + s.w / 2} cy={s.y + s.h / 2} r={s.w / 2 + 7} className="it-ring" />
              : <rect x={s.x - 7} y={s.y - 7} width={s.w + 14} height={s.h + 14} rx={14} className="it-ring" />}
            <Shape s={s} done={done} />
            <foreignObject x={s.x + pad} y={s.y + (s.style === "circle" ? 30 : 8)} width={s.w - pad * 2} height={s.h - (s.style === "circle" ? 50 : 14)}>
              <div className="it-label">
                <div className="it-label-title">{s.title}</div>
                {s.subtitle && <div className="it-label-sub">{s.subtitle}</div>}
                {done && summaries[i] && <div className="it-label-sum">{summaries[i]}</div>}
                <span className="sr-only">, station {s.n} of 12, {status}</span>
              </div>
            </foreignObject>
            {done && (
              <g className="fade-in" transform={`translate(${s.style === "circle" ? s.x + s.w * 0.86 : s.x + s.w - 2} ${s.style === "circle" ? s.y + s.h * 0.14 : s.y + 2})`}>
                <circle r="12" fill="var(--wu-dark-blue)" stroke="#fff" strokeWidth="2" />
                <path d="M-5 0.5 L-1.5 4 L5.5 -3.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}

      <g ref={markerRef} className="it-marker" aria-hidden="true">
        <circle r="15" className="it-halo" />
        <circle r="7" fill="var(--wu-yellow)" stroke="var(--wu-dark-blue)" strokeWidth="2" />
      </g>

      <g aria-hidden="true">
        <rect x="0" y="670" width="1200" height="80" fill="var(--wu-dark-blue)" />
        <text x="36" y="716" className="it-footer-text">CAREER DESIGN AND DEVELOPMENT</text>
      </g>
    </svg>
  );
});
