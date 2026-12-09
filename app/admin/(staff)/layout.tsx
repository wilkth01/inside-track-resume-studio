import { requireAdminPage } from "@/lib/admin/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return (
    <div className="flex flex-1 flex-col bg-sunken">
      <AdminNav />
      {children}
    </div>
  );
}
