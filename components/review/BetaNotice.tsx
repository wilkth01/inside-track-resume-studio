import { TriangleAlert } from "lucide-react";

const SAMPLES = [
  { file: "01-strong-senior-priya-castellano", label: "Strong senior" },
  { file: "02-weak-first-year-tyler-brannigan", label: "Weak first-year" },
  { file: "03-two-column-design-jordan-mbeki-hale", label: "Two-column design" },
  { file: "04-grad-cv-danielle-okafor-reyes", label: "Graduate CV" },
  { file: "05-career-changer-marcus-hale", label: "Career changer" },
  { file: "06-messy-formatting-samantha-whitfield-torres", label: "Messy formatting" },
];

export function staffBetaOn(): boolean {
  return process.env.STAFF_BETA === "1" || process.env.STAFF_BETA === "true";
}

/** Staff beta warning on upload screens: resume text goes to OpenAI, so only fictional resumes belong here. */
export function BetaNotice({ className }: { className?: string }) {
  if (!staffBetaOn()) return null;
  return (
    <section aria-labelledby="beta-h" className={`mx-auto mb-8 max-w-[960px] border-l-4 border-warning-500 bg-warning-100 px-5 py-4 ${className ?? ""}`}>
      <h2 id="beta-h" className="m-0 flex items-center gap-2 text-lg!">
        <TriangleAlert size={20} className="shrink-0 text-warning-700" aria-hidden="true" />
        Test Data Only: No Real Student Resumes
      </h2>
      <p className="m-0 mt-2 text-sm text-body">
        This staff beta sends resume text to OpenAI. Use the fictional sample resumes below or one you made up. Don&apos;t upload a real student&apos;s resume, even with the name removed.
      </p>
      <ul className="m-0 mt-3 grid list-none gap-x-6 gap-y-1 p-0 text-sm sm:grid-cols-2">
        {SAMPLES.map((s) => (
          <li key={s.file}>
            <span className="font-semibold text-heading">{s.label}:</span>{" "}
            <a href={`/samples/${s.file}.docx`} download>Word</a>{" "}
            <span aria-hidden="true">·</span>{" "}
            <a href={`/samples/${s.file}.pdf`} download>PDF</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
