import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PostButton } from "@/components/admin/SmallActions";
import { SuggestionQueue } from "@/components/admin/KeywordEditor";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/admin/keywords";

export const metadata: Metadata = { title: "Keywords" };

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function KeywordsPage() {
  const [lists, suggestions, refreshed] = await Promise.all([
    db.keywordList.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { keywords: true } } } }),
    db.keywordSuggestion.findMany({ where: { status: "PENDING" }, orderBy: [{ count: "desc" }, { term: "asc" }] }),
    db.appState.findUnique({ where: { key: "suggestionsRefreshedAt" } }),
  ]);
  const postings = await db.jobPosting.findMany({ select: { id: true, title: true, org: true } });
  const postingName = (id: string) => { const p = postings.find((x) => x.id === id); return p ? `${p.title} (${p.org})` : null; };
  return (
    <>
      <AdminHeader title="Keywords" deck="These lists drive keyword coverage, action-verb checks and weak-phrase flags in every review. Changes apply to the next review." />
      <div className="container-page grid gap-8 pb-12 lg:grid-cols-[1fr_1fr]">
        <div className="flex flex-col gap-6">
          {CATEGORY_ORDER.map((cat) => {
            const rows = lists.filter((l) => l.category === cat);
            if (!rows.length) return null;
            return (
              <section key={cat} aria-labelledby={`cat-${cat}`} className="bg-white p-5 shadow-sm">
                <h2 id={`cat-${cat}`} className="m-0 mb-3 text-2xl!">{CATEGORY_LABELS[cat]}</h2>
                <table className="w-full border-collapse text-left text-[15px]">
                  <caption className="sr-only">{CATEGORY_LABELS[cat]}</caption>
                  <thead><tr className="border-b-2 border-navy text-sm"><th scope="col" className="px-3 py-2">List</th><th scope="col" className="px-3 py-2">Terms</th><th scope="col" className="px-3 py-2">Updated</th></tr></thead>
                  <tbody>
                    {rows.map((l) => (
                      <tr key={l.id} className="border-b border-line-subtle">
                        <td className="px-3 py-2"><Link href={`/admin/keywords/${l.id}`}>{l.name}</Link></td>
                        <td className="px-3 py-2">{l._count.keywords}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{fmt(l.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            );
          })}
        </div>
        <section aria-labelledby="sugg-h" className="self-start bg-white p-5 shadow-sm">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h2 id="sugg-h" className="m-0 text-2xl!">Suggested Terms ({suggestions.length})</h2>
            <PostButton url="/api/admin/suggestions/refresh" size="sm" variant="secondary">Refresh Suggestions</PostButton>
          </div>
          <p className="m-0 mb-2 text-sm text-secondary">
            Terms from analyzed job postings that appear in no list. Nothing is added until you approve it.
            {refreshed && <> Last refreshed {fmt(new Date(refreshed.value))}.</>}
          </p>
          <SuggestionQueue
            lists={CATEGORY_ORDER.flatMap((c) => lists.filter((l) => l.category === c).map((l) => ({ id: l.id, name: l.name, group: CATEGORY_LABELS[c] })))}
            items={suggestions.map((s) => ({ id: s.id, term: s.term, count: s.count, reason: s.reason, targetListId: s.targetListId, postings: ((s.sourcePostingIds as string[]) ?? []).map(postingName).filter((x): x is string => !!x) }))}
          />
        </section>
      </div>
    </>
  );
}
