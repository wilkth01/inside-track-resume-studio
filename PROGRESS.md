# PROGRESS

Read this first after a context reset.

## Current milestone
M9 Inside Track pathway

## Done
- **M1 Scaffold & foundations:** Next.js 16.5 (App Router, Turbopack), TypeScript strict, Tailwind 4 mapped onto brand tokens (`app/globals.css` `@theme inline`), Prisma 7 + SQLite via better-sqlite3 adapter, ESLint, Vitest, Playwright. Brand assets in `brand/` (source) and `public/brand/` (served). Global chrome (utility bar, header with official logo, poster footer band). `/styleguide`.
- **M2 Data & seeds:** full schema (`prisma/schema.prisma`), `prisma/seed.ts` builds rubrics v0/v1 (resume) and v1 (CV), keyword lists, postings, calibration samples, 8 named fictional students plus 60 background students over 8 weeks. Every seeded review is produced by the real mock pipeline, so review pages and dashboards agree.
- **M3 LLM layer:** `lib/llm/` adapter with mock, Anthropic and OpenAI backends, Zod validation with one retry, PII redaction for real providers, `LlmCall` logging with cost estimates.
- **M4 Parsing & checks:** PDF (unpdf, lines rebuilt from text positions), DOCX (mammoth, list items become bullets), TXT extraction with a 5 MB cap and friendly errors; line numbering; all BUILD_PLAN §6.2 checks; keyword matcher with stemming and synonyms.
- **M5 Review path:** `/review` (upload, paste, or saved resume, numbered preview, three review-type cards, Resume/CV toggle, field or posting picker, processing track) and `/review/[id]` (score band with change since last review, rubric panel with evidence lines, keyword panel with coverage, line-by-line pane with gutter markers, diff, Accept/Edit/Dismiss/Undo logged as `SuggestionAction` + `UsageEvent`, j/k navigation, streaming chat drawer, re-review, Open in Builder, Download Revised DOCX). E2E: `tests/e2e/review.spec.ts`.
- **M6 Templates & export:** four templates in `components/templates/ResumeDocument.tsx` (Basic, Professional with Relevant/Additional split, Creative with 4 non-Widener accents and the two-column warning, Academic CV with running name + page number from page 2 via `@page` margin boxes). `ResumePreview` renders true letter size scaled to fit with page-break guides. DOCX via `lib/export/resumeDocx.ts` (Letter, Title + Heading 1 built-in styles, native bullet numbering, right tab for dates, CV header from page 2). Print uses `@page` letter; Creative prints full-bleed on a named page. `/build` entry (upload/paste pre-fill or start fresh, then pathway cards) and `/build/finish` (template thumbnails, accent picker, section reorder, Word/PDF download, Send to Review, Save). Drafts autosave through `useDraft` + `PATCH /api/resume/[id]`. E2E: `tests/e2e/build-finish.spec.ts`.
- **M7 Form pathway:** `/build/form` inside the shared `BuildShell` (pathway switcher, save status, live preview panel on desktop and a toggle on mobile, Finish). Contact, target/summary, education, experience with kind selector and relevant flag, bullets with Check This Bullet (`/api/assist/bullet`: action verb, number, length, first person, weak phrases) and an optional rewrite that only rephrases, skills, optional CV sections. Drag reorder with @dnd-kit (pointer and keyboard). Validation shows a danger border plus a message. E2E: `tests/e2e/form.spec.ts`.
- **M8 Coach pathway:** `/build/coach` with the 12-station mini rail, coach bubbles (navy rule) and student bubbles (light blue, square), quick replies, proposed-bullet approval cards (Add to Resume / Edit / Not Quite; only approved bullets enter the resume), skills tray with per-competency counts and a one-shot pulse, summary built only from stated short-term plans, hand-off to Finish. `CoachSession` stores messages and step, so the chat resumes on return. APIs: `/api/coach`, `/api/coach/proposal`. E2E: `tests/e2e/coach.spec.ts`.

## Next
M9 Inside Track map pathway (`/build/inside-track`), the showpiece. `/api/assist/polish` (Help Me Phrase This) is already in place for M9.

## Decisions
- `cacheComponents` is off. Pages read per-user SQLite data; dynamic-by-default is simpler for a local demo.
- Brand CSS is imported into the `base` cascade layer so Tailwind utilities still win.
- Students who haven't signed in get a guest user on their first review (`lib/user.ts`), so the review path works without sign-in.
- The review working copy is the full text with lines replaced in place; line ids (L1..Ln) stay stable because edits never add or remove lines.
- E2E runs a second dev server on port 3100 with its own build folder (`.next-e2e`) and database (`e2e.db`), recreated by `tests/e2e/global-setup.ts` using `prisma migrate deploy` + seed.

## Known issues / limitations
- Development happens on Linux. npm scripts use `cross-env` and avoid shell-specific syntax, but nothing has been run on Windows.
- `prisma migrate reset` refuses to run when it detects an AI agent unless given explicit consent; `npm run db:reset` works normally when Tom runs it himself.
- The Creative template's Word download is single column on purpose (ATS-safe); only the screen/PDF version has the sidebar.
- DOCX files were checked by converting with LibreOffice and inspecting styles with python-docx. They have not been opened in Microsoft Word.
- The on-screen page-break guides are approximate; the print dialog decides real page breaks.
- Scanned (image-only) PDFs aren't OCR'd; the student is asked to paste text instead.
