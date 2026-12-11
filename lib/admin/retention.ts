import { db } from "@/lib/db";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Retention control. For student data older than `days`:
 * - deletes reviews (with their chats and action history) and resumes (with coach sessions) last changed before the cutoff,
 * - removes the student link from older usage events, so dashboard totals survive but no longer point to a person,
 * - deletes student accounts created before the cutoff that have nothing left,
 * - deletes postings students pasted before the cutoff that no remaining review uses,
 * - deletes uploaded resume files from before the cutoff that no remaining review uses.
 * Staff-saved sample postings, rubrics, keyword lists and LLM call logs are not student data and are kept.
 */
export async function applyRetention(days: number, dryRun: boolean, now = Date.now()) {
  const cutoff = new Date(now - days * DAY);
  const studentWhere = { role: "STUDENT" };
  const reviewsWhere = { createdAt: { lt: cutoff }, user: studentWhere };
  const resumesWhere = { updatedAt: { lt: cutoff }, user: studentWhere };
  const eventsWhere = { createdAt: { lt: cutoff }, userId: { not: null }, user: studentWhere };

  const counts = {
    reviews: await db.review.count({ where: reviewsWhere }),
    resumes: await db.resume.count({ where: resumesWhere }),
    events: await db.usageEvent.count({ where: eventsWhere }),
    students: 0,
    postings: 0,
    documents: 0,
  };
  // Accounts and postings that would be empty once the above is gone.
  const emptyStudents = await db.user.findMany({
    where: { ...studentWhere, createdAt: { lt: cutoff }, reviews: { every: { createdAt: { lt: cutoff } } }, resumes: { every: { updatedAt: { lt: cutoff } } }, events: { every: { createdAt: { lt: cutoff } } } },
    select: { id: true },
  });
  counts.students = emptyStudents.length;
  const postingsWhere = { savedByAdmin: false, createdAt: { lt: cutoff }, reviews: { every: { createdAt: { lt: cutoff } } } };
  counts.postings = await db.jobPosting.count({ where: postingsWhere });
  const documentsWhere = { createdAt: { lt: cutoff }, user: studentWhere, reviews: { every: { createdAt: { lt: cutoff } } } };
  counts.documents = await db.sourceDocument.count({ where: documentsWhere });
  if (dryRun) return { cutoff, counts };

  await db.$transaction(async (tx) => {
    await tx.review.deleteMany({ where: reviewsWhere });
    await tx.resume.deleteMany({ where: resumesWhere });
    await tx.usageEvent.updateMany({ where: { createdAt: { lt: cutoff }, userId: { in: (await tx.user.findMany({ where: studentWhere, select: { id: true } })).map((u) => u.id) } }, data: { userId: null } });
    await tx.user.deleteMany({ where: { id: { in: emptyStudents.map((u) => u.id) } } });
    await tx.sourceDocument.deleteMany({ where: { createdAt: { lt: cutoff }, user: studentWhere, reviews: { none: {} } } });
    await tx.jobPosting.deleteMany({ where: { savedByAdmin: false, createdAt: { lt: cutoff }, reviews: { none: {} } } });
  });
  return { cutoff, counts };
}
