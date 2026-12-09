import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PostButton } from "@/components/admin/SmallActions";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Rubric" };

const STATUS: Record<string, string> = { PUBLISHED: "tag-navy", DRAFT: "tag-warn", ARCHIVED: "tag" };
const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "–");

export default async function RubricPage({ searchParams }: { searchParams: Promise<{ published?: string }> }) {
  const sp = await searchParams;
  const rubrics = await db.rubric.findMany({ orderBy: [{ appliesTo: "desc" }, { version: "desc" }], include: { _count: { select: { criteria: true, reviews: true } } } });
  const samples = await db.calibrationSample.count();
  return (
    <>
      <AdminHeader title="Rubric" deck="The published version scores every new review. Draft a change, calibrate it against counselor-scored samples, then publish." actions={<Link href="/admin/rubric/calibration">Calibration Samples ({samples})</Link>} />
      <div className="container-page flex flex-col gap-8 pb-12">
        {sp.published && <p role="status" className="m-0 border-l-4 border-success-500 bg-white px-4 py-3 font-semibold">Published. New reviews now use the new version.</p>}
        {(["RESUME", "CV"] as const).map((t) => {
          const list = rubrics.filter((r) => r.appliesTo === t);
          const draft = list.find((r) => r.status === "DRAFT");
          return (
            <section key={t} aria-labelledby={`rb-${t}`} className="bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id={`rb-${t}`} className="m-0 text-2xl!">{t === "CV" ? "CV Rubric" : "Resume Rubric"}</h2>
                {draft ? <Link className="btn btn-secondary btn-sm" href={`/admin/rubric/${draft.id}`}>Continue Draft v{draft.version}</Link>
                  : <PostButton url="/api/admin/rubric" body={{ appliesTo: t }} size="sm" goTo="/admin/rubric/{id}">New Draft</PostButton>}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
                  <caption className="sr-only">{t === "CV" ? "CV" : "Resume"} rubric versions</caption>
                  <thead><tr className="border-b-2 border-navy text-sm"><th scope="col" className="px-3 py-2">Version</th><th scope="col" className="px-3 py-2">Status</th><th scope="col" className="px-3 py-2">Published</th><th scope="col" className="px-3 py-2">Criteria</th><th scope="col" className="px-3 py-2">Reviews</th><th scope="col" className="px-3 py-2">Change Note</th></tr></thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r.id} className="border-b border-line-subtle align-top">
                        <td className="px-3 py-2 whitespace-nowrap"><Link href={`/admin/rubric/${r.id}`}>{r.name} v{r.version}</Link></td>
                        <td className="px-3 py-2"><span className={cn("tag", STATUS[r.status])}>{r.status.charAt(0) + r.status.slice(1).toLowerCase()}</span></td>
                        <td className="px-3 py-2 whitespace-nowrap">{fmt(r.publishedAt)}</td>
                        <td className="px-3 py-2">{r._count.criteria}</td>
                        <td className="px-3 py-2">{r._count.reviews}</td>
                        <td className="px-3 py-2 text-sm">{r.changeNote ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
