import type { Metadata } from "next";
import { db } from "@/lib/db";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AddPosting, PostingList } from "@/components/admin/PostingsEditor";
import type { PostingAnalysis } from "@/lib/llm/prompts/analyzePosting";

export const metadata: Metadata = { title: "Postings" };

export default async function PostingsPage() {
  const postings = await db.jobPosting.findMany({ orderBy: [{ savedByAdmin: "desc" }, { createdAt: "desc" }], include: { _count: { select: { reviews: true } } } });
  const rows = postings.map((p) => {
    const a = p.analysis as PostingAnalysis | null;
    return { id: p.id, title: p.title, org: p.org, sample: p.savedByAdmin, created: p.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), reviews: p._count.reviews, required: a?.requiredSkills ?? [], preferred: a?.preferredSkills ?? [], keywords: a?.keywords ?? [], level: a?.level ?? "Not analyzed" };
  });
  const samples = rows.filter((r) => r.sample).length;
  return (
    <>
      <AdminHeader title="Postings" deck={`Job postings used in reviews. ${samples} are offered to students as samples; the rest were pasted by students. New terms in these postings feed the keyword suggestions.`} />
      <div className="container-page grid gap-6 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-start">
        <section aria-labelledby="add-posting" className="bg-white p-5 shadow-sm">
          <h2 id="add-posting" className="m-0 mb-3 text-2xl!">Add a Sample Posting</h2>
          <AddPosting />
        </section>
        <section aria-labelledby="all-postings" className="bg-white p-5 shadow-sm">
          <h2 id="all-postings" className="m-0 mb-1 text-2xl!">All Postings ({rows.length})</h2>
          <PostingList rows={rows} />
        </section>
      </div>
    </>
  );
}
