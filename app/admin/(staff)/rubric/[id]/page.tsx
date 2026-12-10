import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadRubric } from "@/lib/admin/rubric";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { RubricEditor } from "@/components/admin/RubricEditor";
import { PostButton } from "@/components/admin/SmallActions";
import { CATEGORY_INFO, categoryFor } from "@/lib/review/categories";

export const metadata: Metadata = { title: "Rubric Version" };
type Level = { level: number; label: string; descriptor: string };

export default async function RubricVersion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadRubric(id);
  if (!r) notFound();
  const title = `${r.name} v${r.version}`;
  if (r.status === "DRAFT") {
    return (
      <>
        <AdminHeader title={`Draft: ${title}`} deck="Edit, reorder, add or remove criteria. Weights must total 100 before you can publish." actions={<Link href="/admin/rubric">Back to Rubric</Link>} />
        <div className="container-page pb-12">
          <RubricEditor rubric={{ id: r.id, name: r.name, notes: r.notes, appliesTo: r.appliesTo, version: r.version, criteria: r.criteria.map((c) => ({ key: c.key, name: c.name, description: c.description, weight: c.weight, category: categoryFor(c.key, c.category), levels: c.levels as Level[] })) }} />
        </div>
      </>
    );
  }
  return (
    <>
      <AdminHeader title={title} deck={`${r.status === "PUBLISHED" ? "Published" : "Archived"}${r.publishedAt ? ` ${r.publishedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : ""}. Read-only. ${r.changeNote ?? ""}`} actions={<><Link href="/admin/rubric">Back to Rubric</Link><PostButton url="/api/admin/rubric" body={{ appliesTo: r.appliesTo }} variant="secondary" size="sm" goTo="/admin/rubric/{id}">Start a Draft From the Published Version</PostButton></>} />
      <div className="container-page flex flex-col gap-4 pb-12">
        {r.notes && <p className="m-0 border-l-4 border-wu-yellow bg-white px-4 py-3 text-[15px]">{r.notes}</p>}
        {r.criteria.map((c, i) => (
          <section key={c.id} aria-labelledby={`c-${c.id}`} className="bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`c-${c.id}`} className="m-0 text-xl!">{i + 1}. {c.name}</h2>
              <span className="text-sm font-semibold text-heading">{CATEGORY_INFO[categoryFor(c.key, c.category)].label} · Weight {c.weight}</span>
            </div>
            {c.description && <p className="m-0 mt-1 text-[15px] text-secondary">{c.description}</p>}
            <dl className="m-0 mt-3 grid gap-3 md:grid-cols-4">
              {(c.levels as Level[]).map((l) => (
                <div key={l.level} className="bg-sunken p-3">
                  <dt className="text-sm font-semibold text-heading">{l.level}. {l.label}</dt>
                  <dd className="m-0 mt-1 text-sm">{l.descriptor}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
