import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { calibrate } from "@/lib/admin/rubric";
import { handleError } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { id } = await params;
    return NextResponse.json(await calibrate(id));
  } catch (e) {
    return handleError(e);
  }
}
