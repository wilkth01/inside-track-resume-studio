# brand/

Local copy of Tom Wilk's "Widener University Design System" (a claude.ai design-system artifact), exported 2026-12-09 for use by Claude Code, which cannot open claude.ai artifacts.

| File | Source in the design system |
|---|---|
| `BRAND_BOOK.md` | `project/README.md`, the brand book. This copy is the reference for this project. |
| `tokens.css` / `tokens.json` | `project/tokens.css` / `project/tokens.json` |
| `brand-base.css` | `project/components/bundle.css`: motion, focus ring, composed type roles, element defaults |
| `fonts/` | Barlow and Arvo TTFs (OFL; see `licenses/`) |
| `logos/` | Widener University long and stacked lockups. Other lockups (Pride, college, law school) stay in the design system. |

`tokens.css` loads fonts from `fonts/` relative to itself, so keep the two together. Paths and component names mentioned inside `BRAND_BOOK.md` refer to the original design system, not to this folder.
