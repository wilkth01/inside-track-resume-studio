import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser, setCurrentUser } from "@/lib/session";
import { adoptGuest, isGuestEmail } from "@/lib/account";
import { logEvent } from "@/lib/usage";
import { handleError, jsonError } from "@/lib/api";
import { SEED_STUDENTS } from "@/lib/seed-data/students";

const Body = z.union([
  z.object({ demoEmail: z.string().email() }),
  z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email().max(120) }),
]);

/** Demo sign-in: no passwords. Either a fictional demo student, or a name and email. */
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json().catch(() => ({})));
    if (!b.success) return jsonError("Enter your name and a valid email address.");
    const current = await getCurrentUser();
    let user;
    if ("demoEmail" in b.data) {
      const demoEmail = b.data.demoEmail;
      if (!SEED_STUDENTS.some((s) => s.email === demoEmail)) return jsonError("That demo student isn't available.", 404);
      user = await db.user.findUnique({ where: { email: demoEmail } });
      if (!user) return jsonError("Demo data is missing. Ask staff to reset the demo.", 404);
    } else {
      const { name, email } = b.data;
      if (isGuestEmail(email)) return jsonError("Use a real email address.");
      if (SEED_STUDENTS.some((s) => s.email === email)) return jsonError("That email belongs to a demo student. Pick them from the list instead.");
      const existing = await db.user.findUnique({ where: { email } });
      if (existing?.role === "ADMIN") return jsonError("Staff accounts sign in from the staff page.");
      user = existing ?? (await db.user.create({ data: { name, email } }));
    }
    if (current && isGuestEmail(current.email)) await adoptGuest(current.id, user.id);
    await setCurrentUser(user.id);
    await logEvent(user.id, "session_start", { demo: "demoEmail" in b.data });
    return NextResponse.json({ ok: true, name: user.name });
  } catch (e) {
    return handleError(e);
  }
}
