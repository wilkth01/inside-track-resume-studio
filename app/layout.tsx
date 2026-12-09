import type { Metadata } from "next";
import "./globals.css";
import { UtilityBar } from "@/components/chrome/UtilityBar";
import { SiteHeader } from "@/components/chrome/SiteHeader";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { APP_NAME, OFFICE_NAME } from "@/lib/config";
import { getCurrentUser, isAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: `Build and review your resume with ${OFFICE_NAME} at Widener University.`,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, admin] = await Promise.all([getCurrentUser().catch(() => null), isAdmin()]);
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only-focusable absolute left-4 top-2 z-[1000] bg-white px-3 py-2 font-semibold">Skip to Content</a>
        <UtilityBar />
        <SiteHeader userName={user && !user.email.endsWith("@guest.local") ? user.name : null} isAdmin={admin} />
        <main id="main" className="flex flex-1 flex-col">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
