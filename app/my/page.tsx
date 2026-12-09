import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, ClipboardCheck } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { isGuestEmail } from "@/lib/account";
import { SectionHeading } from "@/components/ui/Typography";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DeleteResume } from "@/components/account/ResumeActions";
import { TEMPLATES } from "@/lib/templates/meta";
import { REVIEW_TYPE_LABELS, scoreBand } from "@/lib/review/band";

export const metadata: Metadata = { title: "My Resumes" };

const PATHWAY: Record<string, { label: string; href: string }> = {
  COACH: { label: "Coach Me", href: "/build/coach" },
  INSIDE_TRACK: { label: "Inside Track", href: "/build/inside-track" },
  FORM: { label: "Fill It In", href: "/build/form" },
  UPLOAD: { label: "Fill It In", href: "/build/form" },
};
const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function MyPage() {
  const user = await getCurrentUser();
  const [resumes, reviews] = user
    ? await Promise.all([
        db.resume.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
        db.review.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true, overallScore: true, reviewType: true, sourceText: true, resume: { select: { title: true } } } }),
      ])
    : [[], []];
  const guest = user ? isGuestEmail(user.email) : true;

  return (
    <div className="bg-sunken">
      <div className="dot-grid border-b border-line-subtle">
        <div className="container-page flex flex-wrap items-end justify-between gap-6 py-10 md:py-14">
          <SectionHeading as="h1" eyebrow={user && !guest ? user.name : "Your Work"} title="My Resumes" deck="Everything you've built and every review, in one place." className="mb-0" />
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/build?new=1"><FilePlus2 size={18} aria-hidden="true" /> Start a New Resume</ButtonLink>
            <ButtonLink href="/review" variant="secondary"><ClipboardCheck size={18} aria-hidden="true" /> Review a Resume</ButtonLink>
          </div>
        </div>
      </div>

      <div className="container-page flex flex-col gap-12 py-10">
        {guest && (
          <p className="m-0 border-l-4 border-wu-yellow bg-white px-4 py-3 text-[15px] shadow-sm">
            {user ? "You're using the tool as a guest. " : ""}<Link href="/signin">Sign in</Link> to keep your work under your name{user ? "; what you've done so far comes with you" : ""}.
          </p>
        )}

        <section aria-labelledby="res-h">
          <h2 id="res-h" className="m-0 mb-5">Saved Resumes</h2>
          {resumes.length === 0 ? (
            <EmptyState title="No Resumes Yet" body="Build one from scratch or from a resume you already have. It saves as you go." action={<ButtonLink href="/build?new=1">Build My Resume</ButtonLink>} />
          ) : (
            <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2">
              {resumes.map((r) => {
                const p = PATHWAY[r.pathway] ?? PATHWAY.FORM;
                const tpl = TEMPLATES.find((t) => t.id === r.templateId)?.name ?? "Basic";
                return (
                  <li key={r.id} className="flex flex-col gap-3 border-t-4 border-navy bg-white p-5 shadow-sm">
                    <div>
                      <h3 className="m-0 text-xl!">{r.title}</h3>
                      <p className="m-0 mt-1 text-sm text-secondary">Updated {fmt(r.updatedAt)} · {tpl} template · Last worked on in {p.label}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ButtonLink size="sm" href={`${p.href}?id=${r.id}`} aria-label={`Keep editing ${r.title}`}>Keep Editing</ButtonLink>
                      <ButtonLink size="sm" variant="secondary" href={`/build/finish?id=${r.id}`} aria-label={`Download ${r.title}`}>Download</ButtonLink>
                      <ButtonLink size="sm" variant="secondary" href={`/review?resume=${r.id}`} aria-label={`Review It: ${r.title}`}>Review It</ButtonLink>
                      <DeleteResume id={r.id} title={r.title} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="rev-h">
          <h2 id="rev-h" className="m-0 mb-5">Past Reviews</h2>
          {reviews.length === 0 ? (
            <EmptyState title="No Reviews Yet" body="Upload or paste a resume to get a score and line-by-line feedback in about a minute." action={<ButtonLink href="/review">Review My Resume</ButtonLink>} />
          ) : (
            <div className="overflow-x-auto bg-white shadow-sm">
              <table className="w-full min-w-[620px] border-collapse text-left text-[15px]">
                <caption className="sr-only">Past reviews, newest first</caption>
                <thead>
                  <tr className="border-b-2 border-navy">
                    <th scope="col" className="px-4 py-3 text-sm font-semibold text-heading">Date</th>
                    <th scope="col" className="px-4 py-3 text-sm font-semibold text-heading">Resume</th>
                    <th scope="col" className="px-4 py-3 text-sm font-semibold text-heading">Type</th>
                    <th scope="col" className="px-4 py-3 text-sm font-semibold text-heading">Score</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((v) => {
                    const name = v.resume?.title ?? (v.sourceText.split("\n").find((l) => l.trim())?.trim().slice(0, 60) || "Pasted resume");
                    return (
                      <tr key={v.id} className="border-b border-line-subtle last:border-0">
                        <td className="px-4 py-3 whitespace-nowrap">{fmt(v.createdAt)}</td>
                        <td className="px-4 py-3">{name}</td>
                        <td className="px-4 py-3">{REVIEW_TYPE_LABELS[v.reviewType] ?? v.reviewType}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><strong className="text-heading">{v.overallScore}</strong> <span className="text-secondary">{scoreBand(v.overallScore)}</span></td>
                        <td className="px-4 py-3 text-right"><Link href={`/review/${v.id}`} aria-label={`Open review from ${fmt(v.createdAt)}`}>Open Review</Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
