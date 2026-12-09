import "server-only";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/session";
import { jsonError } from "@/lib/api";

/** Pages: send non-staff to the staff sign-in. */
export async function requireAdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Route handlers: returns a 403 response for non-staff, or null when allowed. */
export async function adminGuard() {
  return (await isAdmin()) ? null : jsonError("Staff sign-in required.", 403);
}
