---
name: verify
description: Build/launch/drive recipe for verifying SQLQuest changes at the browser surface
---

# Verifying SQLQuest

Static site, no build step. `app.js` (ES module) + `styles.css` + `index.html`,
content in `lessons.js`, PGlite (real Postgres 18) loaded lazily on first exercise.

## Launch

Serve from the repo root on an isolated port (avoid clobbering any dev server
already running on 8090):

```bash
PORT=$(( (RANDOM % 5000) + 20000 ))
npx --yes serve -l $PORT . > /tmp/sqlquest-verify-serve.log 2>&1 &
curl -sI http://localhost:$PORT/ -m 3   # confirm 200
```

Kill it when done: `kill $(lsof -t -i:$PORT)`.

## Drive it (claude-in-chrome)

The real surface is the browser — this is a client-side SPA, hash-routed
(`#/stage/<id>`). Progress/XP/drafts persist in `localStorage`, scoped per
origin+port, so a fresh port = a clean learner state (0 XP, nothing done).

Worthwhile flows to actually click/type through, not just eyeball:
- Home page → click a stage link → type a real query in the editor → click
  **Run** → confirm the PGlite engine boots ("PostgreSQL 18.3 (PGlite 0.5.4)
  ready") and the query actually executes (row count, timing shown)
- Complete every exercise in a stage → confirm the sidebar node flips from an
  outlined number to a solid checkmark **live**, without a reload
- Navigate between stages in different tiers via `location.hash` → confirm the
  tier-theme (`#shell`'s `t1`..`t6` class) swaps cleanly each time, never stacks
- Tab-key navigation → check `document.activeElement` for the tier-colored
  `:focus-visible` ring
- `.panel-toggle` (hide/show sidebar) with a tier class active on `#shell`
- Mobile: load the page inside an injected `<iframe style="width:390px">` in a
  throwaway tab — `resize_window` does NOT reliably shrink this browser's real
  viewport (confirmed: `window.innerWidth` stayed 1440 regardless of requested
  size), but an iframe gets its own real narrow viewport that media queries
  fire against correctly.

## Fixed-vs-tier-themed sanity check

Grep `styles.css` for `.feedback.pass`, `.feedback.fail`, `.xp-pill` — these
must stay on literal `--accent`/`--rust`/`--t4-*` colors, never `--tc-fg`/
`--tc-bg`. They're semantic (correct/incorrect/currency), not location-relative,
and it's an easy mistake to "helpfully" tier-theme them by mistake.

## Known non-issues

- Sidebar node for a stage shows the number (not a checkmark) until *every*
  exercise in that stage is done — that's correct, not a bug.
- Two open tabs pointed at the same `localhost:PORT` share `localStorage`, so
  progress made in one shows up in the other on reload.
