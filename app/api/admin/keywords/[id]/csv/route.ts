import { adminGuard } from "@/lib/admin/auth";
import { csvResponse } from "@/lib/admin/csv";
import { listCsv } from "@/lib/admin/keywords";
import { jsonError } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const out = await listCsv(id).catch(() => null);
  if (!out) return jsonError("That list doesn't exist.", 404);
  return csvResponse(`keywords-${out.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, out.csv);
}
