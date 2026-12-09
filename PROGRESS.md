# PROGRESS

Read this first after a context reset.

## Current milestone
M6 Resume model, templates & export

## Done
- **M1 Scaffold & foundations:** Next.js 16.5 (App Router, Turbopack), TypeScript strict, Tailwind 4 mapped onto brand tokens (`app/globals.css` `@theme inline`), Prisma 7 + SQLite via better-sqlite3 adapter, ESLint, Vitest, Playwright. Brand assets in `brand/` (source) and `public/brand/` (served). Global chrome (utility bar, header with official logo, poster footer band). `/styleguide`.
- **M2 Data & seeds:** full schema (`prisma/schema.prisma`), `prisma/seed.ts` builds rubrics v0/v1 (resume) and v1 (CV), keyword lists, postings, calibration samples, 8 named fictional students plus 60 background students over 8 weeks. Every seeded review is produced by the real mock pipeline, so review pages and dashboards agree.
- **M3 LLM layer:** `lib/llm/` adapter with mock, Anthropic and OpenAI backends, Zod validation with one retry, PII redaction for real providers, `LlmCall` logging with cost estimates.
- **M4 Parsing & checks:** PDF (unpdf, lines rebuilt from text positions), DOCX (mammoth, list items become bullets), TXT extraction with a 5 MB cap and friendly errors; line numbering; all BUILD_PLAN §6.2 checks; keyword matcher with stemming and synonyms.
- **M5 Review path:** `/review` (upload, paste, or saved resume, numbered preview, three review-type cards, Resume/CV toggle, field or posting picker, processing track) and `/review/[id]` (score band with change since last review, rubric panel with evidence lines, keyword panel with coverage, line-by-line pane with gutter markers, diff, Accept/Edit/Dismiss/Undo logged as `SuggestionAction` + `UsageEvent`, j/k navigation, streaming chat drawer, re-review, Open in Builder, Download Revised DOCX). E2E: `tests/e2e/review.spec.ts`.

## Next
M6 templates and `/build/finish`, then M7 form pathway. `/build?resume=<id>` is where Open in Builder lands; it does not exist until M6/M7.

## Decisions
- `cacheComponents` is off. Pages read per-user SQLite data; dynamic-by-default is simpler for a local demo.
- Brand CSS is imported into the `base` cascade layer so Tailwind utilities still win.
- Students who haven't signed in get a guest user on their first review (`lib/user.ts`), so the review path works without sign-in.
- The review working copy is the full text with lines replaced in place; line ids (L1..Ln) stay stable because edits never add or remove lines.
- E2E runs a second dev server on port 3100 with its own build folder (`.next-e2e`) and database (`e2e.db`), recreated by `tests/e2e/global-setup.ts` using `prisma migrate deploy` + seed.

## Known issues / limitations
- Development happens on Linux. npm scripts use `cross-env` and avoid shell-specific syntax, but nothing has been run on Windows.
- `prisma migrate reset` refuses to run when it detects an AI agent unless given explicit consent; `npm run db:reset` works normally when Tom runs it himself.
- Scanned (image-only) PDFs aren't OCR'd; the student is asked to paste text instead.
