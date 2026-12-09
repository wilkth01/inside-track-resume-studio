/* Fictional demo keyword lists for CDD to replace or extend. */
import type { Competency } from "@/lib/resume/types";

export type SeedKeyword = { term: string; synonyms?: string[]; weight?: number; replacement?: string };
export type SeedList = { name: string; category: "COMPETENCY" | "ACTION_VERB" | "WEAK_PHRASE" | "INDUSTRY"; industry?: string; keywords: SeedKeyword[] };

export const COMPETENCY_TERMS: Record<Competency, string[]> = {
  "career-self-development": ["professional development", "self-directed", "goal setting", "career planning", "mentorship", "networking", "continuous learning", "certification"],
  communication: ["communication", "presented", "public speaking", "wrote", "written communication", "presentation", "explained", "listening", "report"],
  "critical-thinking": ["problem solving", "analyzed", "critical thinking", "evaluated", "research", "data analysis", "troubleshot", "decision making"],
  "equity-inclusion": ["diversity", "inclusion", "equity", "multicultural", "accessibility", "cultural competence", "bilingual", "underserved"],
  leadership: ["leadership", "led", "supervised", "mentored", "organized", "managed", "delegated", "trained", "president", "captain"],
  professionalism: ["professionalism", "reliable", "punctual", "accountability", "work ethic", "confidentiality", "time management", "ethics"],
  teamwork: ["teamwork", "collaborated", "team", "cross-functional", "partnered", "cooperated", "group project"],
  technology: ["technology", "software", "excel", "python", "database", "digital tools", "microsoft office", "data entry", "social media"],
};

const VERBS: Record<string, string[]> = {
  Leadership: ["Led", "Directed", "Supervised", "Coordinated", "Managed", "Chaired", "Delegated", "Mentored", "Trained", "Oversaw", "Spearheaded", "Headed", "Mobilized", "Recruited", "Guided", "Facilitated", "Founded", "Launched", "Championed", "Organized"],
  Communication: ["Presented", "Wrote", "Authored", "Drafted", "Edited", "Explained", "Persuaded", "Negotiated", "Advised", "Counseled", "Corresponded", "Interviewed", "Promoted", "Publicized", "Translated", "Briefed", "Documented", "Reported", "Pitched", "Moderated"],
  Analysis: ["Analyzed", "Assessed", "Evaluated", "Investigated", "Researched", "Examined", "Measured", "Calculated", "Forecasted", "Audited", "Diagnosed", "Identified", "Tested", "Surveyed", "Mapped", "Modeled", "Reviewed", "Compared", "Interpreted", "Quantified"],
  Creation: ["Created", "Designed", "Developed", "Built", "Produced", "Established", "Engineered", "Programmed", "Drafted", "Composed", "Illustrated", "Prototyped", "Formulated", "Invented", "Introduced", "Initiated", "Devised", "Implemented", "Constructed", "Configured"],
  Improvement: ["Improved", "Increased", "Reduced", "Streamlined", "Simplified", "Strengthened", "Upgraded", "Revamped", "Redesigned", "Accelerated", "Expanded", "Enhanced", "Optimized", "Resolved", "Saved", "Cut", "Boosted", "Restructured", "Standardized", "Consolidated"],
  Support: ["Assisted", "Supported", "Served", "Helped", "Provided", "Answered", "Responded", "Cared", "Treated", "Administered", "Monitored", "Tutored", "Coached", "Welcomed", "Prepared", "Maintained", "Processed", "Scheduled", "Tracked", "Handled"],
  Execution: ["Performed", "Conducted", "Completed", "Achieved", "Earned", "Placed", "Attended", "Hosted", "Curated", "Grew", "Shot", "Ran", "Held", "Graded", "Coded", "Cleaned", "Delivered", "Lead", "Partnered", "Imaged", "Deployed", "Ensured", "Executed", "Volunteered", "Taught"],
  Detail: ["Organized", "Recorded", "Cataloged", "Compiled", "Verified", "Inspected", "Reconciled", "Inventoried", "Filed", "Collected", "Logged", "Updated", "Balanced", "Budgeted", "Allocated", "Purchased", "Ordered", "Distributed", "Operated", "Installed"],
};

export const WEAK_PHRASES: Array<[string, string]> = [
  ["responsible for", "Start with what you did: Managed, Led, Ran, Oversaw"],
  ["duties included", "Name the action: Handled, Processed, Prepared"],
  ["helped with", "Say your part: Assisted, Supported, Contributed to"],
  ["worked on", "Use a precise verb: Built, Developed, Researched"],
  ["in charge of", "Led, Directed, Supervised"],
  ["tasked with", "Name the action you took"],
  ["assisted in", "Supported, Contributed to, or name your exact part"],
  ["participated in", "Contributed to, Collaborated on, Presented at"],
  ["was involved in", "Name your role: Organized, Ran, Co-led"],
  ["various tasks", "Name two or three specific tasks"],
  ["many different", "Give the number: [#] different"],
  ["a lot of", "Give the number: [#]"],
  ["hard worker", "Show it: Balanced [#] hours a week with a full course load"],
  ["team player", "Show it: Collaborated with [#] teammates to..."],
  ["detail-oriented", "Show it: Reconciled [#] records with zero errors"],
  ["go-getter", "Show initiative with an example"],
  ["think outside the box", "Describe the new approach you took"],
  ["references available upon request", "Remove this line; employers assume it"],
  ["dealt with", "Resolved, Handled, Managed"],
  ["got to", "Name the action directly"],
  ["tried to", "Say what you did and what happened"],
  ["successfully", "Cut it and show the result instead"],
  ["utilized", "Used"],
  ["very", "Cut it, or replace with a number"],
  ["etc.", "Name the remaining items or cut"],
  ["assisted with", "Supported, Contributed to"],
];

const industry = (name: string, terms: string[]): SeedList => ({ name, category: "INDUSTRY", industry: name, keywords: terms.map((t) => ({ term: t })) });

export const INDUSTRY_LISTS: SeedList[] = [
  industry("Nursing & Health", ["patient care", "vital signs", "EHR", "electronic health records", "Epic", "medication administration", "BLS", "CPR", "ACLS", "patient education", "care plan", "infection control", "HIPAA", "clinical rotation", "assessment", "documentation", "telemetry", "med-surg", "pediatrics", "geriatrics", "critical care", "patient safety", "interdisciplinary team", "wound care", "IV therapy", "CNA", "NCLEX", "evidence-based practice", "triage", "discharge planning", "phlebotomy", "health promotion", "community health", "compassion"]),
  industry("Business & Finance", ["financial analysis", "budgeting", "forecasting", "Excel", "pivot tables", "accounts payable", "accounts receivable", "reconciliation", "QuickBooks", "customer service", "sales", "marketing", "market research", "CRM", "Salesforce", "inventory", "point of sale", "cash handling", "KPI", "project management", "stakeholder", "presentation", "data analysis", "financial statements", "bookkeeping", "audit", "compliance", "negotiation", "retail operations", "merchandising", "treasurer", "Power BI"]),
  industry("Engineering", ["AutoCAD", "Civil 3D", "SolidWorks", "MATLAB", "site inspection", "surveying", "stormwater", "structural analysis", "geotechnical", "construction management", "OSHA", "specifications", "plan review", "quantity takeoff", "CAD drafting", "field testing", "concrete testing", "project scheduling", "Microsoft Project", "technical writing", "design review", "permitting", "EIT", "FE exam", "hydraulics", "transportation", "materials testing", "quality control", "safety", "BIM", "Revit", "cost estimating"]),
  industry("Computer Science & IT", ["Python", "Java", "JavaScript", "TypeScript", "React", "SQL", "Git", "GitHub", "Linux", "Windows", "Active Directory", "help desk", "ticketing", "troubleshooting", "networking", "TCP/IP", "cloud", "AWS", "Azure", "API", "REST", "data structures", "algorithms", "unit testing", "agile", "Scrum", "cybersecurity", "hardware", "imaging", "Office 365", "customer support", "documentation", "ServiceNow", "virtualization", "HTML", "CSS"]),
  industry("Psychology & Social Sciences", ["research methods", "SPSS", "R", "statistics", "literature review", "IRB", "data collection", "data coding", "survey design", "qualitative research", "quantitative research", "APA style", "experimental design", "participant recruitment", "case management", "counseling", "crisis intervention", "behavioral health", "mental health", "intake", "assessment", "cultural competence", "advocacy", "ethics", "psychological testing", "poster presentation", "lab management", "Qualtrics", "transcription", "child development"]),
  industry("Education", ["lesson planning", "classroom management", "differentiated instruction", "curriculum", "assessment", "student engagement", "IEP", "special education", "tutoring", "literacy", "STEM", "Google Classroom", "Canvas", "parent communication", "student teaching", "learning objectives", "formative assessment", "ESL", "behavior management", "inclusive classroom", "mentoring", "after-school program", "early childhood", "PDE certification", "Praxis", "educational technology", "small group instruction", "progress monitoring", "classroom observation", "co-teaching"]),
  industry("Communications & Media", ["social media", "content creation", "copywriting", "editing", "AP style", "press release", "public relations", "media relations", "Adobe Creative Suite", "Photoshop", "Premiere Pro", "InDesign", "Canva", "video production", "audio production", "podcast", "broadcast", "on-air", "analytics", "engagement", "brand", "campaign", "storytelling", "interviewing", "SEO", "email marketing", "Hootsuite", "content calendar", "photography", "graphic design", "community management", "newsletter"]),
  industry("Criminal Justice", ["law enforcement", "corrections", "investigation", "report writing", "evidence", "case management", "security clearance", "de-escalation", "community policing", "probation", "parole", "court procedures", "legal research", "victim advocacy", "conflict resolution", "emergency response", "surveillance", "patrol", "use of force", "constitutional law", "chain of custody", "interviewing", "crisis intervention", "public safety", "first aid", "military", "leadership", "integrity", "background investigation", "juvenile justice"]),
  industry("Hospitality & Tourism", ["guest services", "front desk", "reservations", "event planning", "catering", "food safety", "ServSafe", "customer satisfaction", "revenue management", "hotel operations", "food and beverage", "banquet", "concierge", "Opera PMS", "upselling", "scheduling", "inventory", "vendor relations", "tourism", "travel planning", "team training", "conflict resolution", "cash handling", "dining services", "multitasking", "hospitality", "event logistics", "budget", "guest experience", "housekeeping"]),
  industry("Natural Sciences", ["laboratory techniques", "PCR", "gel electrophoresis", "microscopy", "titration", "spectroscopy", "HPLC", "cell culture", "data analysis", "lab notebook", "safety protocols", "field research", "sample collection", "statistical analysis", "R", "Python", "scientific writing", "literature review", "hypothesis", "experimental design", "chemistry", "biology", "ecology", "GIS", "poster presentation", "research assistant", "aseptic technique", "quality control", "MSDS", "pipetting"]),
];

export const ALL_LISTS: SeedList[] = [
  {
    name: "NACE Career Readiness Competencies",
    category: "COMPETENCY",
    keywords: (Object.entries(COMPETENCY_TERMS) as Array<[Competency, string[]]>).map(([c, terms]) => ({ term: c, synonyms: terms, weight: 2 })),
  },
  {
    name: "Action Verbs",
    category: "ACTION_VERB",
    keywords: Object.entries(VERBS).flatMap(([cat, verbs]) => verbs.map((v) => ({ term: v, replacement: cat }))),
  },
  {
    name: "Weak Phrases",
    category: "WEAK_PHRASE",
    keywords: WEAK_PHRASES.map(([term, replacement]) => ({ term, replacement })),
  },
  ...INDUSTRY_LISTS,
];

/** Deduplicated action verb set, for code that needs it without the DB. */
export const ACTION_VERB_SET: string[] = Array.from(new Set(Object.values(VERBS).flat().map((v) => v.toLowerCase())));
