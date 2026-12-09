import { Phone } from "lucide-react";
import { LandingTrack } from "@/components/landing/LandingTrack";
import { StatCard } from "@/components/ui/Boxes";
import { COUNSELOR_BOOKING_URL, OFFICE_PHONE } from "@/lib/config";

export default function Home() {
  return (
    <>
      <section className="dot-grid border-b border-line-subtle" aria-labelledby="hero-h">
        <div className="container-page pt-12 pb-10 text-center md:pt-20">
          <h1 id="hero-h" className="m-0 font-black">
            <span className="block text-[32px] leading-[1.05] sm:text-[44px] md:text-[64px]">Your Resume, On the</span>
            <span className="mt-1 block font-condensed text-[64px] leading-[0.95] tracking-wide text-navy uppercase md:text-[112px]">Inside Track</span>
          </h1>
          <p className="mx-auto mt-5 mb-0 max-w-[640px] text-lg text-body md:text-xl">
            Get honest, line-by-line feedback on the resume you have, or build a new one station by station with as much help as you want.
          </p>
        </div>
      </section>

      <section aria-label="Choose where to start" className="bg-white">
        <div className="container-page py-10 md:py-14">
          <LandingTrack />
        </div>
      </section>

      <section aria-labelledby="proof-h" className="border-y border-line-subtle bg-sunken">
        <div className="container-page py-10">
          <h2 id="proof-h" className="sr-only">Why Students Use Career Design &amp; Development</h2>
          <p className="label-caps m-0 mb-4 text-secondary">Placeholder figures for CDD to confirm</p>
          <div className="grid gap-5 md:grid-cols-3">
            <StatCard value="[#]" label="resumes reviewed by CDD counselors each year" source="Placeholder: CDD to confirm" />
            <StatCard value="[#]%" label="of students who met with CDD felt more confident applying" source="Placeholder: CDD to confirm" />
            <StatCard value="[#]" label="employers recruiting Widener students through CDD" source="Placeholder: CDD to confirm" />
          </div>
        </div>
      </section>

      <section aria-labelledby="cta-h" className="bg-navy">
        <div className="container-page flex flex-col items-start gap-5 py-12 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="cta-h" className="m-0 text-white!">Want a Counselor to Look at It Too?</h2>
            <p className="m-0 mt-2 max-w-[620px] text-inverse-muted">AI feedback is a starting point. A Career Design &amp; Development counselor can help you tailor it to the job you want.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href={COUNSELOR_BOOKING_URL} target="_blank" rel="noreferrer" className="btn btn-accent">Book a Counselor</a>
            <a href={`tel:${OFFICE_PHONE.replace(/\D/g, "")}`} className="flex items-center gap-2 font-semibold text-white! no-underline hover:underline"><Phone size={18} aria-hidden="true" /> {OFFICE_PHONE}</a>
          </div>
        </div>
      </section>
    </>
  );
}
