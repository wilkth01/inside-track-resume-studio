import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { z } from "zod";
import { applyRetention } from "@/lib/admin/retention";

const Body = z.object({ days: z.number().int().min(1).max(3650), dryRun: z.boolean() });

export async function POST(req: Request) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Enter a whole number of days from 1 to 3650.");
  try {
    return NextResponse.json(await applyRetention(b.data.days, b.data.dryRun));
  } catch (e) {
    return actionError(e);
  }
}
