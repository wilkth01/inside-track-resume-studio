import type { Metadata } from "next";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { EmptyState } from "@/components/ui/Track";
import { ButtonLink } from "@/components/ui/Button";
import { FinishView } from "@/components/build/FinishView";

export const metadata: Metadata = { title: "Finish Your Resume" };

export default async function FinishPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const r = await loadOwnedResume(id);
  if (!r) {
    return (
      <div>
        <div className="container-page py-16">
          <EmptyState title="Start a Resume First" body="There's no resume in progress yet. Start one and you'll land back here to pick a template and download it." action={<ButtonLink href="/build">Start Building</ButtonLink>} />
        </div>
      </div>
    );
  }
  return <FinishView initial={toDTO(r)} />;
}
