/**
 * The Inside Track map, rebuilt from inside-track-map-1200x750.png (viewBox 1200 x 750).
 * Coordinates and connector routes were traced from the poster. The traced order differs from
 * BUILD_PLAN's default in one place: the connector runs Civic -> Extracurriculars -> Global, so the image wins.
 */
import type { ExperienceKind } from "@/lib/resume/types";

export type Pt = { x: number; y: number };
export type BoxStyle = "yellow" | "blue" | "navy" | "bracket" | "circle";
export type { StationId } from "@/lib/resume/types";
import type { StationId } from "@/lib/resume/types";

export type Station = {
  id: StationId;
  n: number;
  title: string;
  subtitle?: string;
  style: BoxStyle;
  /** rect for boxes; for the circle, x/y/w/h is its bounding square */
  x: number; y: number; w: number; h: number;
  entry: Pt;
  exit?: Pt;
  kinds?: ExperienceKind[];
  prompts: string[];
};

export const STATIONS: Station[] = [
  { id: "name", n: 1, title: "Name", style: "yellow", x: 768, y: 40, w: 390, h: 96, entry: { x: 962, y: 40 }, exit: { x: 962, y: 136 }, prompts: ["How do you want employers to address you?", "Which email do you check every day?"] },
  { id: "major", n: 2, title: "Major & Minor", style: "bracket", x: 44, y: 166, w: 146, h: 94, entry: { x: 118, y: 166 }, exit: { x: 118, y: 260 }, prompts: ["What are you studying, and when do you finish?", "Any honors or courses that match your goal?"] },
  { id: "exploring", n: 3, title: "Exploring My Options", subtitle: "I'm interested in:", style: "navy", x: 34, y: 304, w: 166, h: 104, entry: { x: 118, y: 304 }, exit: { x: 118, y: 408 }, prompts: ["Which roles or fields are you curious about?", "It's fine to be unsure. Name a few to try on."] },
  { id: "research", n: 4, title: "Research & Creative Activities", style: "yellow", x: 42, y: 521, w: 342, h: 127, entry: { x: 148, y: 521 }, exit: { x: 222, y: 521 }, kinds: ["research", "project"], prompts: ["What question or project did you work on?", "What did you make, test or present?", "Who did you work with?"] },
  { id: "paid-jobs", n: 5, title: "Paid Jobs", subtitle: "on and off campus", style: "bracket", x: 246, y: 376, w: 192, h: 107, entry: { x: 341, y: 483 }, exit: { x: 341, y: 376 }, kinds: ["job"], prompts: ["What did you do day to day?", "What were you trusted with?", "What are you proud of?"] },
  { id: "internships", n: 6, title: "Internships, Externships, & Co-ops", style: "blue", x: 260, y: 171, w: 342, h: 144, entry: { x: 260, y: 260 }, exit: { x: 602, y: 260 }, kinds: ["internship", "externship", "coop"], prompts: ["What projects did you own or support?", "What tools or methods did you use?", "What changed because of your work?"] },
  { id: "leadership", n: 7, title: "Leadership Experiences", subtitle: "Courses, workshops, & campus events", style: "navy", x: 476, y: 342, w: 191, h: 114, entry: { x: 647, y: 342 }, exit: { x: 615, y: 456 }, kinds: ["leadership"], prompts: ["What did you lead, organize or start?", "How many people were involved?", "What would not have happened without you?"] },
  { id: "civic", n: 8, title: "Civic Engagement", subtitle: "Volunteerism, service learning, advocacy, & more", style: "bracket", x: 488, y: 500, w: 209, h: 124, entry: { x: 537, y: 500 }, exit: { x: 592, y: 624 }, kinds: ["volunteer"], prompts: ["Who did you serve, and how often?", "What did you do that someone else counted on?"] },
  { id: "extracurriculars", n: 9, title: "Extracurriculars", subtitle: "Clubs, organizations, athletics, performing arts, & more", style: "yellow", x: 727, y: 195, w: 163, h: 198, entry: { x: 727, y: 212 }, exit: { x: 866, y: 393 }, kinds: ["activity"], prompts: ["Which clubs, teams or ensembles are you part of?", "What do you do there beyond showing up?"] },
  { id: "global", n: 10, title: "Global Experiences", subtitle: "Study abroad, domestic excursions, & cultural immersions", style: "blue", x: 750, y: 474, w: 192, h: 152, entry: { x: 794, y: 474 }, exit: { x: 834, y: 626 }, kinds: ["global"], prompts: ["Where did you go, and what did you do there?", "What did you learn about working across cultures?"] },
  { id: "short-term", n: 11, title: "Short-term Plans", subtitle: "First job, graduate school, travel, professional development", style: "circle", x: 966, y: 225, w: 206, h: 206, entry: { x: 1069, y: 225 }, exit: { x: 1069, y: 431 }, prompts: ["What's next after this year or after graduation?", "What kind of role or program are you aiming for?"] },
  { id: "long-term", n: 12, title: "Longer-term Plans", subtitle: "Dream careers, global explorations, engaged citizenship, life of learning", style: "bracket", x: 987, y: 477, w: 193, h: 169, entry: { x: 1035, y: 477 }, prompts: ["Where would you love to be in ten years?", "This is for you. It won't print on your resume."] },
];

/** Lead-in line from the left edge into Name, then the connector from each station to the next (11 hops). */
export const LEAD_IN: Pt[] = [{ x: 18, y: 25 }, { x: 962, y: 25 }, { x: 962, y: 40 }];
export const CONNECTORS: Pt[][] = [
  [{ x: 962, y: 136 }, { x: 962, y: 150 }, { x: 118, y: 150 }, { x: 118, y: 166 }],
  [{ x: 118, y: 260 }, { x: 118, y: 304 }],
  [{ x: 118, y: 408 }, { x: 118, y: 467 }, { x: 148, y: 467 }, { x: 148, y: 521 }],
  [{ x: 222, y: 521 }, { x: 222, y: 507 }, { x: 341, y: 507 }, { x: 341, y: 483 }],
  [{ x: 341, y: 376 }, { x: 341, y: 360 }, { x: 230, y: 360 }, { x: 230, y: 260 }, { x: 260, y: 260 }],
  [{ x: 602, y: 260 }, { x: 623, y: 260 }, { x: 623, y: 290 }, { x: 647, y: 290 }, { x: 647, y: 342 }],
  [{ x: 615, y: 456 }, { x: 615, y: 477 }, { x: 537, y: 477 }, { x: 537, y: 500 }],
  [{ x: 592, y: 624 }, { x: 592, y: 645 }, { x: 728, y: 645 }, { x: 728, y: 454 }, { x: 705, y: 454 }, { x: 705, y: 212 }, { x: 727, y: 212 }],
  [{ x: 866, y: 393 }, { x: 866, y: 445 }, { x: 794, y: 445 }, { x: 794, y: 474 }],
  [{ x: 834, y: 626 }, { x: 834, y: 654 }, { x: 962, y: 654 }, { x: 962, y: 352 }, { x: 931, y: 352 }, { x: 931, y: 182 }, { x: 978, y: 182 }, { x: 978, y: 204 }, { x: 1069, y: 204 }, { x: 1069, y: 225 }],
  [{ x: 1069, y: 431 }, { x: 1069, y: 460 }, { x: 1035, y: 460 }, { x: 1035, y: 477 }],
];

export function polyD(pts: Pt[]) {
  return pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
}
export function polyLength(pts: Pt[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return L;
}

/** Walk the station's outline from its entry to its exit, the shorter way round, so the marker never crosses the box. */
export function aroundStation(s: Station): Pt[] {
  if (!s.exit) return [s.entry];
  if (s.style === "circle") {
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2, r = s.w / 2;
    const a0 = Math.atan2(s.entry.y - cy, s.entry.x - cx), a1 = Math.atan2(s.exit.y - cy, s.exit.x - cx);
    let d = a1 - a0;
    while (d <= -Math.PI) d += 2 * Math.PI;
    while (d > Math.PI) d -= 2 * Math.PI;
    if (Math.abs(Math.abs(d) - Math.PI) < 1e-6) d = Math.PI; // top to bottom: go round the right side, away from the track
    const n = 24;
    return Array.from({ length: n + 1 }, (_, i) => ({ x: cx + r * Math.cos(a0 + (d * i) / n), y: cy + r * Math.sin(a0 + (d * i) / n) }));
  }
  const per = 2 * (s.w + s.h);
  const t = (p: Pt) => {
    if (Math.abs(p.y - s.y) < 1) return p.x - s.x;
    if (Math.abs(p.x - (s.x + s.w)) < 1) return s.w + (p.y - s.y);
    if (Math.abs(p.y - (s.y + s.h)) < 1) return s.w + s.h + (s.x + s.w - p.x);
    return 2 * s.w + s.h + (s.y + s.h - p.y);
  };
  const corners = [{ t: 0, p: { x: s.x, y: s.y } }, { t: s.w, p: { x: s.x + s.w, y: s.y } }, { t: s.w + s.h, p: { x: s.x + s.w, y: s.y + s.h } }, { t: 2 * s.w + s.h, p: { x: s.x, y: s.y + s.h } }];
  const a = t(s.entry), b = t(s.exit);
  const fwd = (b - a + per) % per;
  const out: Pt[] = [s.entry];
  if (fwd <= per - fwd) {
    for (const k of [...corners, ...corners.map((c) => ({ t: c.t + per, p: c.p }))]) if (k.t > a && k.t < a + fwd) out.push(k.p);
  } else {
    const back = per - fwd;
    for (const k of [...corners, ...corners.map((c) => ({ t: c.t - per, p: c.p }))].sort((m, n) => n.t - m.t)) if (k.t < a && k.t > a - back) out.push(k.p);
  }
  out.push(s.exit);
  return out;
}

/** Path the marker follows from station i to station j along the track (the track is a single line, so this is the shortest route). */
export function routeBetween(i: number, j: number): Pt[] {
  if (i === j) return [STATIONS[i].entry];
  const lo = Math.min(i, j), hi = Math.max(i, j);
  const pts: Pt[] = [];
  for (let k = lo; k < hi; k++) {
    pts.push(...aroundStation(STATIONS[k]), ...CONNECTORS[k]);
  }
  const clean = pts.filter((p, n) => n === 0 || p.x !== pts[n - 1].x || p.y !== pts[n - 1].y);
  return i < j ? clean : clean.reverse();
}

export function stationCenter(s: Station): Pt {
  return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
}

/** Where each station sits along the intro draw (LEAD_IN + connectors), as a 0..1 fraction, for box fade timing. */
export function introTimings() {
  const lens = [polyLength(LEAD_IN), ...CONNECTORS.map(polyLength)];
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  const stationAt: number[] = [];
  const segStart: number[] = [];
  lens.forEach((L, i) => {
    segStart.push(acc / total);
    acc += L;
    stationAt[i] = acc / total;
  });
  return { total, lens, stationAt, segStart };
}
