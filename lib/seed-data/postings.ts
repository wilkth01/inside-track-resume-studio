/* Fictional job postings from fictional organizations. */

export type SeedPosting = { key: string; title: string; org: string; text: string };

export const SEED_POSTINGS: SeedPosting[] = [
  {
    key: "rn",
    title: "Registered Nurse, New Graduate Residency (Med-Surg)",
    org: "Brandywine Valley Demo Health",
    text: `Registered Nurse, New Graduate Residency (Med-Surg)
Brandywine Valley Demo Health, Media, PA

Join our 12-month new graduate residency on a 32-bed medical-surgical unit.

Responsibilities
- Provide direct patient care for an assigned group of adult patients
- Perform and document patient assessments in the electronic health record (Epic)
- Administer medications and IV therapy safely and accurately
- Educate patients and families on care plans and discharge instructions
- Collaborate with the interdisciplinary team during rounds and huddles
- Follow infection control and patient safety protocols

Required
- BSN from an accredited program by start date
- Pennsylvania RN license or eligibility to sit for NCLEX-RN
- BLS certification
- Clinical rotation experience in med-surg

Preferred
- CNA or patient care technician experience
- Experience with Epic
- Bilingual (Spanish)
- Telemetry exposure`,
  },
  {
    key: "marketing",
    title: "Marketing Coordinator",
    org: "Harbor Point Demo Media",
    text: `Marketing Coordinator
Harbor Point Demo Media, Philadelphia, PA

We are a small creative agency looking for a Marketing Coordinator to support client campaigns.

What you'll do
- Plan and schedule social media content across Instagram, TikTok, LinkedIn and Facebook
- Write copy for posts, newsletters and press releases
- Produce short-form video and graphics with Adobe Creative Suite and Canva
- Track engagement analytics and prepare monthly reports for clients
- Maintain the content calendar and coordinate with designers and account managers

Required
- Bachelor's degree in communications, marketing or a related field
- Strong writing and editing skills; familiarity with AP style
- Experience with social media management tools such as Hootsuite
- Portfolio of content work

Preferred
- Video editing in Premiere Pro
- Email marketing experience
- SEO basics
- Photography`,
  },
  {
    key: "civil",
    title: "Civil Engineering Co-op",
    org: "Schuylkill Demo Consulting Engineers",
    text: `Civil Engineering Co-op (Land Development)
Schuylkill Demo Consulting Engineers, Conshohocken, PA

Six-month co-op supporting our land development and stormwater group.

Responsibilities
- Prepare site, grading and utility plans in AutoCAD Civil 3D
- Assist with stormwater management calculations and design
- Perform quantity takeoffs and cost estimating
- Conduct site inspections and document findings
- Support permitting submissions and plan review responses

Required
- Pursuing a BS in Civil Engineering, junior standing or above
- Proficiency with AutoCAD Civil 3D
- Strong technical writing skills
- Valid driver's license

Preferred
- Prior co-op or internship experience
- OSHA 10-Hour certification
- Familiarity with hydraulics and HEC-RAS
- Plan to sit for the FE exam`,
  },
  {
    key: "psych",
    title: "Research Assistant, Psychology",
    org: "Delaware Valley Demo Behavioral Research Institute",
    text: `Research Assistant, Psychology
Delaware Valley Demo Behavioral Research Institute, Wilmington, DE

Full-time research assistant for a federally funded study of adolescent sleep and mental health.

Responsibilities
- Recruit, screen and schedule study participants
- Administer surveys and computerized tasks following IRB-approved protocols
- Collect, code and clean data; run descriptive and inferential statistics in R or SPSS
- Conduct literature reviews and help prepare manuscripts and conference posters
- Maintain lab documentation and participant records with strict confidentiality

Required
- Bachelor's degree in psychology or a related field
- Coursework in research methods and statistics
- Experience with SPSS or R
- Attention to detail and data management

Preferred
- Prior undergraduate research experience
- Experience with Qualtrics
- Poster or conference presentation
- Interest in graduate school in clinical or developmental psychology`,
  },
  {
    key: "it",
    title: "IT Support Analyst I",
    org: "Penn Valley Demo Financial",
    text: `IT Support Analyst I
Penn Valley Demo Financial, Wayne, PA

Provide front-line technical support to 400 employees.

Responsibilities
- Respond to help desk tickets in ServiceNow by phone, email and walk-up
- Troubleshoot Windows 11, Office 365 and network connectivity issues
- Manage user accounts and permissions in Active Directory
- Image, deploy and maintain laptops and peripherals
- Write and update knowledge-base documentation

Required
- Associate's or bachelor's degree in IT, computer science or equivalent experience
- Help desk or customer support experience
- Windows and Office 365 troubleshooting
- Strong communication skills

Preferred
- Experience with Active Directory and Azure
- CompTIA A+ or Network+
- Scripting in PowerShell or Python
- Familiarity with ticketing systems such as ServiceNow`,
  },
];
