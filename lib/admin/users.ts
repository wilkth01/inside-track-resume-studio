import "server-only";
import { db } from "@/lib/db";

export async function userRows() {
  const users = await db.user.findMany({
    where: { role: "STUDENT" },
    select: { id: true, name: true, email: true, classYear: true, major: true, createdAt: true, isDemo: true, _count: { select: { reviews: true, resumes: true } } },
  });
  const ev = await db.usageEvent.groupBy({ by: ["userId", "type"], _count: { _all: true }, _min: { createdAt: true }, _max: { createdAt: true }, where: { userId: { not: null } } });
  return users.map((u) => {
    const mine = ev.filter((e) => e.userId === u.id);
    const n = (t: string) => mine.filter((e) => e.type === t).reduce((s, e) => s + e._count._all, 0);
    const first = mine.reduce<Date>((m, e) => (e._min.createdAt && e._min.createdAt < m ? e._min.createdAt : m), u.createdAt);
    const last = mine.reduce<Date>((m, e) => (e._max.createdAt && e._max.createdAt > m ? e._max.createdAt : m), u.createdAt);
    return {
      id: u.id, name: u.name, email: u.email, classYear: u.classYear ?? "", major: u.major ?? "", demo: u.isDemo,
      firstSeen: first.toISOString(), lastSeen: last.toISOString(),
      sessions: n("session_start"), reviews: u._count.reviews, builds: u._count.resumes, exports: n("export_docx") + n("export_pdf"),
    };
  });
}
export type UserRow = Awaited<ReturnType<typeof userRows>>[number];
