import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { CoachView } from "@/components/build/CoachView";
import type { CoachMsg } from "@/lib/coach/types";

export const metadata: Metadata = { title: "Coach Me Through It" };

export default async function CoachPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const r = await loadOwnedResume(id);
  if (!r) redirect("/build");
  const session = await db.coachSession.findFirst({ where: { resumeId: r.id }, orderBy: { updatedAt: "desc" } });
  return <CoachView key={r.id} initial={toDTO(r)} initialMessages={(session?.messages as CoachMsg[] | undefined) ?? []} initialStep={session?.currentStep ?? "start"} />;
}
