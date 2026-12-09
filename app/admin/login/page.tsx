import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/session";
import { SectionHeading } from "@/components/ui/Typography";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Staff Sign In" };

export default async function AdminLogin() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="bg-sunken flex-1">
      <div className="dot-grid border-b border-line-subtle">
        <div className="container-page py-10 md:py-14">
          <SectionHeading as="h1" eyebrow="Career Design & Development" title="Staff Sign In" deck="For CDD staff. Students don't need to sign in here." className="mb-0" />
        </div>
      </div>
      <div className="container-page py-10">
        <div className="max-w-[460px] bg-white p-6 shadow-sm md:p-8"><LoginForm /></div>
      </div>
    </div>
  );
}
