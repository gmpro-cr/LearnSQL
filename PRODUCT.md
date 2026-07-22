# SQLQuest

## Register
product — an interactive learning tool. Design serves the learning; the query runner is the
core surface.

## Users & Purpose
- People who need SQL for real work and are starting from zero or near-zero: analysts,
  PMs, ops, junior engineers, career switchers. Many Indian English speakers.
- Context: a browser tab, usually a laptop. Sessions of 15–45 minutes between other tasks.
- Job to be done: understand one concept, prove it by writing a query that actually runs
  against a real database on the page, see visible progress, come back tomorrow.
- The promise is depth, not a taster: the course goes to window frames, query plans,
  PL/pgSQL, triggers, RLS and partitioning — the things that separate "I can SELECT" from
  "I own this schema."

## Brand personality
Precise, calm, editorial. A senior engineer explaining patiently — plain short sentences,
everyday words, no idioms. Wit is allowed in stage titles; instructions stay simple.

## Anti-references
- Anything that reads "vibe-coded" or template-generated. Professional, not naive.
- Duolingo-style candy gradients, mascots, emoji anywhere in the UI (hard ban).
- Dark hacker-terminal aesthetics.
- Inter/Roboto, default Lucide icons (owner's global rules).
- SQL tutorials that are a wall of syntax with no database to run it against.

## Accessibility
- Keyboard: queries run via Ctrl/Cmd+Enter, modal closes on Escape, locked controls are
  real disabled buttons.
- prefers-reduced-motion honoured everywhere.
- Result tables are real semantic tables with proper headers.
- Copy must stay readable for non-native English speakers.

## Strategic principles
1. The query is the hero: the editor, the result table and the schema panel deserve the
   most typographic care.
2. Nothing is theory-only. Every claim about SQL is executable on the page against
   PostgreSQL 18. If a concept can't be run, it doesn't belong in a stage.
3. Postgres error messages are shown raw, not prettified. Reading them is a skill.
4. Verification compares result sets, never query text — any correct answer passes,
   including one better than ours.
5. Progress must be visible and honest (XP, map, badges) without cluttering the reading
   surface.
6. Static site, no accounts; everything works from localStorage and a CDN.
