import type { Metadata } from "next";
import { userRows } from "@/lib/admin/users";
import { AdminHeader, DemoBadge } from "@/components/admin/AdminHeader";
import { UsersTable } from "@/components/admin/UsersTable";

export const metadata: Metadata = { title: "Students" };

export default async function UsersPage() {
  const rows = await userRows();
  return (
    <>
      <AdminHeader title="Students" deck={<>Who used the studio and how often. Select a name for their activity. <DemoBadge /></>} />
      <div className="container-page pb-12"><UsersTable rows={rows} /></div>
    </>
  );
}
