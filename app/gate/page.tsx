import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogIn } from "lucide-react";
import { SectionHeading } from "@/components/ui/Typography";
import { safeNext, siteGateEnabled } from "@/lib/siteGate";

export const metadata: Metadata = { title: "Staff Beta", robots: { index: false, follow: false } };

export default async function GatePage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (!siteGateEnabled()) redirect(next);
  const error = sp.error === "1";
  return (
    <div className="bg-sunken flex-1">
      <div className="dot-grid border-b border-line-subtle">
        <div className="container-page py-10 md:py-14">
          <SectionHeading
            as="h1"
            eyebrow="Career Design & Development"
            title="Staff Beta"
            deck="This is a test version for Career Design & Development staff. Enter the password you were given to continue."
            className="mb-0"
          />
        </div>
      </div>
      <div className="container-page py-10">
        <form method="post" action="/api/gate" className="flex max-w-[460px] flex-col gap-4 bg-white p-6 shadow-sm md:p-8">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="site-pw" className="field-label">Beta Password</label>
            <input
              id="site-pw"
              name="password"
              type="password"
              required
              className="field"
              autoComplete="current-password"
              autoFocus
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "site-pw-err" : undefined}
            />
            {error && <p id="site-pw-err" role="alert" className="field-error m-0">That password isn&apos;t right. Check with Tom for the current one.</p>}
          </div>
          <div>
            <button type="submit" className="btn btn-primary"><LogIn size={18} aria-hidden="true" /> Continue</button>
          </div>
        </form>
      </div>
    </div>
  );
}
