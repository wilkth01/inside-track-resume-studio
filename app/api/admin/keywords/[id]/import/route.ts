import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { z } from "zod";
import { importCsv } from "@/lib/admin/keywords";

const Body = z.object({ csv: z.string().min(1).max(500_000), mode: z.enum(["merge", "replace"]) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError("Choose a CSV file (500 KB or smaller).");
  try {
    return NextResponse.json(await importCsv(id, b.data.csv, b.data.mode));
  } catch (e) {
    return actionError(e);
  }
}
