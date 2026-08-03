# SQLQuest — DESIGN.md

## Direction: "Skill Path" (supersedes "Green Bar", 2026-07-24)

The course has six tiers, cool to warm, easy to hard: Foundations, Aggregation and
joins, Composition, Writing data, Analytics, Expert. Color makes that structure
*felt*, not just labeled — the whole in-course workspace re-themes to match
whichever tier you're currently in. Sidebar node, primary buttons, active tab,
focus ring, progress bar and stage kicker all read a single `--tc-fg`/`--tc-bg`
pair that shifts as you move through the course, from calm emerald at stage 01 to
intense crimson by Expert. It's the same mechanic a skill-tree game uses to make
progression visible without a word of copy.

Rejected: "Green Bar" (the original direction — continuous-feed report-paper
banding, one fixed muted-green accent everywhere). It read as flat and empty at
scale: 34 stages that all looked identical regardless of where you were in the
course. Also rejected: carrying the phase-1 home-page tier treatment through
unchanged — the ask was to rethink the whole site, not repeat one card pattern.

## Color

- Paper `#FCFCFA`, surface `#FFFFFF`, inset `#F2F2EE`
- **Tier palette** (fg / bg / border), used via `--tc-*` wherever a tier context
  exists, always with a neutral fallback for tier-less contexts (home page):
  - Foundations — emerald `#059669` / `#ECFDF5` / `#A7F3D0`
  - Aggregation and joins — blue `#2563EB` / `#EFF6FF` / `#BFDBFE`
  - Composition — violet `#7C3AED` / `#F5F3FF` / `#DDD6FE`
  - Writing data — amber `#D97706` / `#FFFBEB` / `#FDE68A`
  - Analytics — pink `#DB2777` / `#FDF2F8` / `#FBCFE8`
  - Expert — crimson `#DC2626` / `#FEF2F2` / `#FECACA`
- **Brand** `#6D28D9` on `#F3EEFC` — home page only (no tier context to theme by)
- Ink `#14181C` (headings/actions), `#333B43` (body), `#6B7681` (muted), `#939CA6` (faint)
- Rules `#E4E4DF` (1px everywhere), `#C8C8C0` (rule-strong)
- **Fixed, never tier-themed** — these mean something specific and re-theming them
  would destroy the signal: pass `#2E6B4F`/`#E7F0E9`, fail `#A63D2A`/`#F8EAE6`,
  info `#2F4C86`/`#E9EDF6`
- Syntax: keywords indigo, strings accent-green, numbers rust, functions ink,
  comments faint, operators muted

## Typography

- Display/UI/body: **Book Antiqua**, falling back to Palatino/Georgia/serif
  (2026-08-02, replaces Fredoka + Nunito Sans). Not a webfont — Book Antiqua
  is Microsoft/Monotype, so this is a font-stack, not a `<link>`; renders as
  the real thing on systems that have it, a close serif substitute elsewhere.
- Code: **IBM Plex Mono** 13.5px — kept deliberately unrounded/non-serif. A
  book font for SQL syntax would hurt readability; code needs to look like code.

## Components

- Cards: white, 1px `#E4E4DF`, radius 10–16px, tier-card gets a 4px tier-colored
  top border + hover lift
- Buttons: primary tier-tinted fill (`var(--tc-fg, var(--ink))`), hover via
  `filter: brightness(0.88)` so it works for any tier color without six hardcoded
  hover shades; secondary ghost 1px rule; `.pill` modifier (rounded-full, brand
  violet) reserved for the home hero only
- Pills: 9999px, tinted bg + matching fg
- **Skill-path sidebar**: stage numbers are circular nodes — tier-colored outline
  when upcoming, solid tier fill + check glyph when done, ring highlight when
  current. Tier group headers are tier-colored too.
- **Result table**: alternating row bands tinted to the current tier
  (`var(--tc-bg)`), sticky header with a tier-colored bottom rule, tabular
  figures, right-aligned numerics, `null` as muted italic, horizontal scroll
  container. (Green-bar sprocket-margin decoration removed — see "Rejected"
  above.)
- SQL editor: inset panel, mono, line numbers, `Ctrl/Cmd+Enter` to run
- Schema panel: table name, row count, columns with type badges and PK/FK markers
- Error block: rust inset, raw Postgres message in mono, unedited
- Home stat chips: icon in a tier-tinted rounded square + number + label

No points system (removed 2026-08-03): no XP pill, no per-exercise XP badges,
no XP-derived level label, no engine-status chip in the topbar. Progress is
tracked only as done/not-done (sidebar checkmarks, the top progress bar) —
no score layered on top.

## Layout

- Sidebar is `position: fixed` at the extreme left of the viewport (264px,
  52px collapsed) — not a grid column inside a centered shell. `.main` and
  the footer offset by the sidebar's width instead.
- The show/hide toggle lives on the sidebar itself, not the topbar. Sidebar
  splits into an always-visible slim shell (holds the toggle) + a
  `.sidebar-body` that collapses — so hiding never removes the only way to
  show it again.
- Prose column 720px; exercise area full width, editor | results split
- Sticky blurred topbar (now just the wordmark, nothing else)
- Mobile <900px: sidebar becomes a horizontal chip rail again (fixed
  positioning and the toggle both switch off), panes stack
- Home hero: soft two-tone radial gradient (brand + tier-1) behind the heading,
  filling what used to be dead whitespace on wide viewports

## Motion

- Reveal: 12px rise + fade, 600ms cubic-bezier(0.16,1,0.3,1), 80ms stagger
- Result rows band in on success (60ms stagger, capped)
- Tier-card hover lift, `:focus-visible` ring tinted to current tier
- Sidebar collapse/expand and content offset: 180ms width/margin transition
- All motion disabled under `prefers-reduced-motion`

## Engine

PGlite 0.5.4 = PostgreSQL 18.3 in WASM, ESM from jsDelivr. ~5MB brotli first load,
cached after. Lazy-booted on first exercise so prose renders immediately. One instance per
session; each stage drops the prior schema and replays its seed.
