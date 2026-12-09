import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { REVIEW_TYPE_LABELS, scoreBand } from "@/lib/review/band";

export const metadata: Metadata = { title: "Student Activity" };

const EVENT_LABELS: Record<string, string> = {
  session_start: "Started a session", path_selected: "Chose a path", build_pathway_selected: "Chose a build pathway", inside_track_station_completed: "Completed an Inside Track station",
  coach_message: "Messaged the coach", review_started: "Started a review", review_completed: "Completed a review", suggestion_action: "Acted on a suggestion",
  template_selected: "Chose a template", export_docx: "Downloaded Word", export_pdf: "Downloaded PDF", review_chat_message: "Asked about a review",
};
const when = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

function detail(type: string, payload: Record<string, unknown>) {
  const v = payload.pathway ?? payload.path ?? payload.station ?? payload.templateId ?? payload.reviewType ?? payload.action;
  return v ? String(v).replace(/_/g, " ").toLowerCase() : "";
}

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await db.user.findUnique({ where: { id }, include: { reviews: { orderBy: { createdAt: "desc" } }, resumes: { orderBy: { updatedAt: "desc" } }, events: { orderBy: { createdAt: "desc" }, take: 200 } } });
  if (!user) notFound();
  return (
    <>
      <AdminHeader title={user.name} deck={`${user.email}${user.classYear ? ` · Class of ${user.classYear}` : ""}${user.major ? ` · ${user.major}` : ""}${user.isDemo ? " · Demo data" : ""}`} actions={<Link href="/admin/users">Back to Students</Link>} />
      <div className="container-page grid gap-6 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section aria-labelledby="rv-h" className="self-start bg-white p-5 shadow-sm">
          <h2 id="rv-h" className="m-0 mb-3 text-xl!">Reviews ({user.reviews.length})</h2>
          {user.reviews.length === 0 ? <p className="m-0 text-secondary">No reviews.</p> : (
            <ul className="m-0 list-none p-0">
              {user.reviews.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle py-2.5 last:border-0">
                  <span><strong className="text-heading">{r.overallScore}</strong> <span className="text-secondary">{scoreBand(r.overallScore)} · {REVIEW_TYPE_LABELS[r.reviewType]} · {when(r.createdAt)}</span></span>
                  <Link href={`/review/${r.id}`} aria-label={`Open (Read-Only): review from ${when(r.createdAt)}`}>Open (Read-Only)</Link>
                </li>
              ))}
            </ul>
          )}
          <h2 className="m-0 mt-6 mb-3 text-xl!">Resumes ({user.resumes.length})</h2>
          {user.resumes.length === 0 ? <p className="m-0 text-secondary">No saved resumes.</p> : (
            <ul className="m-0 list-none p-0 text-[15px]">{user.resumes.map((r) => <li key={r.id} className="border-b border-line-subtle py-2 last:border-0">{r.title} <span className="text-secondary">· {r.pathway.replace("_", " ").toLowerCase()} · {r.templateId} · updated {when(r.updatedAt)}</span></li>)}</ul>
          )}
        </section>
        <section aria-labelledby="tl-h" className="bg-white p-5 shadow-sm">
          <h2 id="tl-h" className="m-0 mb-3 text-xl!">Activity Timeline</h2>
          {user.events.length === 0 ? <p className="m-0 text-secondary">No activity recorded.</p> : (
            <ol className="relative m-0 list-none border-l-[3px] border-blue-200 p-0 pl-5">
              {user.events.map((e) => (
                <li key={e.id} className="relative py-1.5 text-[15px]">
                  <span aria-hidden="true" className="absolute top-3 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-navy" />
                  <span className="font-semibold text-heading">{EVENT_LABELS[e.type] ?? e.type}</span>{" "}
                  <span className="text-body">{detail(e.type, e.payload as Record<string, unknown>)}</span>
                  <span className="block text-xs text-secondary">{when(e.createdAt)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
