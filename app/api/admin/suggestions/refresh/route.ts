import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError } from "@/lib/api";
import { refreshSuggestions } from "@/lib/admin/suggestions";

export async function POST() {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    return NextResponse.json(await refreshSuggestions());
  } catch (e) {
    return actionError(e);
  }
}
