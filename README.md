# Inside Track Resume Studio

A proof of concept for Widener University Career Design & Development (CDD). Students can **review** a resume they already have (score, rubric breakdown, line-by-line suggestions, keyword coverage, a chat about the review) or **build** one through three pathways: Coach Me (a guided conversation), Inside Track (the CDD poster as an interactive map) and Fill It In (a form). Every pathway edits the same resume, which exports to four templates as Word or PDF. Staff get a dashboard, a rubric editor with calibration, keyword lists, sample postings and usage settings.

**It runs entirely offline in mock mode.** No API key is needed. All student records are fictional demo data.

Status, decisions and known limitations: [`PROGRESS.md`](PROGRESS.md). Final screenshots of every route at three widths: [`screenshots/final/`](screenshots/final/).

---

## Setup on Windows

You need **Node.js 22.12 or newer** (tested on 22.23 and 26.14) and **Git**. No C++ build tools, Python or Visual Studio are needed: every native package ships a prebuilt Windows binary. Use PowerShell or Windows Terminal; no WSL or bash is needed.

```powershell
git clone https://github.com/wilkth01/inside-track-resume-studio.git
cd inside-track-resume-studio
npm install
Copy-Item .env.example .env.local
notepad .env.local          # set ADMIN_PASSWORD and SESSION_SECRET (see below)
npx prisma migrate deploy   # creates dev.db
npm run db:seed             # loads the fictional demo
npm run dev
```

Open <http://localhost:3000>.

- **Students:** use the app without signing in, or go to **Sign In** and pick one of the eight demo students (each has a resume and past reviews).
- **Staff:** **Staff Sign In** in the footer, or <http://localhost:3000/admin>, with the `ADMIN_PASSWORD` from `.env.local`.

`npm install` prints one expected warning (ESLint 9 is marked deprecated; Next's lint plugins don't support ESLint 10 yet). If a previous install failed, delete `node_modules` first (`Remove-Item -Recurse -Force node_modules`); if Windows says a file is in use, close VS Code and any terminal running the app, then try again. Behind a campus proxy, set `HTTPS_PROXY` before installing.

## Environment Variables

All settings live in `.env.local`, which is git-ignored. **API keys go only in `.env.local`.**

| Variable | Default | What it does |
|---|---|---|
| `LLM_PROVIDER` | `mock` | `mock`, `anthropic` or `openai`. |
| `LLM_MODEL` | `claude-sonnet-5-5` for Anthropic | Main model (scoring, feedback, coaching, chat). Required for `openai`. |
| `LLM_MODEL_FAST` | `claude-haiku-5-5` for Anthropic | Cheaper model for parsing resumes and postings. |
| `ANTHROPIC_API_KEY` | empty | Needed only when `LLM_PROVIDER=anthropic`. |
| `OPENAI_API_KEY` | empty | Needed only when `LLM_PROVIDER=openai` (any OpenAI-compatible endpoint). |
| `ADMIN_PASSWORD` | `change-me` | Shared staff password. Staff sign-in is refused if it is not set. |
| `SESSION_SECRET` | built-in demo value | Signs session cookies. Set any long random string. |
| `DATABASE_URL` | `file:./dev.db` | SQLite file. |
| `DOCX_TO_PDF` | `auto` | How uploaded Word files become PDFs for the review page: `auto` (Word, then LibreOffice), `word`, `libreoffice` or `off`. |
| `SOFFICE_PATH` | empty | Full path to LibreOffice's `soffice` if it is not in the standard install folder or on `PATH`. |
| `COUNSELOR_BOOKING_URL` | `https://example.com/book` | Placeholder target for every "Book a Counselor" link. CDD should supply the real one. |

## Showing Uploaded Resumes as They Look

The review page shows an uploaded PDF or Word file as it looks, with each marked line highlighted on the page. A **Text View** shows the text the app read, with any edits the student accepted; the original file never changes. Phones start in the Text View, because a whole page is too small to read there.

Word files are converted to PDF on the server when they are uploaded:

1. **Microsoft Word** (Windows only), driven through PowerShell. Nothing extra to install if Word is on the machine. It gives the closest match to what the student sees in Word. Word runs hidden and closes after each file.
2. **LibreOffice**, if Word isn't available. Install it from libreoffice.org; the app finds it in `C:\Program Files\LibreOffice`, or set `SOFFICE_PATH`. Fonts the student used but the machine lacks are substituted, so line breaks can shift.
3. If neither is available, the review shows the text view with a note saying why.

Highlights are placed by matching the review's lines to text on the page. Most land exactly; two-column layouts, text boxes and tables sometimes don't, and those lines are listed under the page so they can still be opened. A scanned PDF can't be reviewed at all (there is no text to read). Pasted text and resumes made in the builder have no original file, so they show the text view. A re-review is of the edited text, so it shows the text view too.

Uploaded files are student data stored in the database. **Delete Student Data Older Than N Days** removes them along with old reviews.

## Mock Mode

`LLM_PROVIDER=mock` (the default) replaces every model call with deterministic local logic: resume parsing, rubric scoring, line feedback, coach turns, phrasing help, posting analysis, keyword suggestions and streamed chat replies. Every screen works, nothing leaves the machine, and nothing costs money. Mock output is plausible but simple; it is for demonstrating the flow, not for judging feedback quality.

## Switching to a Real Provider

1. In `.env.local`, set `LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=...` (or `LLM_PROVIDER=openai`, `OPENAI_API_KEY` and `LLM_MODEL`).
2. Restart `npm run dev`. Environment changes are only read at startup.
3. Check **Admin > Settings**: it shows the provider, the models, and whether the key is present (never the key itself), plus token use and estimated cost per task and model.

With a real provider, the student's name, email, phone and links are replaced with placeholders before text is sent and restored in the reply. Every call is logged to the `LlmCall` table. Estimated prices are in `lib/llm/pricing.ts`; update them when prices change. Responses are validated against a schema and retried once.

Reset Demo Data always seeds with the mock, even when a real provider is configured, so a reset never spends tokens.

## Hosted Staff Beta

`DEPLOY.md` has step-by-step setup for a password-protected copy on Render (Starter plus a 1 GB disk, about $7.10 a month; Railway also works) using OpenAI `gpt-6-luna`. The pieces it relies on, all off by default:
- `SITE_PASSWORD`: `proxy.ts` sends every request to `/gate` until the shared password is entered. `/api/health` stays open for the host's health check.
- `STAFF_BETA=1`: shows the "Test Data Only" notice with sample resume links on the Review and Build screens.
- `Dockerfile` + `render.yaml` (and `railway.json`): Node 24 with LibreOffice and Calibri/Cambria-compatible fonts. `scripts/start-prod.mjs` applies migrations, seeds fictional data only when the database is empty, then starts Next.js.
- `OPENAI_REASONING_EFFORT` (default `none`): reasoning effort for OpenAI models. Temperature is never sent to OpenAI, because current models reject it.

## Resetting the Demo

- **In the app:** Admin > Settings > Reset Demo Data (type RESET to confirm). This deletes everything, including rubric and keyword edits, and reloads the fictional demo.
- **From the terminal:** `npm run db:seed` does the same. `npm run db:reset` also drops and re-creates the database.
- Admin > Settings also has **Delete Student Data Older Than N Days**, a demonstration of a retention control. It previews counts before deleting.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000. |
| `npm run build` then `npm start` | Production build and server. |
| `npm run typecheck` / `npm run lint` / `npm test` | TypeScript, ESLint, Vitest unit tests. |
| `npm run test:e2e` | Playwright end-to-end tests. Starts its own server on port 3100 with a separate `e2e.db` and `.next-e2e` folder, so it doesn't touch your demo data. Set `PW_CHANNEL=chrome` (or `msedge`) to use an installed browser instead of downloading Playwright's. |
| `npm run screenshots` | With `npm run dev` running: screenshots every route at 1440, 768 and 390 px into `screenshots/final/`, and reports console errors and axe-core accessibility violations. |

## Architecture

- **Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4.** Brand tokens and base styles come from the CDD brand folder (`styles/`), mapped into Tailwind in `app/globals.css`. The Widener wordmark is the official logo file, never re-set in type.
- **Data:** Prisma 7 with SQLite through the libSQL driver adapter (`lib/db.ts`, `prisma/schema.prisma`). libSQL was chosen over better-sqlite3 because it ships prebuilt binaries for every Node version, so Windows installs need no compiler. Demo data is built by `lib/seed/seedAll.ts` from `lib/seed-data/`; seeded reviews run through the real review pipeline, so the dashboards and the review pages agree.
- **AI layer (`lib/llm/`):** one interface with mock, Anthropic and OpenAI-compatible backends; prompts in `lib/llm/prompts/`, one per task; Zod schemas; redaction; logging; pricing. Callers use `lib/llm/tasks.ts` and never talk to a provider directly.
- **Review path:** `lib/parse/` (PDF, DOCX, text to numbered lines), `lib/checks/` (deterministic checks and keyword matching), `lib/review/pipeline.ts` (checks + rubric scoring + line feedback + keyword report). UI in `components/review/`.
- **Build paths:** one `ResumeData` shape (`lib/resume/`) shared by Coach (`components/build/CoachView.tsx`, `lib/coach/`), Inside Track (`components/insideTrack/`, map geometry in `lib/insideTrack/map.ts`) and the form (`components/build/FormBuilder.tsx`). Drafts autosave through `PATCH /api/resume/[id]`.
- **Templates and export:** `components/templates/ResumeDocument.tsx` renders Basic, Professional, Creative and Academic CV; `lib/export/resumeDocx.ts` writes Word files with real Word styles and bullet numbering; PDF is the browser's print to letter size.
- **Accounts:** guests get an anonymous user on first use; demo sign-in has no passwords and moves guest work to the account. Staff use a shared password and a signed cookie (`lib/session.ts`). Staff can open student reviews read-only.
- **Admin (`app/admin/`, `lib/admin/`):** dashboard aggregates from `UsageEvent` and reviews (every chart has a table view and CSV); rubric versions with draft, calibration and publish; keyword lists and the suggestion queue; postings; settings.

## What a Production Version Would Need

- **Single sign-on** through Widener's identity provider, with per-person staff roles and an audit log of rubric and keyword changes. The shared staff password and password-free student sign-in are demo shortcuts.
- **Hosting** on a university-approved platform with a managed database (PostgreSQL rather than a local SQLite file), backups, HTTPS and monitoring.
- **Data agreements:** a signed agreement with the AI provider (no training on student data, retention limits), FERPA review, and a privacy notice students see before they upload.
- **A real retention policy** set with the registrar and counsel, replacing the demonstration control.
- **An accessibility audit** by a person with assistive technology (screen readers, voice control, magnification). Automated checks pass here, but they catch only part of the problems.
- **A CDD-authored rubric and keyword lists.** The rubric, descriptors, calibration samples and lists in this demo are placeholders written to show how the tools work; CDD counselors should replace them and calibrate against their own scored resumes.
- Real figures for the landing page (currently `[#]` placeholders), the real counselor booking link, and a load and cost estimate for a semester of use.
