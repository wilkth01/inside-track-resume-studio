import type { Metadata } from "next";
import { Download } from "lucide-react";
import { dashboardData, parseRange } from "@/lib/admin/dashboard";
import { AdminHeader, DemoBadge } from "@/components/admin/AdminHeader";
import { DashboardCharts } from "@/components/admin/Charts";
import { StatCard } from "@/components/ui/Boxes";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Staff Dashboard" };

const iso = (d: Date) => d.toISOString().slice(0, 10);

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; days?: string }> }) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const d = await dashboardData(range);
  const qs = `from=${iso(range.from)}&to=${iso(range.to)}`;
  const k = d.kpis;
  return (
    <>
      <AdminHeader title="Dashboard" deck={<>How students are using the studio. <DemoBadge /></>} actions={<a className="btn btn-secondary btn-sm" href={`/api/admin/csv?chart=events&${qs}`}><Download size={16} aria-hidden="true" /> Download Event Log</a>} />
      <div className="container-page flex flex-col gap-6 pb-12">
        <form className="flex flex-wrap items-end gap-3 bg-white p-4 shadow-sm" aria-label="Date range">
          <div>
            <label htmlFor="dr-from" className="field-label">From</label>
            <input id="dr-from" name="from" type="date" className="field" defaultValue={iso(range.from)} />
          </div>
          <div>
            <label htmlFor="dr-to" className="field-label">To</label>
            <input id="dr-to" name="to" type="date" className="field" defaultValue={iso(range.to)} />
          </div>
          <Button type="submit" variant="secondary">Apply Range</Button>
          <span className="flex flex-wrap gap-2 text-sm">
            <a href="/admin?days=7">Last 7 days</a><a href="/admin?days=30">Last 30 days</a><a href="/admin?days=60">Last 60 days</a>
          </span>
        </form>

        <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard value={k.activeStudents} label="Active students" />
          <StatCard value={k.reviews} label="Reviews completed" />
          <StatCard value={k.resumes} label="Resumes built" />
          <StatCard value={k.exports} label="Exports (Word and PDF)" />
          <StatCard value={k.avgScore ?? "–"} label="Average overall score" />
          <StatCard value={k.acceptance == null ? "–" : `${k.acceptance}%`} label="Suggestions accepted or edited" />
        </section>

        <DashboardCharts d={d} qs={qs} />
      </div>
    </>
  );
}
