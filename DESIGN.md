# SQLQuest — DESIGN.md

## Direction: "Green Bar"

SQL was invented at IBM in the 1970s, and for its first two decades the output of a query
had a physical form: continuous-feed report paper, banded in pale green so the eye could
track a row across the page. That banding is the one honest ornament in this product's
world — it exists to make tables readable, which is exactly what this course teaches.

So: the **result set is the hero**, rendered as green-bar paper with perforated sprocket
margins. Everything around it stays quiet — near-white paper, one accent, hairline rules,
no gradients, no glass, near-invisible shadows. Boldness is spent in exactly one place.

Rejected: the warm-cream-plus-terracotta and broadsheet-hairline looks. Both are defaults
that appear regardless of subject, and neither says anything about databases.

## Color

- Paper `#FCFCFA`, surface `#FFFFFF`, inset `#F2F2EE`
- **Bar** `#E6EFE2` with rule `#CBDCC4` — the green-bar banding. Result tables only.
- Ink `#14181C` (headings/actions), `#333B43` (body), `#6B7681` (muted), `#939CA6` (faint)
- Rules `#E4E4DF` (1px everywhere), `#C8C8C0` (rule-strong)
- Accent **`#2E6B4F`** on `#E7F0E9` — progress, XP, pass, the "next" state. One accent only.
- States: rust `#A63D2A` on `#F8EAE6` (error), indigo `#2F4C86` on `#E9EDF6` (info)
- Syntax: keywords indigo, strings accent-green, numbers rust, functions ink,
  comments faint, operators muted

## Typography

- Display: **Bricolage Grotesque** 600–800, tracking -0.03em. Characterful, not corporate.
- UI/body: **IBM Plex Sans** 400/500/600, 15.5px body, line-height 1.65
- Code: **IBM Plex Mono** 13.5px — the Plex family roots the product at SQL's birthplace
- Lesson prose: 720px column, shared with examples

## Components

- Cards: white, 1px `#E4E4DF`, radius 10px, shadow 0 1px 2px @3%
- Buttons: primary ink-filled radius 6px; secondary ghost 1px rule
- Pills: 9999px, 11px uppercase 0.06em, tinted bg + matching ink
- **Result table (signature)**: green-bar banding on alternate rows, hairline rules,
  perforated sprocket strip down both margins, tabular figures, right-aligned numerics,
  `null` as muted italic, sticky header, horizontal scroll container
- SQL editor: inset panel, mono, line numbers, `Ctrl/Cmd+Enter` to run
- Schema panel: table name, row count, columns with type badges and PK/FK markers
- Error block: rust inset, raw Postgres message in mono, unedited
- Engine chip: dot + label ("Starting Postgres" → "PostgreSQL 18 ready")
- Journey map: serpentine SVG trail, solid ink behind, dashed ahead, accent ring on next

## Layout

- Container 1360px; shell 264px sidebar + minmax(0,1fr) main
- Prose column 720px; exercise area full width, editor | results split
- Sticky blurred topbar, sticky self-scrolling sidebar
- Mobile <900px: single column, stages become a horizontal chip rail, panes stack

## Motion

- Reveal: 12px rise + fade, 600ms cubic-bezier(0.16,1,0.3,1), 80ms stagger
- Result rows band in on success (60ms stagger, capped)
- Celebration: XP pill bump, badge card slide. No confetti.
- All motion disabled under `prefers-reduced-motion`

## Engine

PGlite 0.5.4 = PostgreSQL 18.3 in WASM, ESM from jsDelivr. ~5MB brotli first load,
cached after. Lazy-booted on first exercise so prose renders immediately. One instance per
session; each stage drops the prior schema and replays its seed.
