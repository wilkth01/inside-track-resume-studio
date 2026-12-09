"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { APP_NAME } from "@/lib/config";

const NAV = [
  { href: "/review", label: "Review" },
  { href: "/build", label: "Build" },
  { href: "/my", label: "My Resumes" },
];

export function SiteHeader({ userName, isAdmin }: { userName?: string | null; isAdmin?: boolean }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const links = isAdmin || pathname.startsWith("/admin") ? [...NAV, { href: "/admin", label: "Staff" }] : NAV;
  return (
    <header className={`wu-header no-print sticky top-0 z-[200] bg-white border-b border-line-subtle ${open ? "wu-header--open" : ""}`}>
      <div className="wu-header__inner relative" style={{ maxWidth: "var(--container-max)" }}>
        <Link href="/" className="wu-header__logo flex items-center gap-7 no-underline" aria-label={`${APP_NAME} home`}>
          <span className="hidden sm:block"><Logo height={28} priority /></span>
          <span className="sm:hidden"><Logo height={22} priority /></span>
          <span className="hidden md:block h-10 w-px bg-line" aria-hidden="true" />
          <span className="hidden md:block font-headline font-extrabold text-lg leading-tight text-navy">{APP_NAME}</span>
        </Link>
        <button type="button" className="wu-header__toggle" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
          <span className="wu-header__burger" aria-hidden="true" /> Menu
        </button>
        <nav id="site-nav" className="wu-header__nav" aria-label="Main">
          <span className="lg:hidden font-headline font-extrabold text-md text-navy py-3">{APP_NAME}</span>
          {links.map((l) => {
            const active = l.href === "/admin" ? pathname.startsWith("/admin") : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className="wu-header__link"
                style={{ color: active ? "var(--text-nav-active)" : "var(--text-heading)", ["--wu-underline" as string]: active ? "var(--border-accent)" : "transparent" }}
              >
                {l.label}
              </Link>
            );
          })}
          <Link
            href="/signin"
            onClick={() => setOpen(false)}
            className="wu-header__link"
            style={{ color: "var(--text-link)" }}
          >
            {userName ? <span>Signed in as <strong className="text-heading">{userName}</strong></span> : "Sign In"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
