import { OFFICE_NAME_CAPS, OFFICE_PHONE, OFFICE_ADDRESS, APP_NAME } from "@/lib/config";

/** Navy band modeled on the Inside Track poster footer. */
export function SiteFooter() {
  return (
    <footer className="bg-navy text-white no-print mt-auto">
      <div className="container-page py-10 text-center">
        <p className="m-0 font-headline font-black text-lg tracking-wide">{OFFICE_NAME_CAPS}</p>
        <p className="m-0 mt-1 font-headline font-bold text-md text-accent">
          tel: {OFFICE_PHONE} <span aria-hidden="true">·</span> {OFFICE_ADDRESS}
        </p>
      </div>
      <div className="border-t border-line-inverse">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-inverse-subtle">
          <span>{APP_NAME} · Proof of concept. All student records shown are fictional demo data.</span>
          <a href="/admin" className="text-inverse-muted! hover:text-white!">Staff Sign In</a>
        </div>
      </div>
    </footer>
  );
}
