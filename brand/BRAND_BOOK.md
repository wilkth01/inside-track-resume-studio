# Widener University Design System

A brand-grounded design system for **Widener University** — a private, doctoral-intensive university founded in **1821**, headquartered at One University Place, Chester, PA, with additional campuses in Harrisburg, PA and Wilmington, DE.

---

## 1. Context

### The institution
Widener is a mid-sized private university (~65,000 living alumni) organized into eight colleges and schools:

| College / School |
|---|
| College of Arts & Sciences |
| College of Health & Human Services |
| School of Business Administration |
| School of Engineering |
| Dwyer School of Nursing |
| Center for Continuing Studies |
| Commonwealth Law School (Harrisburg) |
| Delaware Law School (Wilmington) |

Its athletics identity is the **Widener Pride** (lion/lioness), and the university's current campaign line is **"Unleash Your Roar."**

### Products / surfaces represented
The Widener digital estate is a federation of subdomains. This design system covers the two surfaces that carry the brand most heavily, and documents the rest so consumers know what exists.

| Surface | URL | In this system |
|---|---|---|
| **Marketing website** (Drupal 10) | widener.edu | ✅ UI kit — `ui_kits/marketing_site/` |
| **myWidener student/staff portal** | my.widener.edu | ❌ login-walled — not recreated (see Caveats) |
| mySuccess (Salesforce) | mysuccess.widener.edu | ❌ third-party UI, not branded by Widener |
| Canvas LMS | canvas.widener.edu | ❌ third-party |
| Widener Pride Athletics | widenerpride.com | ⚠️ separate Pride sub-brand; logos included, no kit |
| Giving | give.widener.edu | ❌ |
| Campus map | map.widener.edu | ❌ |

### Sources used to build this system
Store these for anyone who needs to re-derive or extend the system.

**Uploaded by the user (in `uploads/`):**
- `uploads/widener-brand-assets/` — the official logo pack: Widener University long + stacked lockups (royal blue, black, white, white-with-blue-shield) and Widener Pride long / stacked / wordmark lockups (2935C blue, black, white), each as JPG, PNG and PDF.
- `uploads/Arvo,Barlow,Baskervville/` — the three substitute typefaces as OFL TTF families (Arvo 4 styles, Barlow 18 styles, Baskervville 2 variable fonts).
- `uploads/OneDrive_1_9-1-2026/` — the **College of Arts & Sciences** academic lockup in navy, royal blue, white, and white-with-royal-shield (JPG/PNG/PDF).
- **Six pages of the official graphic standards manual**, supplied as images and archived at `assets/brand-guide/`: p5 logo usage, p6 the shield, p7 the wordmark, p8 premium typography, p9 free font substitutes, p10 academic logos. **These pages are ground truth for §4.2, §5 and §6.**
- **The 2026 Brand Style Guide** (Rev. 09-15-25, 24 pages), supplied in full. Key pages are archived at `assets/brand-guide/2026-p*.png`. Where it differs from the six earlier pages, the 2026 guide wins.
- Commonwealth Law School, Delaware Law School and Widener Pride black lockups from the user's local logo folder (`Logos and Wordmarks/`), copied into `assets/logos/` under consistent names.

**Public web sources read during authoring:**
- Brand identity page — https://www.widener.edu/widener-brand-identity-logos-imagery (official color values, complete logo inventory, photography libraries)
- Homepage — https://www.widener.edu/ (IA, section structure, live marketing copy, Points of Pride statistics, Pride Perspectives quotes)
- Full graphic standards manual — https://issuu.com/widener/docs/widener_university_graphic_standards_manual *(six pages supplied directly by the user; the remainder is still unread — see Caveats)*
- Athletics logo guide — https://cpb-us-w2.wpmucdn.com/sites.widener.edu/dist/3/30/files/2019/01/Widener-University-Logo-Guide-Nov-2016-1gi9red.pdf
- Photography libraries (PhotoShelter, not downloadable): [Chester](https://widener.photoshelter.com/galleries/C00008SLc0OwOKTg/Chester-Campus) · [Harrisburg](https://widener.photoshelter.com/galleries/C0000dLMzqUknEg8/Harrisburg-Campus) · [Delaware](https://widener.photoshelter.com/galleries/C0000U2aGflTzN3w/Delaware-Campus)

**No codebase, Figma file, or slide template was provided.** There is therefore no source-defined component inventory; the component set here is authored from the patterns observed on widener.edu (see §7).

---

## 2. Index / manifest

| Path | What it is |
|---|---|
| `styles.css` | **Entry point.** `@import "tokens.css"` then `components/bundle.css` — link this one file. |
| `tokens.json` | The tokens: colors, type, spacing, radius, shadow, borders, z-index, size, weight, leading, tracking |
| `tokens.css` | Generated from `tokens.json`: custom properties, type classes, `@font-face` for Baskervville, Arvo, Barlow |
| `components/bundle.css` | What `tokens.json` cannot hold: motion durations and easings, photo scrims, composed `--type-*` roles, responsive aliases (`--page-gutter`, `--page-section-pad-y`), thin element defaults, the two-tone focus ring, and the responsive layout of SiteHeader, SiteFooter, QuoteBlock, NewsCard and UtilityBar |
| `assets/logos/` | 27 official lockups (PNG) — university, Pride, College of Arts & Sciences, Commonwealth and Delaware law schools. Its `README.md` lists them |
| `assets/brand-guide/` | The graphic-standards pages this system is reconciled against: the 2026 guide (`2026-p*`) and the six earlier pages |
| `fonts/` | The TTF files named in `tokens.json` (Baskervville, Arvo, Barlow) |
| `assets/fonts/` | The three OFL licences |
| `guidelines/` | Brand, motion, state and usage specimen cards. The colour, spacing, width, radius, elevation and type-scale specimens moved to `archived/guidelines/`; `tokens.json` now shows those values |
| `components/src/core/` | Button, LinkButton, Logo, AcademicLogo, Eyebrow, SectionLabel, Tag, SectionHeading |
| `components/src/core/_shared.js` | Shared helpers: hover-or-focus state, reduced-motion check, screen-reader-only style, the "artwork not supplied" note |
| `components/src/forms/` | Input, Select, Checkbox, Radio, RadioGroup, SearchField, FormField |
| `components/src/navigation/` | UtilityBar, SiteHeader, Tabs (+ TabPanel), Breadcrumb, Pagination, SiteFooter |
| `components/src/content/` | Card, StatCard, ProgramCard, NewsCard, EventCard, QuoteBlock, Accordion, Hero, CTABand |
| `components/<Comp>/` | Per component: `preview.html`, `README.md` (usage), `<Comp>.d.ts` |
| `components/bundle.js` | The compiled components: `window.WidenerUniversityDesignSystem_e7ea49` |
| `components/index.d.ts` | Props for every component |
| `archived/` | Stylesheets, group cards and specimen pages moved aside by the migration; safe to delete once the result looks right |
| `ui_kits/marketing_site/` | widener.edu recreation — 5 screens, click-through |
| `templates/widener-page/` | **Widener Page** template — full page shell consuming projects can start from |
| `assets/notes/` | Notes left by the migration from the standalone app (`COMPONENTS.md`, `MIGRATION-REPORT.md`, `SKILL.from-standalone.md`). Historical: their paths predate the current layout |

---

## 3. Content fundamentals

### The voice in one line
**Warm institutional.** Widener writes like a proud, plain-spoken advisor — never like a brochure trying to sound Ivy. Confidence comes from concrete numbers and real student names, not adjectives.

### Person and address
- **Second person, always.** The reader is "you"; the university is "we" / "Widener." Headlines are frequently imperatives aimed at the reader: *"Unleash Your Roar," "Unlock Your Full Potential," "Find Your Program," "Choose your pathway."*
- Never third-person about the reader ("students will find…"). Never royal-we grandstanding ("The University is pleased to announce…") outside of formal news releases.
- **Possessive framing is a signature.** *Your* roar, *your* potential, *your* program, *your* place. Paired with the collective: *"Our Identity. Our Pride." "Our Commitment to You." "We're All Widener."*

### Casing
- Headlines and section headings: **Title Case** — "Find Your Program," "What's Happening at Widener," "Why Widener?", "Take The Next Step."
- Buttons and CTAs: **Title Case**, verb-first, 2–3 words — "Apply Now," "Visit Campus," "Request Info," "Explore All Programs," "Read Ivana's Story."
- Eyebrows / kickers above section headings: written in **Title Case** in source and set in **all-caps Barlow Black** with `tracking-label` by the `Eyebrow` component — "Student Perspectives," "Take The Next Step," "Upcoming Admissions Events." (Guide p8: labels and callouts are Geogrotesque XComp; Adelle/Arvo is always upper/lowercase, so an eyebrow is never Arvo.)
- Utility nav and micro-labels: Title Case — "WU Links," "Resources For You."
- **Never all-caps for sentences.** All-caps is reserved for tiny UI labels and the athletics sub-brand.

### Sentence style
- Short declaratives with an em-dash or a comma pivot. *"Choose your pathway—we'll guide you through the admissions process."*
- Em-dashes are set **closed** (no spaces): `pathway—we'll`, `co-op or internship—14% higher`.
- Contractions are standard: *what's, we'll, don't, you're*.
- The Oxford comma is used: *"race, ethnicity, national origin, gender, …"*
- Serial lists in body copy run long and inclusive rather than being trimmed — inclusivity is a stated brand value and the copy performs it.

### Proof and numbers
Widener's most distinctive copy pattern is the **stat + attribution** pair. A large number-led statement, then a linked source in small type. Numbers are never rounded away, and the source is always named.

> **93%** of the undergrad Class of 2025 achieved career goals within 6 months of graduation
> *Source: Research Conducted by Widener University*

> **66%** of students complete a co-op or internship—14% higher than the national average
> *Source: Colleges of Distinction*

> **$70,300** early career salary for undergrads — *Source: Payscale*
> **90+** student clubs & organizations
> **65,000+** alumni around the world
> **8-month** paid co-op experience — still graduate in 4 years

Rules that fall out of this: use the numeral, not the word. Use `+` for "or more" (`90+`, `300+`). Use `$` and thousands separators. Pair a comparison ("14% higher than the national average") whenever one exists. **Always attribute.**

### Student voice
First-person student and alumni quotes ("Pride Perspectives") are quoted verbatim, including ellipses and casual phrasing, and are always attributed with **Name / Class of YYYY / Level | Program**:

> "When I came to Widener Day it just felt like home. I chose criminal justice because I always wanted to help people and give people voices who are silenced."
> — Ivana Brock, Class of 2026, Undergraduate | criminal justice

Note that the program line is set as given — sometimes lowercase, sometimes title case. Don't over-normalize student copy.

### Vocabulary that is *on*-brand
Pride · roar · community · belonging · welcoming · celebrate · hands-on · co-op · pathway · mentorship · Points of Pride · "find your place" · "feel like home" · "We're All Widener"

### Vocabulary to avoid
World-class · cutting-edge · best-in-class · elite · prestigious · leverage · synergy · journey (as a noun for a degree) · "unlock the power of" outside the established "Unlock Your Full Potential" line.

### Emoji
**No.** Emoji do not appear in Widener copy, headings, cards, or navigation. The single exception in the live site is a `♥` glyph preceding the "Give" utility link — a typographic dingbat, not an emoji. Do not introduce emoji into designs made with this system.

### The vibe, stated plainly
Proud but unpretentious. A regional university that knows exactly who it serves — first-gen students, transfers, veterans, adult learners, working professionals — and speaks to each of them by name rather than pretending to a national-elite register. Every page ends by asking the reader to do one concrete thing.

---

## 4. Visual foundations

### 4.1 Color

Four official values, published by the university:

| Token | Hex | Pantone | Role |
|---|---|---|---|
| `--wu-blue` | `#0072BC` | Pantone 300 (older files: 2935 C) | **Primary.** Royal Blue. Primary buttons, links, brand fields, the primary logo. |
| `--wu-yellow` | `#FFE500` | Pantone 803 | **Primary.** Accent only. Rules, underlines, the outer focus ring, one CTA per page. |
| `--wu-dark-blue` | `#00053E` | Pantone 282 | **Secondary.** Navy. Headings, footers, photo scrims, inverse surfaces, the secondary logo. |
| `--wu-light-blue` | `#7BAFDE` | Pantone 284 | **Secondary.** Tints, eyebrows on navy, internal-logo identifiers, decorative fields. |

Guide p11: "two main colors in the palette: royal blue and yellow. A secondary navy blue and light blue may be used to support the two main colors." The guide prints navy as `#00053E` but RGB 9/31/64 (`#091F40`) beside it; those disagree. This system keeps the hex — confirm with University Relations.

**Text on dark grounds.** On navy, secondary text is `text-inverse-muted` (80% white, 12:1) and tertiary `text-inverse-subtle` (66%, 8.4:1). On royal blue use full white (`text-on-blue`): 80% white there is 3.83:1 and fails. Yellow text (`text-accent`) belongs on navy and photo scrims, or at 24px+ on royal blue. On light grounds, secondary copy is `text-secondary` (6.7–7.3:1); `text-muted` is for white only and `text-subtle` carries no text.

Everything else in `tokens.json` is a derived ramp (`--blue-50…900`, `--yellow-100…600`) or a **cool gray** neutral ramp tuned very slightly toward the blue — Widener has no warm grays.

**Proportion rule (roughly 60/25/10/5):** white and near-white surfaces dominate; WU Blue and Dark Blue carry structure; light blue tints break up long pages; **yellow never exceeds ~5% of a composition.** Yellow is a punctuation mark — a 4px rule under a heading, a keyline, a focus ring, a single accent button. Yellow is never a large field, never a background for body text, and never used at low contrast against white (it fails AA — always pair it with `--blue-900`).

Semantic status colors (`--success-500` etc.) are deliberately desaturated so they never compete with WU Blue.

### 4.2 Typography

Widener licenses two premium families and publishes free Google substitutes for each. **This system ships the substitutes**, so nothing here needs a licence.

| Widener's premium font | Free substitute (shipped here) | Job |
|---|---|---|
| **Geogrotesque** + **Geogrotesque XCompressed** | **Barlow** (`--font-headline`, `--font-ui`) | Bold headlines, callouts, labels, lists — and body copy, navigation, buttons, forms. The workhorse. |
| **Adelle** + **Adelle Condensed** | **Arvo** (`--font-accent`) | Quotes, subheads, and body copy when contrast with Geogrotesque is wanted. |
| **Requiem Roman Text** | **Baskervville** (`--font-wordmark`) — this system's pick; the 2026 guide names no free substitute for Requiem | The wordmark **only**, and the wordmark is always artwork, never live type. No component uses this family. |

**Widener is a sans-serif brand.** The serif you see in the logo is Requiem, and it belongs to the logo. Headlines are Barlow Black (900) or ExtraBold (800), often ALL CAPS with `--tracking-label` (0.13em); body is Barlow Regular; quotes are Arvo.

Weights actually used: Barlow 400 body, 500 nav, 600 buttons/labels, 700 card titles, 800 page headings, 900 hero and section labels. Arvo 400 quotes, 700 emphatic subheads — always upper/lowercase (guide p8).

Casing rules that follow from the guide's own layouts: page and section **labels** are ALL CAPS Barlow Black in WU Blue; **headings** are Title Case; **body** is sentence case. Except for lead-ins and callouts, body copy is always upper/lowercase — never set a paragraph in caps.

Scale is a 1.25 major third off a **17px** base (`--text-2xs` 11 → `--text-6xl` 82). Body copy runs 17px / 1.65 with a `--container-narrow` measure of 760px (~72 characters). Headline line-height tightens to 1.02–1.1 because Barlow Black is set large and tight.

> **Correction note:** an earlier draft of this system inverted these roles, treating Baskervville as the display face because it resembles the wordmark. The brand guide (p8–p9) is explicit that it does not. That has been fixed throughout — but see §8.2 if you find a stray serif heading.

### 4.3 Spacing and layout

4px base scale. Section vertical rhythm is `--section-pad-y` 80px (128px for hero-adjacent bands). Content sits in a 1280px `--container-max` with 24px gutters (40px at desktop), on a 12-column grid. A `--container-wide` of 1560px exists for full-bleed media rows.

Layout rules:
- The **utility bar** (40px) sits above the **main header** (88px). The header is sticky; the utility bar scrolls away.
- Hero units are **full-bleed** and break the container.
- Section bands alternate `--surface-page` (white) and `--surface-sunken` / `--surface-card-alt` (near-white / palest blue) to segment a long page. **Maximum two background colors per page** beyond white.
- Cards sit on a grid with `--space-6` (24px) gaps and never have unequal internal padding.

**Responsive.** Breakpoints are `breakpoint-sm` 640px, `breakpoint-md` 768px and `breakpoint-lg` 1024px. Below 768px the page gutter drops from `gutter-lg` to `gutter` and section padding to `space-12` — components read these through `--page-gutter` and `--page-section-pad-y` in `components/bundle.css`, so use those in page layouts too. Below 1024px the SiteHeader nav collapses behind a Menu button. Headline sizes scale with `clamp()` (the hero runs 42px → 82px). The footer and QuoteBlock stack below 768px.

### 4.4 Backgrounds and imagery

- **Photography is the primary background medium** — full-bleed campus, classroom, athletics and portrait photography, plus autoplaying B-roll video on the homepage hero. Widener does not use illustration, and it does not use decorative gradients as a background *style*.
- **Color vibe of imagery:** warm, bright, high-key, natural daylight. Golden-hour campus exteriors, sunlit interiors, saturated blue-and-yellow spirit wear. Faces are always the subject; images are candid rather than posed-corporate. No black-and-white, no heavy grain, no duotone treatment, no cool teal-orange grade.
- **Gradients exist only as protection scrims** over photography — `--scrim-bottom` (dark navy rising from the bottom edge) and `--scrim-left`. They are single-hue navy alpha ramps, never two-color and never purple. Widener uses the scrim approach, *not* the capsule/lozenge approach: text sits directly on the image over a scrim rather than inside a solid box.
- The **1821 shield** appears as a decorative motif on hero units and as a page-number badge in printed collateral. No standalone vector was supplied — see Caveats.
- **Yellow corner brackets** are a real brand motif: four short 3px WU Yellow L-shapes framing an ALL-CAPS WU Blue section label, used top-right on brand collateral pages. Shipped as the `SectionLabel` component.
- **Full-width yellow rules** cap the top and bottom of content columns on collateral pages.
- **Deep navy full-bleed side panels** (roughly one third of a page) carry white and yellow type — the guide's own "Correct Usage" layout.
- No repeating patterns or textures.

### 4.5 Borders, corners, elevation

- **Corners are square.** `--radius-card` is `0px`; `--radius-button` and `--radius-input` are `2px` — just enough to soften a hard edge on screen. Widener is not a rounded brand. Pills (`--radius-pill`) appear only on small filter chips and status tags. Never apply an 8px+ radius to a card.
- **Borders:** 1px `--border-subtle` / `--border-default` hairlines around cards (decorative). Form controls use `--border-input` (4.7:1), because a field's boundary must meet 3:1. The signature border is the **4px yellow rule** (`--border-width-rule`) sitting directly under a section heading or along the left edge of a pull quote — this is the one place a colored keyline is idiomatic.
- **Shadows** are cool-tinted (`rgba(0,5,62,…)`), soft, and directly downward — never a colored glow, never an inner shadow. Default cards use `--shadow-sm`; they rise to `--shadow-md` on hover. `--shadow-lg` / `--shadow-xl` are reserved for dropdown mega-menus and modals.
- The **focus ring** is two-tone: a 3px WU Yellow outline (`--focus-ring`) at 2px offset, with the gap filled by a 2px navy ring (`--focus-ring-inner`). Navy carries it on white (19:1), yellow on navy (15:1), both on royal blue (3.8:1 and 4.0:1). Yellow alone is 1.28:1 on white, which is why the navy ring exists. `--shadow-focus` is the same ring as a box-shadow.

### 4.6 Motion

Restrained and functional. Nothing bounces; nothing springs.

- **Color/state changes:** 150ms, `--ease-standard` `cubic-bezier(.2,0,.2,1)`.
- **Layout/reveal:** 220ms base, 400ms for mega-menu open, 600ms for scroll-in fades.
- **Scroll reveals:** a short fade-up (opacity 0→1 plus `translateY(12px)→0`) on stat cards and section entries. Fades only — no slide-ins from the side, no scale-ups, no staggered letter animations.
- **Hero video** autoplays muted and loops behind the scrim, with a visible **Pause/Play** control — an accessibility commitment, and a real component of the design.
- `prefers-reduced-motion` is honored in `components/bundle.css`.

### 4.7 Interaction states

| State | Treatment |
|---|---|
| **Link hover** | Color deepens `--blue-600` → `--blue-900`; underline thickens 1px → 2px. Never opacity fades. |
| **Primary button hover** | Background darkens `--blue-500` → `--blue-700`. Text stays white. No shadow change. |
| **Accent button hover** | `--yellow-400` → `--yellow-500`. |
| **Secondary/outline hover** | Fills with `--blue-500`, text flips to white. |
| **Press / active** | Background darkens one more step **and** `--press-scale` `scale(.985)`. Fast (80ms). |
| **Card hover** | On hover **and keyboard focus**: `--hover-lift` `translateY(-2px)` + shadow `sm`→`md`; the card's image child zooms `--image-hover-zoom` `scale(1.045)` inside `overflow:hidden`; the title's underline appears. Only interactive cards lift — StatCard does not. |
| **Image hover** | Slow 400ms zoom only. Never a color wash or filter. |
| **Disabled** | `--action-disabled-bg` gray fill, `--action-disabled-fg` gray text, `cursor:not-allowed`. Never partial opacity. |
| **Focus** | Navy-and-yellow ring (see §4.5), everywhere, on everything, on every surface. |
| **Nav item active** | 4px WU Yellow underline (`--border-accent`) sitting on the header's bottom edge, plus `aria-current="page"`. |
| **Loading** | Button shows a spinner, sets `aria-busy` and ignores clicks. |
| **Invalid** | `danger-500` border, `aria-invalid`, and an error message wired by FormField or RadioGroup. Never color alone. |

### 4.8 Transparency and blur

Used sparingly and only for two jobs: (1) navy alpha scrims over photography, (2) `--border-on-inverse` `rgba(255,255,255,.22)` hairlines separating items inside dark footers and utility bars. There is **no frosted-glass / backdrop-blur** in the Widener language. Do not add it.

### 4.9 What a card looks like

Square corners. White surface. Either a 1px `--border-subtle` hairline **or** `--shadow-sm` — not both. A 3:2 or 4:5 image at the top, bleeding to all three edges (no inset image, no rounded image inside a rounded card). `--space-6` (24px) padding on the content block. A Barlow Black caps category ("News," "Multimedia Story," "Athletics") in `--text-eyebrow`, then a Barlow Bold title, then a Barlow deck at `--text-sm` `--text-secondary`. Hover lifts the whole card 2px and zooms the image.

---

## 5. Iconography

**Widener has no proprietary icon set, no icon font, and no published icon guidance.** The supplied brand pack contains logos only. The live widener.edu theme uses a small handful of inline SVGs for utility affordances (search, hamburger, chevrons, play, social platform marks) and does not expose them as a library.

**What this system does:**
- **Substitution, flagged:** UI iconography follows **[Lucide](https://lucide.dev)** at **2px stroke, 24px grid, square-ish caps**. The components draw their few icons (search, chevrons) inline; when you load Lucide, pin an exact version (`https://unpkg.com/lucide@0.460.0`), never `@latest`. Lucide is the closest freely available match to the geometric, moderately heavy line icons on the live site. **This is a substitution, not the real Widener icon set.** If Widener has a licensed set (or the graphic standards manual specifies one), swap the CDN reference in each kit's `index.html` and this section.
- **Icon color** follows text: `--text-body` inline, `--wu-blue` when interactive, `--text-inverse` on navy. Icons are never multicolored and never filled.
- **Icon size** pairs to type: 16px with `--text-sm`, 20px with `--text-base`, 24px in nav and buttons.
- **Social platform marks** (Facebook, Instagram, LinkedIn, TikTok, X, YouTube) are drawn from Lucide/Simple Icons in the footer. These are third-party marks, not Widener assets.
- **Emoji: never.** The `♥` before "Give" in the utility bar is the one dingbat in the system: set in the UI font in `text-accent` yellow with the Give label, hidden from screen readers, not an emoji.
- **Unicode as icons:** only `→` (arrow, in "read more" links) and `•` (bullet separator in event date/time lines — `October 25 • 10:00 AM`). Both are real patterns on the live site.

**The 1821 shield** is the brand's one true pictorial mark. It exists inside the supplied logo lockups (`assets/logos/Widener_Logo_*.png`) and is used standalone as a hero watermark on the live site (`shield_graphic.svg`). **A standalone shield vector was not supplied and has not been recreated** — request the standalone shield from University Relations. Do not crop it out of a lockup: guide p23 forbids cropping the logo.

---

## 6. Logo usage

27 lockups are in `assets/logos/`, in five families. Place them with `Logo` and `AcademicLogo`; an unsupplied lockup or color renders a visible "not supplied" note, never a substitute mark.

1. **Widener University — long** (shield + "Widener University" on one line). The default. Guide p12–13: royal blue is the primary logo; white reversed on dark backgrounds; navy is the secondary color (**navy artwork not supplied**); white type with a royal-blue shield is the alternate reverse. Black for one-color print.
2. **Widener University — stacked** (shield above a two-line wordmark). For square/narrow spaces.
3. **Academic logos** — the university logotype, a rule, and the college/school name in Geogrotesque XComp Bold caps beneath it (guide p14). **College of Arts & Sciences** (navy, royal blue, white, white-with-royal-shield) and the two **law schools** — Commonwealth (royal blue, white) and Delaware (royal blue, two-color, black, white), which set the school name under the Widener University signature — are supplied. Use these on college-level materials in place of the university lockup.
4. **Widener Pride** — long / stacked / wordmark, with the three-lion mane mark. Athletics and spirit contexts **only**; a sub-brand, not a substitute for the academic mark.
5. **Internal unit identifiers** (guide p16–17) — the shortened "Widener" logotype over a unit name in Geogrotesque condensed bold caps (e.g. Dining Services), in navy-and-light-blue or white-and-light-blue. None supplied; any material carrying one must also carry the full Widener University logo.

The **university seal** (guide p10) is for formal use only — presidential communications, ceremonies — and is not part of this system.

### Construction rules (brand guide p5–p7)
- **The space between the shield and the wordmark is half the width of the shield. It may never be increased or decreased.** Use the supplied artwork; do not re-space it.
- **The shield may not be reproduced smaller than 3/16 of an inch.** Below that, use the **wordmark alone**.
- The wordmark sets on **one or two lines**; both are official artwork.
- The shield is a streamlined version of the original university seal and carries the founding date **1821**. It may print in the official palette or in black, and may reverse out of a solid color. **Scale proportionately — never expand or condense it.**
- The shield **may** be used alone, but best practice is to use the combined shield + wordmark at least once on any application.
- Minimum clear space on all sides equals the height of the shield.
- **Never recreate the wordmark in Baskervville, Barlow, Arvo, or any other font.** The guide is blunt about this: the hard work is already done — place the official artwork.
- **What not to do (guide p23):** stretch; reposition the shield; crop; recolor; rotate; place a logo on a photo without clear contrast.

## 7. Components

No source component library was provided, so this is an **authored** set derived from the patterns actually present on widener.edu. Each family below corresponds to something observable on the live site — nothing was added for completeness' sake.

**`components/src/core/`** — Button, LinkButton, Logo, AcademicLogo, Eyebrow, SectionLabel, Tag, SectionHeading
**`components/src/forms/`** — FormField, Input, Select, Checkbox, Radio, RadioGroup, SearchField
**`components/src/navigation/`** — UtilityBar, SiteHeader, Tabs + TabPanel, Breadcrumb, Pagination, SiteFooter
**`components/src/content/`** — Card, StatCard, ProgramCard, NewsCard, EventCard, QuoteBlock, Accordion, Hero, CTABand

### Intentional additions
- **`Logo`** — a thin wrapper over the PNG lockups so consumers pick a variant (`long`/`stacked`, `blue`/`white`/`whiteBlueShield`/`black`) rather than hard-coding a path. Not a "component" on the live site, but the alternative is every consumer guessing at file names.
- **`Eyebrow`** — the caps kicker above section headings is a repeated pattern on the live site but is not a named component anywhere; naming it keeps its casing, tracking and family consistent.
- **`SectionLabel`** — the yellow corner-bracket page label from the brand guide. Not a website component, but it is an unmistakable brand motif and consumers will want it for decks and collateral.
- **`AcademicLogo`** — resolves supplied college/school lockups. Passing a unit with no supplied artwork renders a visible "artwork not supplied" note instead of a reconstruction, by design.
- **`RadioGroup`** and **`TabPanel`** — accessibility plumbing. Radios need a fieldset and legend to be understood; tabs need panels wired to them. Each wraps that structure so consumers can't omit it.

---

## 8. Caveats

1. **The full 2026 brand guide is in hand.** It covers logo, shield, wordmark, typography, seal, color, logo colors, academic and internal logos, stationery, applications, imagery and logo don'ts. It does **not** cover grid/layout, UI states, motion, iconography or tone of voice — §3 and §4.3–4.9 remain derived from the live site.
2. **Typeface roles were corrected in a second pass.** The first draft treated Baskervville as the display face; p8–p9 of the guide establish that Barlow (for Geogrotesque) is the headline and body face, Arvo (for Adelle) carries quotes and subheads, and Baskervville (for Requiem) is wordmark-only. All tokens, components, cards, the UI kit and the template were updated. If you spot a serif heading anywhere, it's a miss — flag it.
3. **Iconography is a flagged Lucide substitution** (§5). No Widener icon set has been supplied, and the guide pages received do not cover icons.
4. **No standalone shield vector.** The guide shows the shield in isolation but the artwork wasn't supplied, and it has not been recreated. Request it from University Relations; cropping a lockup is forbidden (p23).
5. **Three academic lockups are supplied:** Arts & Sciences, Commonwealth Law School and Delaware Law School. The other five colleges and schools render an explicit "artwork not supplied" note. The navy university logo (p13) is also not supplied.
6. **Photography is referenced, not bundled.** Widener's library is on PhotoShelter and is rights-managed; the UI kit references public widener.edu image URLs so the recreation looks real. Replace before production, and expect broken images offline.
7. **No slide template was supplied**, so no slide kit was authored — though `SectionLabel` plus the navy side-panel layout would make a strong one if you want it.
8. **Only one UI kit was built.** widener.edu is the only Widener surface publicly readable; `my.widener.edu`, `mysuccess`, `engage` and `connect` are behind authentication, and Canvas/Salesforce are third-party. Rather than invent a portal, the marketing-site kit was deepened to five screens.
9. **Social profile URLs are not in the system.** `SiteFooter` takes `social={[{ label, href }]}` and shows nothing by default rather than linking every platform to `#`.
10. **Navy's hex and RGB disagree in the 2026 guide** (`#00053E` vs 9/31/64 = `#091F40`). The hex is used; confirm which is correct.
