import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/admin/auth";
import { actionError, jsonError } from "@/lib/api";
import { z } from "zod";
import { seedAll } from "@/lib/seed/seedAll";

const Body = z.object({ confirm: z.literal("RESET") });

/** Wipes everything and re-seeds the fictional demo. Staff only; the client must send the typed confirmation. */
export async function POST(req: Request) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = Body.safeParse(await req.json().catch(() => ({})));
  if (!b.success) return jsonError('Type RESET to confirm.');
  try {
    await seedAll();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return actionError(e);
  }
}
