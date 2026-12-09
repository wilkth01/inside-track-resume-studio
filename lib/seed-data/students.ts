/* Fictional demo students. Names, contact details, employers and experiences are invented. */

export type SeedStudent = {
  key: string;
  name: string;
  email: string;
  classYear: string;
  major: string;
  template: "basic" | "professional" | "creative" | "academic";
  industry: string;
  resumeText: string;
};

export const SEED_STUDENTS: SeedStudent[] = [
  {
    key: "jordan",
    name: "Jordan Ellis",
    email: "jellis@demo.widener.edu",
    classYear: "2030",
    major: "Undeclared",
    template: "basic",
    industry: "Hospitality & Tourism",
    resumeText: `Jordan Ellis
jellis@demo.widener.edu | (484) 555-0142 | Chester, PA

EDUCATION
Widener University, Chester, PA
Bachelor of Arts, Undeclared, Expected May 2030

Springfield Township High School, Erdenheim, PA
High School Diploma, June 2026

EXPERIENCE
Dining Services Associate, Campus Dining at Widener, Chester, PA, Sept 2026 – Present
• Responsible for serving food to students
• Helped with cleaning the kitchen and dining room
• Worked the register during busy lunch shifts

Team Member, Rita's Water Ice, Glenside, PA, June 2025 – Aug 2025
• Duties included making orders and handling cash
• I was a team player and always on time

ACTIVITIES
Varsity Soccer, Springfield Township High School, Sept 2022 – Nov 2025
• Team captain senior year
• Participated in summer training camps

SKILLS
Microsoft Office, Customer Service, Cash Handling`,
  },
  {
    key: "priya",
    name: "Priya Raman",
    email: "praman@demo.widener.edu",
    classYear: "2028",
    major: "Nursing",
    template: "professional",
    industry: "Nursing & Health",
    resumeText: `Priya Raman
praman@demo.widener.edu | (610) 555-0178 | Media, PA | linkedin.com/in/priya-raman-demo

EDUCATION
Widener University, Dwyer School of Nursing, Chester, PA
Bachelor of Science in Nursing, Expected May 2028
GPA: 3.6 | Dean's List: Fall 2026, Spring 2027

CLINICAL EXPERIENCE
Student Nurse, Medical-Surgical Rotation, Crozer Demo Medical Center, Upland, PA, Jan 2027 – Apr 2027
• Provided care for 2–3 adult patients per shift under RN supervision on a 32-bed med-surg unit
• Assessed vital signs and documented findings in Epic electronic health records
• Delivered patient education on discharge medications to patients and families

Student Nurse, Pediatrics Rotation, Riverside Demo Children's Clinic, Wilmington, DE, Sept 2026 – Dec 2026
• Assisted with well-child visits and immunization screenings
• Collaborated with interdisciplinary team during daily huddles

WORK EXPERIENCE
Certified Nursing Assistant, Maplewood Demo Senior Living, Media, PA, June 2025 – Present
• Support activities of daily living for 12 residents per shift in a memory-care unit
• Record intake, output and vital signs and report changes to the charge nurse
• Trained 4 newly hired CNAs on facility safety and infection-control procedures

CERTIFICATIONS
BLS for Healthcare Providers (American Heart Association), Certified Nursing Assistant (Pennsylvania)

SKILLS
Epic EHR, Vital Signs, Patient Education, Infection Control, Spanish (conversational)`,
  },
  {
    key: "marcus",
    name: "Marcus Bell",
    email: "mbell@demo.widener.edu",
    classYear: "2027",
    major: "Civil Engineering",
    template: "professional",
    industry: "Engineering",
    resumeText: `Marcus Bell
mbell@demo.widener.edu | (267) 555-0119 | Philadelphia, PA | linkedin.com/in/marcus-bell-demo

OBJECTIVE
To obtain a full-time entry-level position in the field of civil engineering where I can utilize the skills and knowledge that I have gained through my education and my two co-op experiences in order to contribute to a company and grow as a professional engineer.

EDUCATION
Widener University, School of Engineering, Chester, PA
Bachelor of Science in Civil Engineering, Expected May 2027
GPA: 3.4 | Relevant Coursework: Structural Analysis, Geotechnical Engineering, Hydraulics, Transportation Engineering

ENGINEERING CO-OP EXPERIENCE
Civil Engineering Co-op, Keystone Demo Engineering Group, King of Prussia, PA, Jan 2026 – Aug 2026
• Was responsible for assisting the senior engineers with a wide variety of different tasks related to the design of stormwater management systems for several residential and commercial land development projects
• Worked on drafting site plans and grading plans using AutoCAD Civil 3D for 6 projects, which involved a lot of coordination with the project managers
• Performed field inspections of erosion and sediment control measures at 4 active construction sites and wrote up reports that were sent to the client
• Helped with quantity takeoffs and cost estimates for a $2.1M roadway improvement project

Construction Management Co-op, Delaware Valley Demo Builders, Wilmington, DE, Jan 2025 – Aug 2025
• Duties included reviewing submittals and RFIs and keeping track of them in a log for the project team
• Attended weekly progress meetings with the owner, architect and subcontractors and took meeting minutes
• Conducted daily safety walks and documented OSHA compliance issues on a 4-story mixed-use building

LEADERSHIP
Vice President, American Society of Civil Engineers (ASCE) Student Chapter, Sept 2025 – Present
• Organized concrete canoe team of 15 students that placed 3rd at the 2026 regional conference

SKILLS
AutoCAD Civil 3D, Revit, MATLAB, Microsoft Project, Excel, OSHA 10-Hour Certification`,
  },
  {
    key: "alicia",
    name: "Alicia Moreno",
    email: "amoreno@demo.widener.edu",
    classYear: "2029",
    major: "Business Administration",
    template: "basic",
    industry: "Business & Finance",
    resumeText: `Alicia Moreno
amoreno@demo.widener.edu | (302) 555-0163 | Wilmington, DE

EDUCATION
Widener University, School of Business Administration, Chester, PA
Bachelor of Science in Business Administration, Concentration in Finance, Expected May 2029
GPA: 3.2

EXPERIENCE
Sales Associate, Brandywine Demo Outfitters, Wilmington, DE, May 2025 – Present
• Helped customers find clothes and shoes
• Was in charge of the fitting rooms on weekends
• Worked on restocking the floor and doing inventory
• Handled the cash register and returns

ACTIVITIES
Treasurer, Latin American Student Association, Sept 2026 – Present
• Responsible for the club budget
• Helped with planning events like Noche Latina
• Participated in weekly e-board meetings

Member, Finance Club, Sept 2025 – Present

SKILLS
Excel, PowerPoint, Bilingual (English and Spanish), Hard worker, Detail-oriented`,
  },
  {
    key: "dana",
    name: "Dana Kowalski",
    email: "dkowalski@demo.widener.edu",
    classYear: "2027",
    major: "Psychology",
    template: "academic",
    industry: "Psychology & Social Sciences",
    resumeText: `Dana Kowalski
dkowalski@demo.widener.edu | (610) 555-0187 | Chester, PA

EDUCATION
Widener University, Chester, PA
Bachelor of Arts in Psychology, Minor in Statistics, Expected May 2027
GPA: 3.8 | Psi Chi Honor Society | Honors: Dean's List (all semesters)

RESEARCH EXPERIENCE
Undergraduate Research Assistant, Cognition and Emotion Lab (Demo), Widener University, Sept 2025 – Present
• Coded 240 video-recorded sessions for a study of emotion regulation in first-year college students
• Ran 45 participants through a computerized attention task following IRB-approved protocol
• Cleaned and analyzed survey data in SPSS and R, including reliability and correlation analyses
• Wrote the methods section draft for a manuscript in preparation

Summer Research Fellow, Mid-Atlantic Demo Summer Research Program, June 2026 – Aug 2026
• Designed and administered a Qualtrics survey on sleep and study habits (n = 312)
• Presented findings as a poster at the program's closing symposium

PUBLICATIONS
Kowalski, D., & Demo, R. (2027). Sleep quality and study strategies in first-year students. Manuscript in preparation.

PRESENTATIONS
Kowalski, D. (2026, August). Sleep, study habits, and GPA in first-year students [Poster]. Mid-Atlantic Demo Summer Research Symposium, Philadelphia, PA.
Kowalski, D., Lee, T., & Demo, R. (2027, April). Emotion regulation strategies and adjustment to college [Poster]. Widener Student Research Day, Chester, PA.

TEACHING
Teaching Assistant, PSY 105 Introduction to Psychology, Widener University, Jan 2026 – May 2026
• Held weekly review sessions for 30 students and graded quizzes

EXPERIENCE
Peer Mentor, Office of Student Success, Widener University, Sept 2025 – Present
• Mentor 8 first-year students on study skills and campus resources

SKILLS
SPSS, R, Qualtrics, APA Style, Literature Review, Data Coding`,
  },
  {
    key: "terrence",
    name: "Terrence Owens",
    email: "towens@demo.widener.edu",
    classYear: "2028",
    major: "Communication Studies",
    template: "creative",
    industry: "Communications & Media",
    resumeText: `Terrence Owens
towens@demo.widener.edu | (215) 555-0134 | Philadelphia, PA | terrenceowens-demo.com

EDUCATION
Widener University, Chester, PA
Bachelor of Arts in Communication Studies, Expected May 2028

EXPERIENCE
Social Media Intern, Northside Demo Arts Collective, Philadelphia, PA, May 2026 – Aug 2026
• Planned and posted content for Instagram, TikTok and Facebook using a weekly content calendar
• Grew Instagram followers from 2,400 to 3,900 over 12 weeks with short-form video series
• Wrote captions and press release drafts for 3 summer gallery openings
• Shot and edited 20+ Reels in Premiere Pro and Canva

Music Director and On-Air Host, WDNR Demo Student Radio, Widener University, Sept 2025 – Present
• Host a weekly 2-hour show featuring local Philadelphia artists
• Curate the station's rotation and coordinate a team of 6 DJs
• Interviewed 10 local musicians for the station's podcast series

Barista, Corner Demo Coffee, Philadelphia, PA, June 2024 – Present
• Serve 150+ customers per shift in a high-volume cafe

SKILLS
Adobe Premiere Pro, Photoshop, Canva, Hootsuite, Audio Editing (Audacity), Copywriting, Photography`,
  },
  {
    key: "sam",
    name: "Sam Whitaker",
    email: "swhitaker@demo.widener.edu",
    classYear: "2028",
    major: "Criminal Justice",
    template: "professional",
    industry: "Criminal Justice",
    resumeText: `Sam Whitaker
swhitaker@demo.widener.edu | (610) 555-0121 | Aston, PA

EDUCATION
Widener University, Center for Continuing Studies, Chester, PA
Bachelor of Science in Criminal Justice, Expected December 2028
GPA: 3.7

Delaware County Community College (Demo), Media, PA
Associate of Applied Science in Administration of Justice, May 2025

MILITARY EXPERIENCE
Sergeant (E-5), Military Police, United States Army (Demo), Fort Example, Sept 2014 – Aug 2020
• Supervised a squad of 9 soldiers conducting base security and access-control operations
• Trained soldiers on de-escalation, use-of-force policy and report writing
• Investigated and documented 60+ incidents with accurate chain-of-custody records
• Maintained secret security clearance

WORK EXPERIENCE
Loss Prevention Supervisor, Tri-State Demo Retail, Springfield, PA, Oct 2020 – Present
• Lead a team of 4 loss prevention officers across 2 store locations
• Reduced inventory shrink by 18% in one year by redesigning camera coverage and training staff
• Partner with local police on theft investigations and testify at hearings when required

CERTIFICATIONS
CPR/First Aid, Crisis Intervention Team (CIT) Training

SKILLS
Report Writing, Investigations, De-escalation, Microsoft Office, Team Leadership`,
  },
  {
    key: "lena",
    name: "Lena Hoffman",
    email: "lhoffman@demo.widener.edu",
    classYear: "2027",
    major: "Computer Science",
    template: "basic",
    industry: "Computer Science & IT",
    resumeText: `Lena Hoffman
lhoffman@demo.widener.edu | (484) 555-0196 | Chester, PA | github.com/lena-hoffman-demo

EDUCATION
Widener University, Chester, PA
Bachelor of Science in Computer Science, Minor in Mathematics, Expected May 2027
GPA: 3.5 | Relevant Coursework: Data Structures, Algorithms, Databases, Computer Networks, Software Engineering

TECHNICAL EXPERIENCE
IT Help Desk Technician, Widener University Information Technology Services (Demo), Chester, PA, Sept 2024 – Present
• Resolve 25+ tickets per week for students and staff covering accounts, Wi-Fi, printing and Office 365
• Image and deploy laptops for new faculty using Windows deployment tools
• Wrote 12 knowledge-base articles that cut repeat password-reset tickets

PROJECTS
Course Scheduler Web App, Software Engineering capstone, Jan 2026 – May 2026
• Built a React and TypeScript front end with a team of 4, using Git and GitHub pull requests
• Designed a SQL database schema for 1,200 course sections and wrote REST API endpoints
• Wrote unit tests for scheduling conflicts

Network Traffic Visualizer, Personal project, Summer 2025
• Created a Python tool that parses packet captures and charts traffic by protocol

ACTIVITIES
Member, Women in Computing (Demo chapter), Sept 2024 – Present

SKILLS
Python, Java, JavaScript, TypeScript, React, SQL, Git, Linux, Windows, Active Directory, Office 365`,
  },
];

export const DEMO_DISCLAIMER = "Demo data: fictional student created for this proof of concept.";
