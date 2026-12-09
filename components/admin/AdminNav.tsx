"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/rubric", label: "Rubric" },
  { href: "/admin/keywords", label: "Keywords" },
  { href: "/admin/postings", label: "Postings" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav() {
  const path = usePathname() || "/admin";
  const router = useRouter();
  return (
    <div className="border-b border-line-subtle bg-white">
      <div className="container-page flex flex-wrap items-center gap-x-6 gap-y-2 py-2">
        <p className="label-caps m-0 text-secondary">Staff</p>
        <nav aria-label="Staff sections" className="flex flex-wrap gap-1">
          {LINKS.map((l) => {
            const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-10 items-center border-b-4 px-3 text-sm font-semibold no-underline", active ? "border-wu-yellow text-heading" : "border-transparent text-body hover:text-heading")}>
                {l.label}
              </Link>
            );
          })}
        </nav>
        <button type="button" className="ml-auto flex min-h-10 cursor-pointer items-center gap-1.5 border-0 bg-transparent text-sm font-semibold text-link" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.push("/"); router.refresh(); }}>
          <LogOut size={16} aria-hidden="true" /> Sign Out of Staff
        </button>
      </div>
    </div>
  );
}
