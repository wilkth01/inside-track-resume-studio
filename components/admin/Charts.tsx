"use client";

import { useId, useState, type ReactNode } from "react";
import { Download, Table2, BarChart3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardData } from "@/lib/admin/dashboard";

// Brand tokens: WU Blue primary, Light Blue secondary, Navy text, yellow only as a highlight marker.
const C = { primary: "#0072bc", secondary: "#7bafde", text: "#00053e", grid: "#e3e7ee", muted: "#5b6577", yellow: "#ffe500" };
const axis = { tick: { fill: C.muted, fontSize: 12 }, axisLine: { stroke: C.grid }, tickLine: false } as const;
const tooltip = { cursor: { fill: "rgba(0,114,188,0.06)", stroke: C.grid }, contentStyle: { border: `1px solid ${C.grid}`, borderRadius: 0, fontSize: 13, color: C.text }, labelStyle: { fontWeight: 600, color: C.text } } as const;

type Col = { key: string; label: string };

/** Chart card with a data-table alternative and a CSV download for the same rows. */
function ChartCard({ title, deck, csvHref, rows, cols, children, wide }: { title: string; deck?: string; csvHref: string; rows: Array<Record<string, unknown>>; cols: Col[]; children: ReactNode; wide?: boolean }) {
  const [table, setTable] = useState(false);
  const id = useId();
  return (
    <section aria-labelledby={id} className={`bg-white p-5 shadow-sm ${wide ? "lg:col-span-2" : ""}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={id} className="m-0 text-lg!">{title}</h2>
          {deck && <p className="m-0 mt-0.5 text-sm text-secondary">{deck}</p>}
        </div>
        <div className="flex gap-1">
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={table} onClick={() => setTable((t) => !t)}>
            {table ? <BarChart3 size={16} aria-hidden="true" /> : <Table2 size={16} aria-hidden="true" />} {table ? "Show Chart" : "Show Table"}
          </button>
          <a className="btn btn-ghost btn-sm" href={csvHref} aria-label={`Download CSV: ${title}`}><Download size={16} aria-hidden="true" /> CSV</a>
        </div>
      </div>
      {table ? (
        <div className="max-h-[300px] overflow-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{title}</caption>
            <thead><tr className="border-b-2 border-navy">{cols.map((c) => <th key={c.key} scope="col" className="px-3 py-2 font-semibold text-heading">{c.label}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line-subtle">{cols.map((c) => <td key={c.key} className="px-3 py-1.5">{r[c.key] == null ? "–" : String(r[c.key])}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="h-[260px]" role="img" aria-label={`${title}. Use Show Table for the numbers.`}>{children}</div>
      )}
    </section>
  );
}

function HBars({ data, x, y, color = C.primary, domain }: { data: Array<Record<string, unknown>>; x: string; y: string; color?: string; domain?: [number, number] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 36, top: 4, bottom: 4 }} barCategoryGap={4}>
        <CartesianGrid horizontal={false} stroke={C.grid} />
        <XAxis type="number" {...axis} domain={domain ?? [0, "auto"]} allowDecimals={!!domain} />
        <YAxis type="category" dataKey={y} {...axis} width={150} interval={0} />
        <Tooltip {...tooltip} />
        <Bar dataKey={x} fill={color} radius={[0, 4, 4, 0]} isAnimationActive={false} maxBarSize={22}>
          <LabelList dataKey={x} position="right" fill={C.text} fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function VBars({ data, x, y }: { data: Array<Record<string, unknown>>; x: string; y: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 18, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke={C.grid} />
        <XAxis dataKey={x} {...axis} interval={0} />
        <YAxis {...axis} allowDecimals={false} width={36} />
        <Tooltip {...tooltip} />
        <Bar dataKey={y} fill={C.primary} radius={[4, 4, 0, 0]} isAnimationActive={false} maxBarSize={56}>
          <LabelList dataKey={y} position="top" fill={C.text} fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Horizontal funnel: bars centred on one axis, narrowing as students drop off. */
function Funnel({ data }: { data: DashboardData["stationFunnel"] }) {
  const max = Math.max(1, ...data.map((d) => d.students));
  return (
    <ol className="m-0 flex h-full list-none flex-col justify-between p-0">
      {data.map((d, i) => (
        <li key={d.station} className="grid grid-cols-[150px_1fr_40px] items-center gap-2 text-xs">
          <span className="truncate text-secondary" title={d.station}>{i + 1}. {d.station}</span>
          <span className="flex justify-center" title={`${d.station}: ${d.students} students`}>
            <span className="block h-3.5 rounded-[2px]" style={{ width: `${(d.students / max) * 100}%`, minWidth: d.students ? 3 : 0, background: i < 2 ? C.primary : C.secondary }} />
          </span>
          <span className="text-right font-semibold text-heading tabular-nums">{d.students}</span>
        </li>
      ))}
    </ol>
  );
}

export function DashboardCharts({ d, qs }: { d: DashboardData; qs: string }) {
  const csv = (k: string) => `/api/admin/csv?chart=${k}&${qs}`;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <ChartCard title="Weekly Active Students" csvHref={csv("weeklyActive")} rows={d.weeklyActive} cols={[{ key: "week", label: "Week of" }, { key: "students", label: "Students" }]}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={d.weeklyActive} margin={{ left: 0, right: 16, top: 10, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="week" {...axis} />
            <YAxis {...axis} allowDecimals={false} width={36} />
            <Tooltip {...tooltip} />
            <Line dataKey="students" name="Students" stroke={C.primary} strokeWidth={2} dot={{ r: 4, fill: C.primary, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Reviews vs Builds per Week" csvHref={csv("reviewsVsBuilds")} rows={d.reviewsVsBuilds} cols={[{ key: "week", label: "Week of" }, { key: "reviews", label: "Reviews" }, { key: "builds", label: "Builds" }]}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={d.reviewsVsBuilds} margin={{ left: 0, right: 8, top: 10, bottom: 4 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="week" {...axis} />
            <YAxis {...axis} allowDecimals={false} width={36} />
            <Tooltip {...tooltip} />
            <Legend iconType="square" wrapperStyle={{ fontSize: 13, color: C.text }} />
            <Bar dataKey="reviews" name="Reviews" fill={C.primary} radius={[4, 4, 0, 0]} isAnimationActive={false} maxBarSize={28} />
            <Bar dataKey="builds" name="Builds" fill={C.secondary} radius={[4, 4, 0, 0]} isAnimationActive={false} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Where Students Struggle" deck="Average criterion level (1-4), lowest first. Use this to decide what the rubric and workshops should target." csvHref={csv("criterionAverages")} rows={d.criterionAverages} cols={[{ key: "name", label: "Criterion" }, { key: "average", label: "Average level" }, { key: "reviews", label: "Reviews" }]} wide>
        <HBars data={d.criterionAverages} x="average" y="name" domain={[0, 4]} />
      </ChartCard>

      <ChartCard title="Average Score by Rubric Version" deck="Weekly average overall score. Dashed lines mark when a rubric version was published." csvHref={csv("scoreTrend")} rows={d.scoreTrend} cols={[{ key: "week", label: "Week of" }, { key: "average", label: "Average score" }, { key: "reviews", label: "Reviews" }]}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={d.scoreTrend} margin={{ left: 0, right: 16, top: 22, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="week" {...axis} />
            <YAxis {...axis} domain={[0, 100]} width={36} />
            <Tooltip {...tooltip} />
            {d.versionMarkers.map((m) => <ReferenceLine key={m.label} x={m.week} stroke={C.text} strokeDasharray="4 3" label={{ value: m.label, position: "insideTopRight", fill: C.text, fontSize: 12 }} />)}
            <Line dataKey="average" name="Average score" stroke={C.primary} strokeWidth={2} connectNulls dot={{ r: 4, fill: C.primary, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Most-Missing Keywords" deck="Industry and posting terms most often missing from reviewed resumes (top 15)." csvHref={csv("missingKeywords")} rows={d.missingKeywords} cols={[{ key: "term", label: "Keyword" }, { key: "count", label: "Reviews missing it" }]}>
        <HBars data={d.missingKeywords} x="count" y="term" />
      </ChartCard>

      <ChartCard title="Inside Track Station Completion" deck="Students completing each station, in track order." csvHref={csv("stationFunnel")} rows={d.stationFunnel} cols={[{ key: "station", label: "Station" }, { key: "students", label: "Students" }]}>
        <Funnel data={d.stationFunnel} />
      </ChartCard>

      <ChartCard title="Build Pathway Mix" csvHref={csv("pathwayMix")} rows={d.pathwayMix} cols={[{ key: "name", label: "Pathway" }, { key: "count", label: "Times chosen" }]}>
        <VBars data={d.pathwayMix} x="name" y="count" />
      </ChartCard>

      <ChartCard title="Review Type Mix" csvHref={csv("reviewTypeMix")} rows={d.reviewTypeMix} cols={[{ key: "name", label: "Review type" }, { key: "count", label: "Reviews" }]}>
        <VBars data={d.reviewTypeMix} x="name" y="count" />
      </ChartCard>

      <ChartCard title="Template Usage" csvHref={csv("templateUsage")} rows={d.templateUsage} cols={[{ key: "name", label: "Template" }, { key: "count", label: "Times chosen" }]}>
        <VBars data={d.templateUsage} x="name" y="count" />
      </ChartCard>
    </div>
  );
}
