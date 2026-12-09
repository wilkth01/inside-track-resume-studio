import { OFFICE_NAME, OFFICE_PHONE, COUNSELOR_BOOKING_URL } from "@/lib/config";

export function UtilityBar() {
  return (
    <aside aria-label="Contact Career Design and Development" className="bg-navy text-inverse-muted no-print" style={{ height: "var(--utility-bar-height)" }}>
      <div className="container-page flex h-full items-center justify-between gap-4 text-xs">
        <span className="font-semibold text-white truncate">{OFFICE_NAME}</span>
        <span className="flex items-center gap-4 whitespace-nowrap">
          <span className="hidden sm:inline">Questions? Call {OFFICE_PHONE}</span>
          <a href={COUNSELOR_BOOKING_URL} className="text-white! no-underline hover:underline" target="_blank" rel="noreferrer">
            Book a Counselor
          </a>
        </span>
      </div>
    </aside>
  );
}
