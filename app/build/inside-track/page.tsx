import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { InsideTrackView } from "@/components/insideTrack/InsideTrackView";

export const metadata: Metadata = { title: "Take the Inside Track" };

export default async function InsideTrackPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const r = await loadOwnedResume(id);
  if (!r) redirect("/build");
  const industries = await db.keywordList.findMany({ where: { category: "INDUSTRY" }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  return <InsideTrackView key={r.id} initial={toDTO(r)} industries={industries} />;
}
