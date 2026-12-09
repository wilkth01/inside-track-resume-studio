import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { isGuestEmail } from "@/lib/account";
import { SectionHeading } from "@/components/ui/Typography";
import { SignInView } from "@/components/account/SignInView";
import { SEED_STUDENTS } from "@/lib/seed-data/students";

export const metadata: Metadata = { title: "Sign In" };

/** One line per demo student, from BUILD_PLAN §10. */
const NOTES: Record<string, string> = {
  jordan: "First-year, undeclared. Campus dining job and high school athletics. A thin resume.",
  priya: "Junior in nursing. Clinical rotations and a CNA job.",
  marcus: "Senior in civil engineering. Two co-ops. Strong but wordy.",
  alicia: "Sophomore in business. Retail and club treasurer. Weak verbs.",
  dana: "Senior in psychology. Research lab, headed to grad school. An Academic CV case.",
  terrence: "Junior in communications. Student radio and a social media internship.",
  sam: "Adult learner in criminal justice. Prior military and work history.",
  lena: "Senior in computer science. Projects and an IT help desk job.",
};

export default async function SignInPage() {
  const user = await getCurrentUser();
  const guest = user ? isGuestEmail(user.email) : false;
  const guestWork = user && guest ? (await db.resume.count({ where: { userId: user.id } })) + (await db.review.count({ where: { userId: user.id } })) : 0;
  const demos = SEED_STUDENTS.map((s) => ({ email: s.email, name: s.name, classYear: s.classYear, major: s.major, note: NOTES[s.key] ?? "" }));
  return (
    <div className="bg-sunken">
      <div className="dot-grid border-b border-line-subtle">
        <div className="container-page py-10 md:py-14">
          <SectionHeading as="h1" eyebrow="Demo Sign-In" title="Sign In" deck="Sign in to keep your resumes and reviews together. You can also use the tool without signing in." className="mb-0" />
        </div>
      </div>
      <div className="container-page py-10">
        <SignInView current={user ? { name: user.name, guest } : null} demos={demos} guestWork={guestWork} />
      </div>
    </div>
  );
}
