"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import type { UserRow } from "@/lib/admin/users";

type Key = "name" | "email" | "classYear" | "major" | "firstSeen" | "lastSeen" | "sessions" | "reviews" | "builds" | "exports";
const COLS: Array<{ key: Key; label: string; num?: boolean }> = [
  { key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "classYear", label: "Class Year" }, { key: "major", label: "Major" },
  { key: "firstSeen", label: "First Seen" }, { key: "lastSeen", label: "Last Seen" },
  { key: "sessions", label: "Sessions", num: true }, { key: "reviews", label: "Reviews", num: true }, { key: "builds", label: "Builds", num: true }, { key: "exports", label: "Exports", num: true },
];
const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function UsersTable({ rows }: { rows: UserRow[] }) {
  const [q, setQ] = useState("");
  const [year, setYear] = useState("");
  const [major, setMajor] = useState("");
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "lastSeen", dir: -1 });
  const years = useMemo(() => [...new Set(rows.map((r) => r.classYear).filter(Boolean))].sort(), [rows]);
  const majors = useMemo(() => [...new Set(rows.map((r) => r.major).filter(Boolean))].sort(), [rows]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows
      .filter((r) => (!t || r.name.toLowerCase().includes(t) || r.email.toLowerCase().includes(t)) && (!year || r.classYear === year) && (!major || r.major === major))
      .sort((a, b) => {
        const x = a[sort.key], y = b[sort.key];
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
      });
  }, [rows, q, year, major, sort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 bg-white p-4 shadow-sm">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="u-q" className="field-label">Search Name or Email</label>
          <input id="u-q" type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div>
          <label htmlFor="u-year" className="field-label">Class Year</label>
          <select id="u-year" className="field" value={year} onChange={(e) => setYear(e.target.value)}><option value="">All years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        </div>
        <div>
          <label htmlFor="u-major" className="field-label">Major</label>
          <select id="u-major" className="field" value={major} onChange={(e) => setMajor(e.target.value)}><option value="">All majors</option>{majors.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <a className="btn btn-secondary" href="/api/admin/users"><Download size={18} aria-hidden="true" /> Download CSV</a>
      </div>
      <p className="m-0 text-sm text-secondary" aria-live="polite">{shown.length} of {rows.length} students</p>
      <div className="overflow-x-auto bg-white shadow-sm">
        <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
          <caption className="sr-only">Students. Select a column header to sort.</caption>
          <thead>
            <tr className="border-b-2 border-navy">
              {COLS.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={c.num ? "text-right" : ""}>
                  <button type="button" className="flex w-full cursor-pointer items-center gap-1 border-0 bg-transparent px-3 py-2.5 font-semibold text-heading" style={{ justifyContent: c.num ? "flex-end" : "flex-start" }} onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : c.num || c.key.endsWith("Seen") ? -1 : 1 }))}>
                    {c.label}{sort.key === c.key && (sort.dir === 1 ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-b border-line-subtle hover:bg-blue-50">
                <td className="px-3 py-2"><Link href={`/admin/users/${r.id}`}>{r.name}</Link></td>
                <td className="px-3 py-2">{r.email}</td>
                <td className="px-3 py-2">{r.classYear}</td>
                <td className="px-3 py-2">{r.major}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmt(r.firstSeen)}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmt(r.lastSeen)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.sessions}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.reviews}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.builds}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.exports}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
