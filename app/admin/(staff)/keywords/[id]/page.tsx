import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { KeywordEditor } from "@/components/admin/KeywordEditor";
import { CATEGORY_LABELS } from "@/lib/admin/keywords";

export const metadata: Metadata = { title: "Keyword List" };

const HELP: Record<string, string> = {
  INDUSTRY: "Used for industry coverage in rubric-and-keywords reviews, and as vocabulary when matching posting requirements.",
  COMPETENCY: "Career-readiness competencies the review looks for.",
  ACTION_VERB: "Bullets that start with one of these count as strong openings.",
  WEAK_PHRASE: "Flagged in line feedback, with the suggested alternative.",
};
const REPLACEMENT: Record<string, string | null> = { WEAK_PHRASE: "Suggested Alternative", ACTION_VERB: "Verb Category", INDUSTRY: null, COMPETENCY: null };

export default async function KeywordListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const list = await db.keywordList.findUnique({ where: { id }, include: { keywords: { orderBy: { term: "asc" } } } });
  if (!list) notFound();
  return (
    <>
      <AdminHeader
        title={list.name}
        deck={<>{CATEGORY_LABELS[list.category]}. {HELP[list.category]} Updated {list.updatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.</>}
        actions={<Link href="/admin/keywords">Back to Keywords</Link>}
      />
      <div className="container-page pb-12">
        <KeywordEditor listId={list.id} replacementLabel={REPLACEMENT[list.category] ?? null} terms={list.keywords.map((k) => ({ id: k.id, term: k.term, synonyms: (k.synonyms as string[]) ?? [], weight: k.weight, replacement: k.replacement }))} />
      </div>
    </>
  );
}
