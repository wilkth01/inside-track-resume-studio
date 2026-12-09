# Build Plan: Widener Resume Builder and Reviewer (Proof of Concept)

Prepared for Claude Code by Tom Wilk, Special Advisor to the Provost for AI Strategy, Widener University. December 2026.

## 0. What you are building

This is an internal web app for Widener's Career Design & Development (CDD) office. A student opens it and chooses one of two paths:

1. **Review my resume.** The student uploads or pastes a resume. The app then:
   - scores it against an admin-editable rubric;
   - checks it against admin-maintained keyword lists, or against a specific job posting;
   - gives line-by-line recommendations;
   - offers an AI chat for follow-up questions.
2. **Build my resume.** The student can optionally upload an existing resume, then picks one of three pathways:
   - **Full guidance:** an AI coach that walks them through it step by step, asking questions and helping them see the skills they've developed and shown.
   - **The Inside Track:** partial guidance. An animated, interactive version of CDD's "My Inside Track" map, which moves from station to station.
   - **Quick form:** low guidance. A structured form.

   All three pathways feed one resume, which can be rendered in four templates and exported.

There is also an **admin back end** for CDD staff. It covers:
- usage reporting (who used the tool, how often, and for what);
- rubric editing with version history and calibration;
- keyword list management;
- an analytics view showing where students struggle, so the rubric can be revised.

This is a **proof of concept**, not a production deployment. It runs locally on Tom's Windows machine and must be a complete, polished, working demo. Use fictional seed data only.

### Visual north star
**The Inside Track is the organizing idea of the entire site.** CDD already uses it with students: `inside-track-map-1200x750.png` in this folder is the printed map. The look should carry everywhere:
- the dotted-grid ground;
- the connector "track" lines;
- the three box styles (thick yellow, thick royal blue, thick navy);
- the dashed bracket-corner boxes;
- the navy footer band with yellow type.

Combine that with the Widener brand system in `brand/`. It should look like something University Relations would sign off on and students would want to use.

---

## 1. Inputs in this folder

| Path | What it is |
|---|---|
| `inside-track-map-1200x750.png` | CDD's "My Inside Track" map. Source for the Inside Track pathway and the site's visual motif. |
| `brand/BRAND_BOOK.md` | The Widener design system's brand book: voice, color, type, layout, motion, states, logo rules. **Read all of it.** |
| `brand/tokens.css` | CSS custom properties for color, spacing, type, radius and shadow, plus `@font-face` rules pointing at `fonts/`. |
| `brand/tokens.json` | The same tokens in structured form, with usage notes. |
| `brand/brand-base.css` | Motion durations and easings, scrims, composed type roles, responsive aliases, the two-tone focus ring, element defaults. |
| `brand/fonts/` | Barlow (10 weights) and Arvo (4 styles), OFL-licensed. Licenses are in `brand/licenses/`. |
| `brand/logos/` | Official Widener University lockups (long and stacked; royal blue, white, white with blue shield, black). See `brand/logos/README.md`. |

Brand essentials, in case you skim (the brand book governs):
- **Colors:** WU Blue `#0072BC` (primary), WU Yellow `#FFE500` (accent only, at most about 5% of any composition, never a text background on white), Navy `#00053E`, Light Blue `#7BAFDE`. Neutrals are cool grays.
- **Type:** Barlow for headlines (800/900, labels in caps with 0.13em tracking), UI and body (17px / 1.65). Arvo for quotes and subheads.
- **Shape:** square corners (cards 0px; buttons and inputs 2px). No 8px+ radius on cards.
- **Focus ring:** two-tone navy-and-yellow, everywhere.
- **Voice:** second person ("your resume"), Title Case headings, verb-first 2–3 word buttons ("Start Building", "Review My Resume"). No emoji. Avoid "world-class", "cutting-edge", "leverage", "journey".
- **Logos:** place the official PNGs and never recreate the wordmark in type. Clear space on all sides equals the shield height.

---

## 2. Tech stack

Use current stable versions and pin exact versions in `package.json`.

- **Next.js** (App Router) + **TypeScript** (strict) + **React**.
- **Tailwind CSS**, with the theme mapped to the CSS variables in `brand/tokens.css`. Don't hard-code hex values in components; reference tokens.
- **Motion** (the library formerly called Framer Motion) for animation. Hand-written SVG for the Inside Track map.
- **Prisma + SQLite** for persistence. It works on Windows with no native build step.
- **Zod** for validating every LLM response and every API input.
- **LLM SDKs:** `@anthropic-ai/sdk` and `openai`, behind one adapter (§5).
- **Document parsing:** `pdfjs-dist` (or `unpdf`) for PDF, `mammoth` for DOCX, plain text. Cap uploads at 5 MB. Scanned or image-only PDFs show a friendly "paste your text instead" message.
- **Export:** `docx` for Word files (the primary export, because students need to edit). For PDF, use a print stylesheet with `@page` letter size and a "Download PDF" button that triggers the browser's print-to-PDF dialog.
- **Charts:** Recharts, styled with brand tokens.
- **Tests:** Vitest (unit) and Playwright (end-to-end and screenshots).
- **Icons:** Lucide, pinned version, 2px stroke, as the brand book specifies.

Self-host all fonts. Brand UI fonts come from `brand/fonts/`. Resume template fonts come from `@fontsource` packages (§8).

Two additions to the brand set, each flagged in a code comment:
- **Barlow Condensed** (Black and ExtraBold, via `@fontsource/barlow-condensed`) for the "MY INSIDE TRACK" display lettering and station labels only. The poster uses a heavy compressed face. The brand guide assigns Geogrotesque XCompressed to labels and callouts, and Barlow Condensed is its natural free substitute.
- Resume template fonts (§8). They are not brand fonts, because student resumes must not carry Widener branding.

---

## 3. Information architecture

```
/                       Landing: "Review" or "Build" (plus Sign In for the demo)
/signin                 Demo sign-in (name + email, or pick a fictional demo student)
/review                 Upload/paste → choose review type → results
/review/[id]            Review results: score, criteria, keywords, line-by-line, chat
/build                  Optional upload → choose pathway
/build/coach            Full guidance: AI coach chat + live preview
/build/inside-track     Partial guidance: animated Inside Track map
/build/form             Low guidance: structured form + live preview
/build/finish           Choose template, preview, export, "Send to Review"
/my                     The student's saved resumes and past reviews
/admin                  Password-protected staff area
  /admin                Dashboard
  /admin/users          Who used it, how often
  /admin/rubric         Rubric editor + versions + calibration
  /admin/keywords       Keyword lists + suggestion queue
  /admin/postings       Saved sample job postings
  /admin/settings       LLM provider/model status, token usage and estimated cost, data reset
```

Global chrome:
- A slim utility bar ("Career Design & Development", contact line).
- A header with the Widener long logo (royal blue on white) and the app name **"Inside Track Resume Studio"**. Treat this name as a working title and keep it in a single config constant so it can be renamed.
- A navy footer band modeled on the poster's footer: "CAREER DESIGN AND DEVELOPMENT" in white caps and "610-499-4176 · 526 E. 14th St." in yellow.

---

## 4. Data model (Prisma)

The core types are below. Add fields where implementation needs them, and keep the names.

```ts
// The single source of truth for a resume. All three build pathways and the review path read/write this.
type ResumeData = {
  contact: { name: string; email?: string; phone?: string; location?: string; linkedin?: string; website?: string };
  targetRole?: string;              // from "Exploring My Options" / "Short-term Plans"
  summary?: string;                 // optional; generated only from student input
  education: Array<{ id; school; degree; major?; minor?; gradDate?; gpa?; honors?: string[]; coursework?: string[]; studyAbroad?: string }>;
  experience: Array<{ id; kind: 'job'|'internship'|'coop'|'externship'|'research'|'leadership'|'volunteer'|'activity'|'global'|'project';
                      title; org; location?; start?; end?; bullets: Array<{ id; text; competencies: Competency[] }> }>;
  skills: { technical: string[]; languages: string[]; certifications: string[]; other: string[] };
  competencies: Competency[];       // aggregated "skills tray"
  // CV-only sections (used by the Academic CV template)
  publications?: Entry[]; presentations?: Entry[]; grants?: Entry[]; teaching?: Entry[]; awards?: Entry[]; references?: Entry[];
  meta: { insideTrack: Record<StationId, { status: 'empty'|'started'|'done'; notes?: string }> ; longTermPlans?: string };
};

type Competency = 'career-self-development'|'communication'|'critical-thinking'|'equity-inclusion'
                 |'leadership'|'professionalism'|'teamwork'|'technology';   // NACE Career Readiness Competencies
```

Prisma models:
- **User** (`id`, `name`, `email`, `role: STUDENT|ADMIN`, `classYear?`, `major?`, `createdAt`)
- **Resume** (`id`, `userId`, `title`, `data Json` (ResumeData), `templateId`, `pathway: COACH|INSIDE_TRACK|FORM|UPLOAD`, timestamps)
- **CoachSession** (`id`, `resumeId`, `messages Json`, `currentStep`, timestamps)
- **Review** (`id`, `userId`, `resumeId?`, `sourceText`, `reviewType: RUBRIC|RUBRIC_KEYWORDS|POSTING`, `rubricVersionId`, `postingId?`, `overallScore`, `criterionScores Json`, `keywordReport Json`, `lineFeedback Json`, `deterministicChecks Json`, `createdAt`)
- **ReviewChat** (`id`, `reviewId`, `messages Json`)
- **SuggestionAction** (`id`, `reviewId`, `lineId`, `action: ACCEPTED|DISMISSED|EDITED`, `createdAt`)
- **Rubric** (`id`, `name`, `version`, `status: DRAFT|PUBLISHED|ARCHIVED`, `appliesTo: RESUME|CV`, `notes`, `publishedAt`, `createdBy`)
- **RubricCriterion** (`id`, `rubricId`, `key`, `name`, `description`, `weight`, `levels Json` (4 levels, each with a score and descriptor), `order`)
- **KeywordList** (`id`, `name`, `category: COMPETENCY|ACTION_VERB|WEAK_PHRASE|INDUSTRY`, `industry?`, `updatedAt`)
- **Keyword** (`id`, `listId`, `term`, `synonyms String[]` (stored as JSON), `weight`)
- **KeywordSuggestion** (`id`, `term`, `count`, `sourcePostingIds Json`, `status: PENDING|APPROVED|DISMISSED`, `targetListId?`)
- **JobPosting** (`id`, `title`, `org`, `text`, `analysis Json`, `savedByAdmin Boolean`, `createdAt`)
- **CalibrationSample** (`id`, `label`, `resumeText`, `counselorScores Json` (by criterion key), `notes`)
- **UsageEvent** (`id`, `userId`, `type`, `payload Json`, `createdAt`). Event types:
  - `session_start`
  - `path_selected`
  - `build_pathway_selected`
  - `inside_track_station_completed`
  - `coach_message`
  - `review_started`
  - `review_completed`
  - `suggestion_action`
  - `template_selected`
  - `export_docx`
  - `export_pdf`
  - `review_chat_message`
- **LlmCall** (`id`, `task`, `provider`, `model`, `inputTokens`, `outputTokens`, `latencyMs`, `ok`, `createdAt`). Used for cost reporting.

---

## 5. LLM layer

### 5.1 Adapter
Put the adapter in `lib/llm/`, with one interface and three implementations: `anthropic`, `openai` and `mock`.

```ts
interface LlmProvider {
  json<T>(task: TaskName, args: { system: string; messages: Msg[]; schema: ZodSchema<T>; maxTokens?: number }): Promise<T>;
  stream(task: TaskName, args: { system: string; messages: Msg[] }): AsyncIterable<string>;   // for chat UIs
}
```

- Select the provider with `LLM_PROVIDER=anthropic|openai|mock` and the model with `LLM_MODEL`. Defaults:
  - Anthropic: `claude-sonnet-5-5` for the coach, scoring and feedback; `claude-haiku-5-5` for parsing and keyword extraction (`LLM_MODEL_FAST`).
  - OpenAI: require `LLM_MODEL` to be set explicitly, and show a clear setup error if it isn't.
- Get structured output through tool use / JSON schema on Anthropic and structured outputs on OpenAI. Convert the Zod schema to JSON Schema, validate the reply with Zod, and retry once with the validation error appended. On a second failure, return a graceful error to the UI.
- Use temperature 0 for scoring and feedback (consistency matters), and a moderate temperature for the coach.
- Log every call to `LlmCall`. The admin Settings page shows token totals and estimated cost, with per-model prices in a config file.
- **Mock provider:** returns deterministic, realistic fixtures for every task, keyed to the seeded fictional students and postings, so the whole demo works offline and the end-to-end tests are stable. Mock chat replies stream word by word so the UI behaves the same as with a real provider.

### 5.2 Privacy guard
Before any text goes to a real provider, `redact()` replaces the student's name, email, phone, street address and URLs with tokens (`[[NAME]]`, `[[EMAIL]]` …). `restore()` puts them back in the output. Unit-test both. Show a short notice on upload: "Don't include information you wouldn't put on a resume. This demo sends resume text to an AI service with your contact details removed."

### 5.3 Tasks and prompts
Keep each system prompt in `lib/llm/prompts/<task>.ts`, with the Zod schema beside it.

| Task | Input | Output (schema) |
|---|---|---|
| `parseResume` | raw text | `ResumeData` (best effort; unknowns left empty) |
| `analyzePosting` | posting text | `{ title, org, requiredSkills[], preferredSkills[], keywords[], responsibilities[], level }` |
| `scoreResume` | resume text (with line ids), rubric criteria + level descriptors, deterministic findings, optional posting analysis | `{ criteria: [{ key, level: 1-4, rationale, evidenceLineIds[] }], overallComment }` |
| `lineFeedback` | numbered lines, rubric, posting analysis? | `{ items: [{ lineId, severity: 'strength'|'suggestion'|'issue', category, comment, rewrite?, competencies[] }] }` |
| `coachTurn` | ResumeData, current step, recent messages, student message | `{ reply, updates: ResumePatch[], proposedBullets?: [{ experienceId, text, competencies[] }], nextStep?, quickReplies?: string[] }` |
| `polishEntry` | the student's raw notes for one Inside Track station or form entry | `{ bullets: [{ text, competencies[] }], followUpQuestions: string[] }` |
| `reviewChat` | review context + question | streamed text |
| `suggestKeywords` | analyzed postings not yet in keyword lists | `{ terms: [{ term, listCategory, reason }] }` |

**Prompt rules shared by every task**, stated explicitly in each system prompt:
- Never invent jobs, titles, dates, numbers, employers or accomplishments. Rewrite only what the student supplied. Where a metric would help, use a bracketed placeholder (`[#]`, `[%]`) and tell the student to fill it in.
- Keep the student's own words wherever they're already strong.
- Write in plain, encouraging, direct language for undergraduates. No flattery, no emoji.
- Don't tell students to "beat the ATS". Frame keyword matching as showing evidence for what an employer asked for.

**Coach persona (`coachTurn`):**
- Ask one question at a time, and keep each turn to 1–3 sentences.
- Follow the station order in §7.2, adapted to the student. Skip what they don't have and probe what they underrate: campus jobs, athletics, caregiving, commuting while working, class projects.
- After each experience, ask what the student actually did and what changed because of it. Then ask which skill it shows, and offer the NACE competencies as quick-reply chips. Draft 1–2 bullets for the student to approve, edit or reject; nothing enters the resume until the student approves it.
- Offer `quickReplies` chips where they speed things up.

---

## 6. Review path

### 6.1 Flow
1. **Input.** The student drags in a PDF/DOCX/TXT file, pastes text, or picks one of their saved resumes. Parse the text and show it as a clean, numbered-line preview so the student can confirm it was read correctly.
2. **Choose a review type** (three large cards):
   - **Rubric Review:** CDD's published rubric.
   - **Rubric + Keywords:** the rubric plus keyword lists for a chosen field (select an industry list; general lists always apply).
   - **Match a Job Posting:** paste a posting or pick a sample. The app runs `analyzePosting`, then scores the rubric and checks keyword coverage against that posting.
3. **Processing.** Show a branded progress state: a track line drawing through stations labelled "Reading", "Scoring", "Checking Keywords", "Line-by-Line". Run the deterministic checks immediately and the LLM tasks in parallel.
4. **Results page** (`/review/[id]`). Layout:
   - **Top band:** overall score as a large Barlow Black stat out of 100, the rubric version used, the review type, and a one-paragraph overall comment.
   - **Criteria panel:** one row per criterion with a 4-level meter, its weight, the rationale, and clickable evidence lines that scroll the resume pane and highlight them.
   - **Keyword panel:**
     - matched and missing terms, grouped by list or by posting requirement, shown as tags;
     - for postings, coverage percentages for required and preferred skills separately;
     - weak phrases found ("responsible for", "duties included", "helped with") with stronger alternatives.
   - **Line-by-line pane (centerpiece):**
     - The resume sits on the left as a document. Each line has a gutter marker: strength (blue), suggestion (light blue), issue (yellow marker with a navy outline, never yellow text on white).
     - Selecting a line opens a feedback card on the right with the comment, the suggested rewrite shown as a diff, the competency tags, and **Accept / Edit / Dismiss** buttons. Accepting updates the working copy, which can be downloaded or sent to the builder.
     - Keyboard navigation: `j`/`k` move between flagged lines.
   - **Chat drawer:** "Ask about this review". It streams answers grounded in the review results and the resume text.
   - **Actions:** Re-review after edits (shows score change), Open in Builder (converts to ResumeData), Download Revised (DOCX).

### 6.2 Deterministic checks
These run in code, not the LLM. They are cheap and consistent, and the LLM sees them as input.
- Page and length estimate, and word count.
- Contact info present: email and phone formats.
- Section headers detected.
- Date format consistency.
- Bullets: count per entry, lines starting with an action verb (from the ACTION_VERB lists), first-person pronouns.
- Quantification rate: share of bullets that contain a number, %, $ or a time span.
- Weak phrases (WEAK_PHRASE list).
- Tense consistency for current and past roles (heuristic).
- **Keyword matching:** case-insensitive with light stemming and the synonym lists. Multi-word phrases match as phrases. Report the matched term, the variant found, and the line id.

### 6.3 Scoring
- Each criterion is scored 1–4 by the LLM against its level descriptors, informed by the deterministic findings. Overall = the weighted sum, normalized to 0–100.
- Store the rubric version on every review, so that scores from different rubric versions are never mixed in analytics without being labelled.
- Show a visible note on results: "AI scoring is a starting point. Bring this to a Career Design & Development counselor for a full review." Include a link to schedule (a placeholder URL in config).

---

## 7. Build path

### 7.1 Entry
`/build` first asks: **"Do you have a resume already?"**
- **Yes:** upload or paste it. `parseResume` produces a ResumeData pre-fill, which the student reviews quickly.
- **No:** start fresh.

Then show three pathway cards, each with a short description and a time estimate:

| Card | Guidance | Description |
|---|---|---|
| **Coach Me Through It** | Full guidance | "Answer questions one at a time. We'll help you see the skills in what you've done." |
| **Take the Inside Track** | Partial guidance | "Move station by station through your Widener experience, with help when you want it." |
| **I'll Fill It In** | Low guidance | "A quick form with tips beside each field." |

Students can switch pathways at any time without losing work, because all three edit the same ResumeData. A persistent **live preview** shows the resume in the chosen template: a right-hand panel on desktop, a toggle on mobile.

### 7.2 Inside Track stations
These come from the map. Trace the connector lines in `inside-track-map-1200x750.png` and follow them. If your tracing differs from this default order, the image wins.

| # | Station (poster label) | Poster box style | Feeds ResumeData |
|---|---|---|---|
| 1 | Name | thick yellow, rounded | `contact` |
| 2 | Major & Minor | dashed bracket corners | `education` (degree, major, minor, grad date, GPA optional, honors, coursework) |
| 3 | Exploring My Options ("I'm interested in:") | thick navy | `targetRole`, chosen industry keyword list (not printed directly) |
| 4 | Research & Creative Activities | thick yellow | `experience` kind `research`/`project`; CV publications and presentations |
| 5 | Paid Jobs (on and off campus) | dashed bracket corners | `experience` kind `job` |
| 6 | Internships, Externships, & Co-ops | thick royal blue | `experience` kind `internship`/`externship`/`coop` |
| 7 | Leadership Experiences (courses, workshops, campus events) | thick navy | `experience` kind `leadership` |
| 8 | Civic Engagement (volunteerism, service learning, advocacy) | dashed bracket corners | `experience` kind `volunteer` |
| 9 | Global Experiences (study abroad, domestic excursions, cultural immersions) | thick royal blue | `education.studyAbroad` or `experience` kind `global` |
| 10 | Extracurriculars (clubs, organizations, athletics, performing arts) | thick yellow | `experience` kind `activity` |
| 11 | Short-term Plans (first job, graduate school, travel, professional development) | navy circle | `targetRole`, `summary` |
| 12 | Longer-term Plans (dream careers, global explorations, engaged citizenship, life of learning) | dashed bracket corners | `meta.longTermPlans` (reflection only, not printed) |

### 7.3 Pathway A: Coach Me Through It (full guidance)
- **Layout:** chat on the left, live preview on the right. Above the chat, a mini Inside Track progress rail (the 12 stations as small nodes on a track line) shows where the conversation is.
- **Messages:** coach bubbles are plain blocks with a navy left rule. Student messages are right-aligned light-blue blocks with square corners.
- **Quick replies and approvals:** quick-reply chips sit under coach messages. Proposed bullets appear as approval cards with **Add to Resume / Edit / Not Quite**.
- **Skills tray:** a bottom strip collects competency chips as they're confirmed, with a count per competency. When a chip lands, a short fade plus a light pulse on the tray counter. No flying.
- **Saving:** the session autosaves and resumes on return.
- **Final step:** the coach offers a summary or objective, built only from the student's stated short-term plans. Then it hands off to `/build/finish`.

### 7.4 Pathway B: Take the Inside Track (partial guidance)
This is the showpiece. It must feel crafted, smooth and alive, and be clearly recognisable as CDD's map brought to life.

**The motion exception.** The brand book limits motion to fades. That rule still governs the rest of the site. The Inside Track map is a deliberate exception: path drawing, camera moves and a travelling marker are allowed here and only here. Still no bounce, overshoot or springy wobble. Use `--ease-emphasis` (`cubic-bezier(.16,1,.3,1)`) and durations of 600–900ms for camera moves.

**Rendering.** Rebuild the map as SVG with a viewBox of 1200 × 750. **Do not use the PNG as a background image.** Use the PNG only as a reference for layout and fidelity:
- dotted grid: royal-blue dots at the poster's density;
- connector paths following the poster's routes;
- the 12 stations with their exact box styles;
- "MY INSIDE TRACK" in Barlow Condensed Black, navy with a fine outline treatment like the poster;
- the navy footer band.

Every station is a real, keyboard-focusable button with an accessible name.

**Intro sequence** (about 3 seconds; skippable; shown once per session):
1. The dots fade in as a soft diagonal wave (opacity only).
2. The title fades up.
3. The track path draws from Name through every station in order (stroke-dashoffset). Each station's box fades in as the line reaches it.
4. A marker settles on Name: a 14px WU Yellow dot with a 2px navy ring and a faint pulse halo.

**Moving between stations:**
- **Next:** the marker travels along the real path geometry to the next station (`getPointAtLength`, eased), and the traversed segment changes from a dotted gray line to solid royal blue.
- **Camera:** at the same time, the camera pans and zooms to the station (animate the SVG viewBox, or a transform on a wrapping group).
- **Opening a station:** the box expands into an entry panel through a shared-layout transition. On desktop the panel docks to the right at about 40% width while the map stays visible, zoomed, on the left. On mobile it becomes a full-height sheet.

**Entry panel per station:**
- The station's poster subtitle as a hint.
- 2–4 short guiding prompts, such as "What did you do day to day?", "What are you proud of?" and "Who did you work with?".
- Fields for org, title and dates, and a free-text "notes in your own words" box.
- Buttons: **Help Me Phrase This** (runs `polishEntry` and returns 2–3 bullet options plus follow-up questions), **Add Another**, and **Skip This Station**.
- Competency chips the student can tag. Suggested chips are pre-highlighted, but only the student confirms them.

**Completed stations:**
- The border thickens to its full poster weight.
- A small navy check badge appears in the corner.
- A one-line summary appears inside the box ("2 entries · Teamwork, Leadership").

**Navigation and modes:**
- **Overview mode:** a button zooms out to the full map. The student can click any station to jump there, in any order; the marker takes the shortest route along the track.
- **Skills tray:** the same as in Coach mode, along the bottom.
- **Finish:** when at least Name and Major & Minor are complete, a **Finish My Resume** button appears in the footer band.
- **Reduced motion:** with `prefers-reduced-motion`, there is no camera movement and no path travel. Use cross-fades, the marker jumps between stations, and the intro is skipped.
- **Mobile (<768px):** the map becomes a vertical track, with stations stacked along one vertical line using the same box styles. Use the same marker and the same expand-to-sheet behavior.

**Performance:**
- Animate transforms, opacity and stroke-dashoffset only.
- Hold 60fps on a mid-range laptop in Chrome and Edge. Verify with the Performance panel or a Playwright trace.

### 7.5 Pathway C: I'll Fill It In (low guidance)
- Sections map to the same ResumeData: Contact, Education, Experience (with a kind selector), Skills, and optional CV sections.
- Each field has a one-line tip in `text-secondary`.
- Bullet fields offer **Check This Bullet**, which runs deterministic checks inline (action verb, number, length) and offers an optional AI rewrite.
- Repeatable groups have add, remove and drag reorder.
- Validation states follow the brand book: a `danger-500` border plus a message, never color alone.

### 7.6 Finish
`/build/finish` brings the work together:
- template picker (four thumbnails, live switching);
- full-page preview;
- section reordering;
- **Download Word (.docx)**, **Download PDF** (print), **Send to Review** (opens the review flow with this resume pre-loaded), and **Save**.

---

## 8. Resume templates

There are four templates, each a React component that renders ResumeData, with a matching DOCX generator. Previews render at true letter size (8.5 × 11 in) and scale to fit. **No Widener logo or brand colors on student resumes.** These are the student's own documents.

| Template | Purpose | Design | Fonts (screen / DOCX) |
|---|---|---|---|
| **Basic** | Most students; first-years to seniors | Single column, name centered, clear section rules, reverse-chronological | Carlito (`@fontsource/carlito`) / Calibri |
| **Professional** (the "more advanced" option) | Students with co-ops and internships, or a targeted search | Single column with a short summary, a "Relevant Experience" vs "Additional Experience" split, a skills block grouped by type, refined typographic hierarchy | Source Sans 3 body + EB Garamond name and headers / Calibri + Garamond |
| **Creative** | Communications, design, arts, marketing | Two-column layout with a narrow accent sidebar (contact, skills, links). Choice of 4 non-Widener accent colors (deep teal, burgundy, slate, forest). Show a visible note that some employer systems read two-column layouts poorly, and offer a one-click switch to Professional. | Work Sans + Fraunces / Arial + Georgia |
| **Academic CV** | Graduate school, research positions, fellowships | Multi-page. Sections: Education, Research Experience, Publications, Presentations, Grants & Awards, Teaching, Professional Service, Skills, References. Page numbers and the name in the running header from page 2. | Source Serif 4 / Georgia |

- All templates must produce clean, selectable, single-flow text in both PDF and DOCX: real headings and real bullet lists, with no text in images or text boxes.
- DOCX output uses Word's built-in heading styles and native numbering for bullets.

---

## 9. Admin back end

Protected by `ADMIN_PASSWORD` from `.env.local`, with a session cookie. Note in the README that production would use SSO.

### 9.1 Dashboard (`/admin`)
For a selectable date range (default: the last 30 days):
- **KPI tiles** (StatCard style): active students, reviews completed, resumes built, exports, average overall score, and suggestion acceptance rate.
- **Charts** (Recharts, brand tokens; WU Blue primary, Light Blue secondary, Navy text; yellow only as a highlight marker):
  - weekly active students (line);
  - reviews vs builds per week (grouped bars);
  - build pathway mix (bars);
  - review type mix (bars);
  - **criterion averages, sorted lowest first** (horizontal bars; this is the "where students struggle" view that informs rubric revision);
  - average score trend by rubric version (line, with version markers);
  - **most-missing keywords** (top 15, horizontal bars);
  - Inside Track station completion funnel (drawn as a horizontal funnel);
  - template usage (bars).
- **CSV export** for every chart and for the raw event log.

### 9.2 Users (`/admin/users`)
- **Table:** name, email, class year, major, first seen, last seen, sessions, reviews, builds, exports.
- **Sorting and filtering:** sortable columns, search, and filters by class year and major.
- **Detail view:** clicking a student opens their activity timeline, plus links to their reviews in read-only mode.
- **Export:** CSV of the table.

### 9.3 Rubric (`/admin/rubric`)
- Shows the published rubric and its version history.
- **New Draft** clones the published version. In the editor, staff can:
  - edit the name, description and weight of each criterion;
  - edit the four level descriptors;
  - reorder criteria (drag);
  - add and remove criteria.
  - A live weight total must equal 100 before publishing.
- **Calibrate:** runs the draft against all CalibrationSamples and shows a table of AI level vs counselor level per criterion, the exact-match and within-1 agreement rates, and the samples with the largest disagreement. Staff can add or edit calibration samples (paste text, enter counselor levels).
- **Publish:** with a confirmation and a required change note. Previous versions stay viewable, and reviews keep their version.
- **Separate rubrics for resumes and CVs.** The Academic CV review uses the CV rubric.

### 9.4 Keywords (`/admin/keywords`)
- **Lists by category:**
  - Competencies (NACE);
  - Action Verbs;
  - Weak Phrases;
  - Industry lists: Nursing & Health, Business & Finance, Engineering, Computer Science & IT, Psychology & Social Sciences, Education, Communications & Media, Criminal Justice, Hospitality & Tourism, Natural Sciences.
- CRUD on terms and synonyms, CSV import and export, and an "updated" date on each list.
- **Suggestion queue:** terms that appear repeatedly in analyzed job postings but in no list, shown with frequency and source postings. Staff can approve a term into a chosen list or dismiss it. This is how the lists stay current. Add a **Refresh Suggestions** button that runs `suggestKeywords` over postings analyzed since the last run.

### 9.5 Postings (`/admin/postings`)
Staff can save sample postings that students can pick in "Match a Job Posting".

### 9.6 Settings (`/admin/settings`)
- **LLM status:** the provider, model and key status (present or missing, never displayed).
- **Usage and cost:** token usage and estimated cost by task and model.
- **Demo controls:** **Reset Demo Data** (re-seeds, with confirmation) and **Delete Student Data Older Than N Days**. The second demonstrates a retention control.

---

## 10. Seed data (all fictional, labelled "Demo data" in the admin UI)

### Students
Eight students, each with a resume (text and ResumeData) and a range of quality.

| Student | Background | Resume notes |
|---|---|---|
| Jordan Ellis | First-year, undeclared | Campus dining job, high school athletics. Thin resume. |
| Priya Raman | Junior, nursing | Clinical rotations, CNA job. |
| Marcus Bell | Senior, civil engineering | Two co-ops. Strong but wordy. |
| Alicia Moreno | Sophomore, business | Retail, club treasurer. Weak verbs. |
| Dana Kowalski | Senior, psychology | Research lab. Wants grad school; good Academic CV case. |
| Terrence Owens | Junior, communications | Student radio, social media internship. Creative template case. |
| Sam Whitaker | Adult learner, criminal justice | Prior military and work history. |
| Lena Hoffman | Senior, computer science | Projects and an IT help desk job. |

### Rubric v1 (resume)
This rubric is a placeholder for CDD to replace. Say so in its notes field. Weights total 100.

| Key | Criterion | Weight |
|---|---|---|
| `header` | Contact & Header | 5 |
| `format` | Format & Readability | 15 |
| `organization` | Organization (sections suit the student's level) | 10 |
| `bullets` | Accomplishment Statements (action verbs, specific actions) | 20 |
| `impact` | Results & Quantification | 10 |
| `relevance` | Relevance & Targeting | 15 |
| `skills` | Skills & Competencies (evidence for NACE competencies) | 10 |
| `mechanics` | Language & Mechanics | 10 |
| `concision` | Length & Concision | 5 |

Write concrete four-level descriptors for each criterion (1 Beginning, 2 Developing, 3 Proficient, 4 Exemplary).

### Rubric v1 (CV)
Adapt the resume rubric for CVs, adding Research & Scholarship and Citation Format criteria.

### Rubric v0 (archived)
An older version, so the version history and trend chart have something to show.

### Keyword lists
- Competencies: NACE competencies with related terms.
- About 150 action verbs by category.
- About 25 weak phrases with suggested replacements.
- The ten industry lists, 30–60 terms each.

### Job postings
Five fictional postings with fictional organizations:
- new-grad RN;
- marketing coordinator;
- civil engineering co-op;
- psychology research assistant;
- IT support analyst.

### Usage history
Eight weeks of events across about 60 fictional students, so the dashboard looks realistic. Include a visible upward trend after a "fall workshop" week, and plausible criterion weak spots (Results & Quantification lowest).

### Calibration samples
Six samples with counselor scores.

---

## 11. Site-wide design direction ("Inside Track" everywhere)

- **Landing:**
  - Hero on a dotted-grid ground with the headline "Your Resume, On the Inside Track" (Barlow Black; "INSIDE TRACK" in Barlow Condensed Black caps) and a one-sentence deck in brand voice.
  - Below it, a start node with a track line that splits into two large station cards: **Review My Resume** (royal-blue frame) and **Build My Resume** (yellow frame). Each has a two-line description and a verb-first button.
  - On load, the line draws to both cards once. This counts as a small use of the Inside Track motion exception; under reduced motion, show the line already drawn.
  - A slim band beneath shows three proof points in stat style, as placeholders clearly marked for CDD to confirm. A navy band then carries a counselor CTA.
- **Progress indicators:** every multi-step flow uses a horizontal track with station nodes (filled navy when done, yellow ring when current, outline when upcoming). Never generic numbered dots.
- **Cards:**
  - square corners;
  - the poster's thick-border styles for primary choice cards;
  - the dashed bracket-corner box (the brand's SectionLabel motif) for secondary panels and empty states;
  - otherwise the brand-book card rules.
- **Backgrounds:**
  - Dotted grid behind heroes and empty states only. Content areas stay white or `surface-sunken`. No more than two background colors per page beyond white.
  - No gradients except navy photo scrims; there are no photos in this app, so none are expected.
  - No glassmorphism, no purple, no rounded "AI app" look.
- **Empty states:** a small line-art station box with a dashed track leading off-frame and a helpful verb-first button.
- **Loading states:** a short track segment drawing in a loop, never a generic spinner. Buttons still use the brand spinner.
- **Microcopy:** brand voice; specific, warm and plain. Examples: "Nice—that's a real leadership example. Want help phrasing it?", "We couldn't read that file. Try a PDF or Word document, or paste your text."
- **Accessibility:** WCAG 2.1 AA. Every interactive element is keyboard-reachable with the two-tone focus ring. Chat regions use `aria-live="polite"` for new messages. Charts have data-table alternatives. Contrast follows the brand book's pairings.

---

## 12. Milestones (in order; commit after each)

1. **Scaffold & foundations.**
   - Set up Next.js, TypeScript, Tailwind, Prisma/SQLite, lint, Vitest and Playwright.
   - Copy the brand assets into `public/brand/`, wire up `tokens.css` and `brand-base.css`, self-host the fonts, and map tokens into the Tailwind theme.
   - Build the global chrome (header, utility bar, poster-style footer band).
   - Create a `/styleguide` dev page showing tokens, type and core components; screenshot it and check it against the brand book.
2. **Data & seeds.** Create the Prisma schema and migrations, and the seed script covering everything in §10. Wire up `npm run db:reset`.
3. **LLM layer.** Build the adapter, the mock provider with fixtures, the Anthropic and OpenAI providers, redaction, Zod schemas and LlmCall logging. Unit-test redaction, schema validation and retry.
4. **Parsing & deterministic checks.** Build PDF/DOCX/TXT extraction, line numbering, all §6.2 checks and the keyword matcher. Unit-test thoroughly.
5. **Review path.** Build input, type selection, processing, the results page with all panels, line-by-line accept/edit/dismiss, the chat drawer, re-review, and open-in-builder.
6. **Resume model, templates & export.** Build the four templates, live preview, the DOCX generators, print-to-PDF and `/build/finish`.
7. **Form pathway.**
8. **Coach pathway.**
9. **Inside Track pathway.** This is the showpiece; budget the most polish time here.
10. **Landing, sign-in, `/my`.**
11. **Admin:** dashboard, users, rubric (with calibration), keywords (with suggestion queue), postings, settings.
12. **Polish passes.** Do at least two full passes:
    - screenshot every route at 1440, 768 and 390px;
    - critique the screenshots against the brand book and the poster;
    - fix spacing, hierarchy, alignment, copy and motion timing;
    - verify keyboard paths and reduced motion;
    - remove console errors.
13. **Docs.** Write a `README.md` covering:
    - setup on Windows;
    - environment variables;
    - switching providers;
    - running in mock mode;
    - resetting the demo;
    - the architecture overview;
    - what a production version would need (SSO, hosting, data agreements, retention policy, accessibility audit, CDD-authored rubric).

---

## 13. Environment

`.env.example`:
```
LLM_PROVIDER=mock            # mock | anthropic | openai
LLM_MODEL=                   # e.g. claude-sonnet-5-5 (Anthropic default if blank); required for openai
LLM_MODEL_FAST=              # e.g. claude-haiku-5-5
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
ADMIN_PASSWORD=change-me
DATABASE_URL="file:./dev.db"
COUNSELOR_BOOKING_URL=https://example.com/book   # placeholder
```

Scripts:
- `dev`, `build`, `start`
- `typecheck`, `lint`
- `test` (Vitest), `test:e2e` (Playwright, mock mode)
- `db:reset` (migrate + seed)
- `screenshots` (Playwright capture of every route at three widths into `screenshots/`)

---

## 14. Definition of Done

Every item must be true before you stop.

**Functionality (verified in mock mode; also verified with a real provider if a key is present in `.env.local`):**
- [ ] Landing → Review: upload PDF, upload DOCX and paste text all work.
- [ ] All three review types produce results.
- [ ] Line-by-line accept, edit and dismiss work and are logged.
- [ ] The review chat streams replies.
- [ ] Re-review shows the score change.
- [ ] Landing → Build with upload pre-fills from a parsed resume, and starting fresh works too.
- [ ] Coach pathway completes a full resume end to end.
- [ ] Inside Track pathway: all 12 stations work, including Help Me Phrase This, the skills tray, overview mode, non-linear jumps and Finish.
- [ ] Form pathway completes a resume.
- [ ] Switching between pathways mid-build keeps all data.
- [ ] All four templates render correctly from the same data.
- [ ] DOCX downloads open cleanly in Word.
- [ ] Print-to-PDF produces a clean letter-size document.
- [ ] Send to Review works from Finish.
- [ ] Admin login works.
- [ ] The dashboard shows all charts with seeded data, and every CSV export works.
- [ ] Users table and detail view work.
- [ ] Rubric: draft → edit → calibrate → publish works, and new reviews use the new version.
- [ ] Keywords: CRUD works, CSV import/export works, and the suggestion queue approves into lists.
- [ ] Settings shows token and cost tracking. Reset Demo Data works.

**Quality:**
- [ ] `typecheck`, `lint`, `test` and `test:e2e` all pass. The end-to-end tests cover every flow above.
- [ ] No console errors or warnings on any route.
- [ ] Lighthouse accessibility ≥ 95 on landing, review results, Inside Track and admin dashboard.
- [ ] Full keyboard operation of the Inside Track map. Reduced-motion mode verified.
- [ ] Inside Track animations are smooth (no dropped-frame jank in a performance trace). The intro, marker travel, camera moves and station expansion all work.
- [ ] Final screenshots of every route at three widths are in `screenshots/final/`. You have looked at each one and fixed anything off-brand or unpolished.
- [ ] No emoji, no banned vocabulary, Title Case headings, verb-first buttons.
- [ ] The README is complete. `PROGRESS.md` shows every milestone done, and lists known limitations honestly.

When everything above passes, stop. Write a short final summary in `PROGRESS.md` and in your last message: what was built, how to run it, how to switch to a real API key, and known limitations.
