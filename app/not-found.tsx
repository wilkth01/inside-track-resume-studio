import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="dot-grid border-b border-line-subtle">
        <div className="container-page py-14">
          <p className="eyebrow m-0 mb-2">Off the Track</p>
          <h1 className="m-0">Page Not Found</h1>
          <p className="m-0 mt-4 max-w-[560px] text-md text-body">That link doesn&apos;t lead anywhere. It may have been a review or resume that was deleted, or a typo in the address.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/">Go to the Home Page</ButtonLink>
            <ButtonLink href="/my" variant="secondary">Open My Resumes</ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
