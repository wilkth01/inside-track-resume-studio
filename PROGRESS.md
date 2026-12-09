# PROGRESS

Read this first after a context reset.

## Current milestone
M2 Data & seeds

## Done
- M1 Scaffold & foundations: Next.js 16.5 (App Router, Turbopack), TypeScript strict, Tailwind 4 mapped onto brand tokens (`app/globals.css` `@theme inline`), Prisma 7 + SQLite via better-sqlite3 adapter, ESLint, Vitest, Playwright config. Brand assets in `brand/` (source) and `public/brand/` (served). `styles/tokens.css` is a copy of `brand/tokens.css` with font URLs pointed at `/brand/fonts/` and the unsupplied Baskervville faces removed. Global chrome (utility bar, header with official logo, poster footer band). `/styleguide` page.

## Next
M2 seeds, then M3 LLM layer.

## Decisions
- `cacheComponents` is off (Next 16 default is on). Pages read per-user SQLite data; the dynamic-by-default model is simpler for a local demo.
- Brand CSS is imported into the `base` cascade layer so Tailwind utilities still win over element defaults.

## Known issues / limitations
- Development happens on Linux. npm scripts use `cross-env` and avoid shell-specific syntax, but nothing has been run on Windows.
