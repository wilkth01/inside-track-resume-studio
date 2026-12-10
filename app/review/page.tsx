import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { SectionHeading } from "@/components/ui/Typography";
import { BetaNotice } from "@/components/review/BetaNotice";
import { ReviewStart } from "@/components/review/ReviewStart";

export const metadata: Metadata = { title: "Review My Resume" };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ resume?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const [resumes, lists, postings] = await Promise.all([
    user ? db.resume.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true, updatedAt: true } }) : [],
    db.keywordList.findMany({ where: { category: "INDUSTRY" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.jobPosting.findMany({ where: { savedByAdmin: true }, orderBy: { createdAt: "asc" }, select: { id: true, title: true, org: true } }),
  ]);
  return (
    <div className="bg-sunken">
      <div className="dot-grid border-b border-line-subtle">
        <div className="container-page py-10 md:py-14">
          <SectionHeading as="h1" eyebrow="Review Path" title="Review My Resume" deck="Add your resume, pick the kind of review you want, and get line-by-line feedback built on Career Design & Development's rubric." className="mb-0" />
        </div>
      </div>
      <div className="container-page py-10">
        <BetaNotice />
        <ReviewStart
          resumes={resumes.map((r) => ({ id: r.id, title: r.title, updated: r.updatedAt.toISOString() }))}
          lists={lists}
          postings={postings}
          initialResumeId={sp.resume && resumes.some((r) => r.id === sp.resume) ? sp.resume : undefined}
        />
      </div>
    </div>
  );
}
