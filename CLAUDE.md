# Widener Resume Builder and Reviewer: standing rules

This file is read at the start of every session. The full specification is in `BUILD_PLAN.md`. Read it completely before writing code, and re-read the relevant section before starting each milestone.

## Mandate
Build a fully functional, fully polished proof-of-concept demo of the app described in `BUILD_PLAN.md`.

**Do not stop until every item in BUILD_PLAN.md §14 (Definition of Done) passes.**
- Do not pause to ask for confirmation between milestones.
- Do not end a turn with a list of "next steps" or "remaining work". If work remains, keep working.
- The only acceptable reason to stop early is a blocker that only Tom can resolve, such as a missing API key. Even then, first finish everything that works in mock mode, then state exactly what is needed.

## Working method
- Keep `PROGRESS.md` current: the milestone you're on, what's done, what's next, and known issues. Update it after every milestone and before any long operation. If your context is reset, read `PROGRESS.md` first and resume from there.
- `git commit` after each milestone with a clear message.
- After building any screen, run the app, take Playwright screenshots at 1440, 768 and 390px wide, and look at them. Compare them against `brand/BRAND_BOOK.md` and `inside-track-map-1200x750.png`. Fix what looks wrong before moving on.
- Run `npm run typecheck`, `npm run lint` and `npm test` before each commit. Never commit with failures.
- The dev machine runs Windows. Keep npm scripts cross-platform (use `cross-env`, no bash-only syntax).

## Non-negotiables
- Brand: follow `brand/BRAND_BOOK.md` and `brand/tokens.css`. The Inside Track map has a deliberate motion exception (BUILD_PLAN.md §7.4); everything else follows the brand's restrained motion rules.
- No emoji anywhere in the UI.
- Never invent experience for a student. AI output may rephrase or structure what the student said, and may insert `[number]`-style placeholders where a metric is missing.
- No real student data. Seeds are fictional and labelled as such.
- API keys live only in `.env.local`, which is git-ignored.
- The full app must work with `LLM_PROVIDER=mock` and no API key.
