import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getPublishedRubric } from "@/lib/rubric";
import { AdminHeader, DemoBadge } from "@/components/admin/AdminHeader";
import { SamplesEditor } from "@/components/admin/SamplesEditor";

export const metadata: Metadata = { title: "Calibration Samples" };

export default async function CalibrationPage() {
  const [samples, rubric] = await Promise.all([db.calibrationSample.findMany({ orderBy: { label: "asc" } }), getPublishedRubric("RESUME")]);
  return (
    <>
      <AdminHeader title="Calibration Samples" deck={<>Resumes a counselor has scored by hand. Calibrate compares a draft rubric&apos;s AI levels with these. <DemoBadge /></>} actions={<Link href="/admin/rubric">Back to Rubric</Link>} />
      <div className="container-page pb-12">
        <SamplesEditor samples={samples.map((s) => ({ id: s.id, label: s.label, resumeText: s.resumeText, notes: s.notes, counselorScores: s.counselorScores as Record<string, number> }))} criteria={rubric.criteria.map((c) => ({ key: c.key, name: c.name }))} />
      </div>
    </>
  );
}
