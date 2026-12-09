import "server-only";
import { db } from "@/lib/db";
import { STATIONS } from "@/lib/insideTrack/map";
import { TEMPLATES } from "@/lib/templates/meta";
import { REVIEW_TYPE_LABELS } from "@/lib/review/band";

const DAY = 86_400_000;
const PATHWAY_LABELS: Record<string, string> = { COACH: "Coach Me", INSIDE_TRACK: "Inside Track", FORM: "Fill It In" };

export type Range = { from: Date; to: Date };

/** Parses ?from=YYYY-MM-DD&to=YYYY-MM-DD, defaulting to the last 30 days. */
export function parseRange(sp: { from?: string; to?: string; days?: string }): Range {
  const to = sp.to && !isNaN(Date.parse(sp.to)) ? new Date(Date.parse(sp.to) + DAY - 1) : new Date();
  const days = Number(sp.days) > 0 ? Number(sp.days) : 30;
  const from = sp.from && !isNaN(Date.parse(sp.from)) ? new Date(sp.from) : new Date(to.getTime() - days * DAY);
  return from > to ? { from: to, to: from } : { from, to };
}

function weekStart(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (x.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(x.getTime() - dow * DAY);
}
const wk = (d: Date) => weekStart(d).toISOString().slice(0, 10);
const label = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function weeks(r: Range) {
  const out: string[] = [];
  for (let t = weekStart(r.from).getTime(); t <= r.to.getTime(); t += 7 * DAY) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

type CritScore = { key: string; name: string; level: number };
type KwReport = { groups?: Array<{ kind: string; missing: string[] }> };

export async function dashboardData(r: Range) {
  const where = { createdAt: { gte: r.from, lte: r.to } };
  const [events, reviews, resumes, actions, rubrics] = await Promise.all([
    db.usageEvent.findMany({ where: { ...where, OR: [{ user: { role: "STUDENT" } }, { userId: null }] }, select: { userId: true, type: true, payload: true, createdAt: true } }),
    db.review.findMany({ where: { ...where, user: { role: "STUDENT" } }, select: { overallScore: true, reviewType: true, criterionScores: true, keywordReport: true, createdAt: true, rubric: { select: { version: true, appliesTo: true } } } }),
    db.resume.count({ where: { ...where, user: { role: "STUDENT" } } }),
    db.suggestionAction.findMany({ where: { ...where, action: { not: "RESTORED" } }, select: { action: true } }),
    db.rubric.findMany({ where: { publishedAt: { not: null } }, select: { version: true, appliesTo: true, publishedAt: true, name: true } }),
  ]);
  const W = weeks(r);
  const count = (type: string) => events.filter((e) => e.type === type).length;
  const p = (e: { payload: unknown }) => (e.payload ?? {}) as Record<string, unknown>;

  const kpis = {
    activeStudents: new Set(events.map((e) => e.userId).filter(Boolean)).size,
    reviews: reviews.length,
    resumes,
    exports: count("export_docx") + count("export_pdf"),
    avgScore: reviews.length ? Math.round(reviews.reduce((s, v) => s + v.overallScore, 0) / reviews.length) : null,
    acceptance: actions.length ? Math.round((actions.filter((a) => a.action !== "DISMISSED").length / actions.length) * 100) : null,
  };

  const weeklyActive = W.map((w) => ({ week: label(w), students: new Set(events.filter((e) => wk(e.createdAt) === w && e.userId).map((e) => e.userId)).size }));
  const reviewsVsBuilds = W.map((w) => ({
    week: label(w),
    reviews: events.filter((e) => e.type === "review_completed" && wk(e.createdAt) === w).length,
    builds: events.filter((e) => e.type === "build_pathway_selected" && wk(e.createdAt) === w).length,
  }));

  const tally = (xs: string[]) => { const m = new Map<string, number>(); xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1)); return m; };
  const pathwayTally = tally(events.filter((e) => e.type === "build_pathway_selected").map((e) => String(p(e).pathway)));
  const pathwayMix = Object.entries(PATHWAY_LABELS).map(([k, name]) => ({ name, count: pathwayTally.get(k) ?? 0 }));
  const typeTally = tally(reviews.map((v) => v.reviewType));
  const reviewTypeMix = Object.entries(REVIEW_TYPE_LABELS).map(([k, name]) => ({ name, count: typeTally.get(k) ?? 0 }));

  const crit = new Map<string, { name: string; sum: number; n: number }>();
  for (const v of reviews) {
    if (v.rubric.appliesTo !== "RESUME") continue;
    for (const c of (v.criterionScores as CritScore[]) ?? []) {
      const e = crit.get(c.key) ?? { name: c.name, sum: 0, n: 0 };
      e.sum += c.level; e.n += 1; e.name = c.name;
      crit.set(c.key, e);
    }
  }
  const criterionAverages = [...crit.values()].map((c) => ({ name: c.name, average: Math.round((c.sum / c.n) * 100) / 100, reviews: c.n })).sort((a, b) => a.average - b.average);

  const scoreTrend = W.map((w) => {
    const xs = reviews.filter((v) => wk(v.createdAt) === w && v.rubric.appliesTo === "RESUME");
    return { week: label(w), average: xs.length ? Math.round(xs.reduce((s, v) => s + v.overallScore, 0) / xs.length) : null, reviews: xs.length };
  });
  const versionMarkers = rubrics
    .filter((x) => x.appliesTo === "RESUME" && x.publishedAt && x.publishedAt >= weekStart(r.from) && x.publishedAt <= r.to)
    .map((x) => ({ week: label(wk(x.publishedAt!)), label: `v${x.version} published` }));

  const missing = tally(reviews.flatMap((v) => ((v.keywordReport as KwReport)?.groups ?? []).filter((g) => g.kind !== "competency").flatMap((g) => g.missing)));
  const missingKeywords = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([term, count]) => ({ term, count }));

  const stationUsers = STATIONS.map((s) => new Set(events.filter((e) => e.type === "inside_track_station_completed" && p(e).station === s.id).map((e) => e.userId)).size);
  const stationFunnel = STATIONS.map((s, i) => ({ station: s.title, students: stationUsers[i] }));

  const tplTally = tally(events.filter((e) => e.type === "template_selected").map((e) => String(p(e).templateId)));
  const templateUsage = TEMPLATES.map((t) => ({ name: t.name, count: tplTally.get(t.id) ?? 0 }));

  return { kpis, weeklyActive, reviewsVsBuilds, pathwayMix, reviewTypeMix, criterionAverages, scoreTrend, versionMarkers, missingKeywords, stationFunnel, templateUsage };
}
export type DashboardData = Awaited<ReturnType<typeof dashboardData>>;

export const CHART_KEYS = ["weeklyActive", "reviewsVsBuilds", "pathwayMix", "reviewTypeMix", "criterionAverages", "scoreTrend", "missingKeywords", "stationFunnel", "templateUsage"] as const;
export type ChartKey = (typeof CHART_KEYS)[number];
