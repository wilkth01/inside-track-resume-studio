import { db } from "@/lib/db";
import { adminGuard } from "@/lib/admin/auth";
import { CHART_KEYS, dashboardData, parseRange, type ChartKey } from "@/lib/admin/dashboard";
import { csvResponse, toCsv } from "@/lib/admin/csv";
import { jsonError } from "@/lib/api";

/** CSV for any dashboard chart, or the raw event log (?chart=events), for the same date range. */
export async function GET(req: Request) {
  const denied = await adminGuard();
  if (denied) return denied;
  const sp = Object.fromEntries(new URL(req.url).searchParams) as Record<string, string>;
  const range = parseRange(sp);
  const stamp = `${range.from.toISOString().slice(0, 10)}_to_${range.to.toISOString().slice(0, 10)}`;
  if (sp.chart === "events") {
    const events = await db.usageEvent.findMany({ where: { createdAt: { gte: range.from, lte: range.to } }, orderBy: { createdAt: "asc" }, include: { user: { select: { email: true, name: true } } } });
    return csvResponse(`events_${stamp}`, toCsv(events.map((e) => ({ time: e.createdAt, type: e.type, user: e.user?.name ?? "", email: e.user?.email ?? "", payload: e.payload })), ["time", "type", "user", "email", "payload"]));
  }
  if (!CHART_KEYS.includes(sp.chart as ChartKey)) return jsonError("Unknown chart.", 400);
  const d = await dashboardData(range);
  return csvResponse(`${sp.chart}_${stamp}`, toCsv(d[sp.chart as ChartKey] as Array<Record<string, unknown>>));
}
