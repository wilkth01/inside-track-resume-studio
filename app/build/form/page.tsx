import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { FormBuilder } from "@/components/build/FormBuilder";

export const metadata: Metadata = { title: "Fill It In" };

export default async function FormPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const r = await loadOwnedResume(id);
  if (!r) redirect("/build");
  return <FormBuilder key={r.id} initial={toDTO(r)} />;
}
