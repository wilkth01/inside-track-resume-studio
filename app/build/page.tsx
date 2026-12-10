import type { Metadata } from "next";
import { loadOwnedResume, toDTO } from "@/lib/draft";
import { SectionHeading } from "@/components/ui/Typography";
import { BetaNotice } from "@/components/review/BetaNotice";
import { BuildStart } from "@/components/build/BuildStart";

export const metadata: Metadata = { title: "Build My Resume" };

export default async function BuildPage({ searchParams }: { searchParams: Promise<{ resume?: string; new?: string }> }) {
  const sp = await searchParams;
  const chosen = sp.resume ? await loadOwnedResume(sp.resume) : null;
  const current = !chosen && !sp.new ? await loadOwnedResume() : null;
  return (
    <div className="bg-sunken">
      <div className="dot-grid border-b border-line-subtle">
        <div className="container-page py-10 md:py-14">
          <SectionHeading as="h1" eyebrow="Build Path" title="Build My Resume" deck="Start from a resume you already have, or from scratch. Then pick how much guidance you want. You can switch any time without losing work." className="mb-0" />
        </div>
      </div>
      <div className="container-page py-10">
        <BetaNotice />
        <BuildStart chosen={chosen ? toDTO(chosen) : null} current={current ? toDTO(current) : null} />
      </div>
    </div>
  );
}
