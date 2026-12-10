import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadReviewFor } from "@/lib/review/access";
import { getCurrentUserId } from "@/lib/session";
import { ReviewResults } from "@/components/review/ReviewResults";
import type { CriterionScore, KeywordReport, StoredFeedback } from "@/lib/review/pipeline";
import { toLines } from "@/lib/resume/lines";
import { categoryScores } from "@/lib/review/categories";
import type { DocLayout } from "@/lib/review/docLayout";

export const metadata: Metadata = { title: "Review Results" };

export default async function ReviewResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const review = await loadReviewFor(id);
  if (!review) notFound();
  const prev = review.previousReviewId ? await db.review.findUnique({ where: { id: review.previousReviewId }, select: { overallScore: true, rubricVersionId: true } }) : null;
  const status: Record<string, string> = {};
  for (const a of review.actions) status[a.lineId] = a.action;
  const doc = review.documentId ? await db.sourceDocument.findUnique({ where: { id: review.documentId }, select: { filename: true, conversion: true } }) : null;
  const hasPdf = review.documentId ? (await db.sourceDocument.count({ where: { id: review.documentId, pdf: { not: null } } })) > 0 : false;
  const chat = (review.chats[0]?.messages as Array<{ role: "user" | "assistant"; content: string }> | undefined) ?? [];
  return (
    <ReviewResults
      review={{
        id: review.id,
        createdAt: review.createdAt.toISOString(),
        reviewType: review.reviewType as "RUBRIC" | "RUBRIC_KEYWORDS" | "POSTING",
        overallScore: review.overallScore,
        overallComment: review.overallComment,
        rubricName: review.rubric.name,
        rubricVersion: review.rubric.version,
        appliesTo: review.rubric.appliesTo,
        criteria: review.criterionScores as CriterionScore[],
        categories: categoryScores(review.criterionScores as CriterionScore[]),
        keywords: review.keywordReport as KeywordReport,
        feedback: review.lineFeedback as StoredFeedback[],
        sourceLines: toLines(review.sourceText),
        workingText: review.workingText ?? review.sourceText,
        previousScore: prev ? prev.overallScore : null,
        previousSameRubric: prev ? prev.rubricVersionId === review.rubricVersionId : true,
        document: doc ? { filename: doc.filename, conversion: doc.conversion, hasPdf, layout: (review.docLayout as DocLayout | null) ?? null } : null,
        postingTitle: review.posting ? `${review.posting.title}, ${review.posting.org}` : null,
      }}
      initialStatus={status}
      initialChat={chat}
      readOnly={review.userId !== (await getCurrentUserId())}
    />
  );
}
