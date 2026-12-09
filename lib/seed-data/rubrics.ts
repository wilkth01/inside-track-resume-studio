/* Placeholder rubrics for CDD to replace. Four levels: 1 Beginning, 2 Developing, 3 Proficient, 4 Exemplary. */

export type SeedLevel = { level: 1 | 2 | 3 | 4; label: string; descriptor: string };
export type SeedCriterion = { key: string; name: string; description: string; weight: number; levels: SeedLevel[] };

const L = (b: string, d: string, p: string, e: string): SeedLevel[] => [
  { level: 1, label: "Beginning", descriptor: b },
  { level: 2, label: "Developing", descriptor: d },
  { level: 3, label: "Proficient", descriptor: p },
  { level: 4, label: "Exemplary", descriptor: e },
];

export const RESUME_RUBRIC_V1: SeedCriterion[] = [
  { key: "header", name: "Contact & Header", weight: 5, description: "Name and professional contact details are complete and easy to find.",
    levels: L("Name or a working email is missing, or the email is unprofessional.", "Name and one contact method; phone, location or LinkedIn missing.", "Name, professional email, phone and city/state present and consistent.", "Complete, professional header with a customized LinkedIn or portfolio link and no clutter.") },
  { key: "format", name: "Format & Readability", weight: 15, description: "Layout is clean, consistent and easy to scan in under 10 seconds.",
    levels: L("Inconsistent fonts, spacing or alignment; hard to scan; dense blocks of text.", "Mostly consistent but with uneven spacing, mixed date styles or crowded sections.", "Consistent formatting, clear headings, adequate white space, one font family.", "Polished, consistent layout where key information jumps out on a quick scan.") },
  { key: "organization", name: "Organization", weight: 10, description: "Sections and their order suit the student's level and goal.",
    levels: L("Sections missing or out of logical order; no clear structure.", "Standard sections present but ordering does not reflect the student's strengths.", "Logical, reverse-chronological sections appropriate to the student's level.", "Section order is clearly tailored to the target role and puts the strongest evidence first.") },
  { key: "bullets", name: "Accomplishment Statements", weight: 20, description: "Bullets start with strong action verbs and describe specific actions, not duties.",
    levels: L("Bullets list duties or use weak phrases (\"responsible for\"); few or no action verbs.", "Some action verbs, but many bullets are vague or duty-based.", "Most bullets begin with varied action verbs and describe specific actions.", "Nearly every bullet is specific, varied and shows what the student did and how.") },
  { key: "impact", name: "Results & Quantification", weight: 10, description: "Bullets show outcomes, scale or results, with numbers where possible.",
    levels: L("No results or numbers anywhere.", "One or two numbers; outcomes mostly implied.", "Several bullets show scale or results with numbers, percentages or time frames.", "Results are consistently quantified and tied to the student's actions.") },
  { key: "relevance", name: "Relevance & Targeting", weight: 15, description: "Content is aimed at a clear goal and emphasizes related experience.",
    levels: L("No discernible target; unrelated details crowd out relevant ones.", "A general target is implied, but relevant experience is not emphasized.", "Content clearly supports a target field and highlights related experience.", "Tightly targeted: relevant experience, skills and keywords lead throughout.") },
  { key: "skills", name: "Skills & Competencies", weight: 10, description: "Skills are specific, and experiences show evidence for NACE competencies.",
    levels: L("No skills section or only generic soft-skill claims.", "Skills listed but generic or unsupported by experience.", "Specific skills listed and several competencies shown through experience bullets.", "Skills are specific and grouped, and bullets show evidence for most NACE competencies.") },
  { key: "mechanics", name: "Language & Mechanics", weight: 10, description: "Spelling, grammar, tense and punctuation are correct and consistent.",
    levels: L("Multiple spelling or grammar errors; first-person pronouns throughout.", "A few errors or inconsistent tense or punctuation.", "Error-free with consistent tense; no first-person pronouns.", "Error-free, concise, precise word choice and consistent style throughout.") },
  { key: "concision", name: "Length & Concision", weight: 5, description: "Length fits the student's level (usually one page) and every line earns its place.",
    levels: L("Over two pages or far too sparse to judge.", "Runs long for the student's level or includes filler.", "Appropriate length; few unnecessary words.", "Every line earns its place; tight phrasing with no filler.") },
];

export const RESUME_RUBRIC_V0: SeedCriterion[] = [
  { key: "header", name: "Contact Information", weight: 10, description: "Contact details are present.", levels: L("Missing.", "Partial.", "Complete.", "Complete and professional.") },
  { key: "format", name: "Format", weight: 20, description: "The resume is readable.", levels: L("Hard to read.", "Somewhat readable.", "Readable.", "Very readable.") },
  { key: "bullets", name: "Experience Descriptions", weight: 30, description: "Experience is described with action verbs.", levels: L("No action verbs.", "Few action verbs.", "Mostly action verbs.", "Strong action verbs throughout.") },
  { key: "impact", name: "Results", weight: 10, description: "Results are shown.", levels: L("None.", "Few.", "Several.", "Consistent.") },
  { key: "skills", name: "Skills", weight: 15, description: "Skills are listed.", levels: L("None.", "Generic.", "Specific.", "Specific and supported.") },
  { key: "mechanics", name: "Mechanics", weight: 15, description: "Writing is correct.", levels: L("Many errors.", "Some errors.", "Few errors.", "No errors.") },
];

export const CV_RUBRIC_V1: SeedCriterion[] = [
  { ...RESUME_RUBRIC_V1[0], weight: 5 },
  { ...RESUME_RUBRIC_V1[1], weight: 10 },
  { key: "organization", name: "Organization", weight: 10, description: "CV sections follow academic conventions (Education, Research, Publications, Presentations...).",
    levels: L("Resume-style structure; academic sections missing.", "Some academic sections, inconsistently ordered.", "Standard academic sections in a conventional order.", "Sections ordered to foreground the strongest scholarly evidence for the target program.") },
  { key: "research", name: "Research & Scholarship", weight: 25, description: "Research experience describes questions, methods, the student's role and outputs.",
    levels: L("Research listed without describing the work or the student's role.", "Role described, but methods and outputs are unclear.", "Clear role, methods and outputs (posters, papers, datasets).", "Rich, specific account of research contributions with outputs and skills that match the target program.") },
  { key: "citations", name: "Citation Format", weight: 10, description: "Publications and presentations use one consistent citation style (e.g. APA) with the student's name highlighted.",
    levels: L("No consistent style; entries incomplete.", "Mostly complete entries with mixed styles.", "Consistent style with complete entries.", "Consistent style, complete entries, student's name emphasized and status (submitted, in prep) labeled.") },
  { ...RESUME_RUBRIC_V1[3], weight: 10 },
  { ...RESUME_RUBRIC_V1[5], weight: 10 },
  { ...RESUME_RUBRIC_V1[6], weight: 5 },
  { ...RESUME_RUBRIC_V1[7], weight: 10 },
  { key: "concision", name: "Completeness", weight: 5, description: "Length reflects the record; nothing relevant is omitted, nothing is padded.",
    levels: L("Major relevant activities omitted or heavy padding.", "Some omissions or padding.", "Complete and free of padding.", "Complete, precise and well proportioned to the record.") },
];

export const RUBRIC_NOTE =
  "Placeholder rubric written for the demo. Career Design & Development should replace these criteria and descriptors with its own.";
