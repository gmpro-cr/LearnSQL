# SQLQuest — DESIGN.md

## Direction: "Monochrome" (supersedes "Skill Path", 2026-08-04)

Black, white and gray site-wide. The only color left is functional feedback —
pass shows green, fail shows red — because that carries real meaning a user
needs to act on. Everything else that used to carry tier color (buttons, focus
rings, the active sidebar node, progress bar, kicker labels, result-table row
banding, tier cards) is ink/gray now.

Rejected: "Skill Path" (2026-07-24–2026-08-03) — a six-tier color system
(emerald→crimson) where the whole workspace re-themed to match whichever tier
was open. User feedback: it read as "vibe-coded, no professional look." Also
rejected before that: "Green Bar" (continuous-feed report-paper banding, one
fixed muted-green accent everywhere) — read as flat and empty at scale.

Implementation note for future work: the tier-color mechanism was genuinely
clean — a single `t1`..`t6` class on `#shell`, read everywhere as
`var(--tc-fg, <neutral fallback>)` — so removing it was mostly deleting the
class-application code and the `--t1`..`--t6` tokens; most CSS call sites
already had a sane gray fallback and needed no change. The exceptions were
~8 spots whose fallback was `var(--accent)` (green) or a green tint, which
would have kept leaking color even with no tier applied — those got an
explicit ink/gray value instead of relying on a fallback chain.

## Color

- Paper `#FCFCFA`, surface `#FFFFFF`, inset `#F2F2EE`
- Ink `#14181C` (headings/actions), `#333B43` (body), `#6B7681` (muted), `#939CA6` (faint)
- Rules `#E4E4DF` (1px everywhere), `#C8C8C0` (rule-strong)
- **The only color on the site** — functional, never decorative: pass
  `#2E6B4F`/`#E7F0E9`, fail `#A63D2A`/`#F8EAE6`
- Syntax highlighting and schema PK/FK badges keep their own colors (keywords
  indigo, strings/PK accent-green, numbers rust, FK indigo) — that's
  informational, not site chrome, so it survived the monochrome pass

## Typography

- Display/UI/body: **Book Antiqua**, falling back to Palatino/Georgia/serif
  (2026-08-02, replaces Fredoka + Nunito Sans). Not a webfont — Book Antiqua
  is Microsoft/Monotype, so this is a font-stack, not a `<link>`; renders as
  the real thing on systems that have it, a close serif substitute elsewhere.
- Code: **IBM Plex Mono** 13.5px — kept deliberately unrounded/non-serif. A
  book font for SQL syntax would hurt readability; code needs to look like code.

## Components

- Cards: white, 1px `#E4E4DF`, radius 10–16px, tier-card gets a 4px gray
  top border + hover lift
- Buttons: primary ink fill, hover via `filter: brightness(1.3)`; secondary
  ghost 1px rule; `.pill` modifier (rounded-full) reserved for the home hero
- Pills: 9999px, gray bg + ink fg
- **Skill-path sidebar**: stage numbers are circular nodes — gray outline
  when upcoming, solid ink fill + check glyph when done, ring highlight when
  current
- **Result table**: alternating row bands in `var(--inset)`, sticky header
  with an ink bottom rule, tabular figures, right-aligned numerics, `null`
  as muted italic, horizontal scroll container
- SQL editor: inset panel, mono, line numbers, `Ctrl/Cmd+Enter` to run
- Schema panel: table name, row count, columns with type badges and PK/FK markers
- Error block: rust inset, raw Postgres message in mono, unedited
- Home stat chips: icon in a tier-tinted rounded square + number + label

No points system (removed 2026-08-03): no XP pill, no per-exercise XP badges,
no XP-derived level label, no engine-status chip in the topbar. Progress is
tracked only as done/not-done (sidebar checkmarks, the top progress bar) —
no score layered on top.

## Layout

- **No topbar** (removed 2026-08-06). Sidebar starts at `top: 0` and is
  `100vh` tall — was previously offset by a `--topbar-h` that no longer
  exists.
- Sidebar is `position: fixed` at the extreme left of the viewport (264px,
  52px collapsed) — not a grid column inside a centered shell. `.main` and
  the footer offset by the sidebar's width instead.
- The show/hide toggle (2026-08-08: moved off `.sidebar-top`) is now its own
  circular edge-tab, `position: absolute` directly on `.sidebar`, half on/
  half off the sidebar's right border — the common "collapse this panel"
  affordance. A chevron flips direction via the inner `<svg>` (left when
  expanded, right when collapsed) rather than rotating the button itself,
  since the button already carries its own `translateY(-50%)` for vertical
  centering. `#home-link` stays alone in `.sidebar-top`, still the only
  "go home" affordance now that there's no topbar, so it still has to
  survive collapse and mobile the same way described below.
- `.sidebar` is a column flexbox (`.sidebar-top` fixed height, `.sidebar-body`
  `flex:1; overflow-y:auto`) rather than one scrolling box. This matters
  because `.panel-toggle` is positioned absolute against `.sidebar` itself —
  if the whole sidebar scrolled as a unit, scrolling a long stage list would
  carry the toggle off-screen with it. Only `.sidebar-body` (the stage list)
  scrolls; the toggle and the home-link stay pinned regardless of scroll
  position.
- `.main` (2026-08-09) has no width cap of its own and is a flex column
  with `align-items: center` — it fills the entire remaining viewport
  after the sidebar offset and centers whatever's inside it, rather than
  capping its own box and leaving that box flush against the sidebar
  (which dumped all the leftover space on wide screens onto the right
  edge as dead space, the same bug already fixed on the home page one day
  earlier). Each child keeps its own width so nothing else changes size:
  `.prose` 720px (reading-line-length, unchanged), `#exercise-slot`
  1040px (wider on purpose — editor|results needs more room than prose
  does), `.home` 920px. They're centered now instead of left-hugged.
- Mobile <900px (2026-08-08: replaces the horizontal pill rail): sidebar
  collapses to a static compact header bar (wordmark + toggle), and the
  toggle becomes a full-viewport drawer control instead of a show/hide
  switch — `body.mobile-nav-open` turns `.sidebar` into a fixed, full-screen
  flex column with the complete vertical stage list (identical structure to
  desktop, not a cut-down rail). Tapping a stage or the home-link closes the
  drawer via a matching `window.matchMedia('(max-width: 900px)')` branch in
  the same click handler that drives the desktop collapse — the two
  behaviors share one button but opposite ARIA polarity (`panel-hidden`
  true means content hidden; `mobile-nav-open` true means content shown),
  so the handler branches on breakpoint rather than toggling one class both
  ways.
- Home hero: single soft neutral-gray radial gradient behind the heading,
  filling what used to be dead whitespace on wide viewports
- Home page content (2026-08-08) lives in its own `.home` wrapper,
  `max-width: 920px; margin: 0 auto` — narrower than `.main`'s other
  children so hero/facts/tier-grid share one column instead of the grids
  stretching wider than the hero above them. Redundant with `.main`'s own
  centering as of 2026-08-09 but kept — it's what makes `.home` narrower
  than `#exercise-slot`'s 1040px in the first place.
- Home page course-complete state (2026-08-08): when
  `doneCount() === totalExercises()`, the hero swaps its badge/heading/copy/
  button for a distinct completed state (pass-green badge, "You have
  completed SQLQuest.", "Review stage 01") instead of silently reusing the
  generic in-progress "Continue" copy with nowhere further to go.

## Motion

- Reveal: 12px rise + fade, 600ms cubic-bezier(0.16,1,0.3,1), 80ms stagger
- Result rows band in on success (60ms stagger, capped)
- Tier-card hover lift, `:focus-visible` ring in ink
- Sidebar collapse/expand and content offset: 180ms width/margin transition
- All motion disabled under `prefers-reduced-motion`

## Engine

PGlite 0.5.4 = PostgreSQL 18.3 in WASM, ESM from jsDelivr. ~5MB brotli first load,
cached after. Lazy-booted on first exercise so prose renders immediately. One instance per
session; each stage drops the prior schema and replays its seed.
