import { adminGuard } from "@/lib/admin/auth";
import { userRows } from "@/lib/admin/users";
import { csvResponse, toCsv } from "@/lib/admin/csv";

export async function GET() {
  const denied = await adminGuard();
  if (denied) return denied;
  const rows = await userRows();
  return csvResponse("students", toCsv(rows.map(({ id: _id, demo: _d, ...r }) => r)));
}
