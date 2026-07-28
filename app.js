// app.js — router, rendering, editor and progress for SQLQuest.

import { boot, onStatusChange, useSeed, reseed, run, introspect } from './db.js';
import { verify } from './verify.js';

const STAGES = window.SQLQUEST_STAGES || [];
const STORE_KEY = 'sqlquest.progress.v1';
const DRAFTS_KEY = 'sqlquest.drafts.v1';

// Thresholds are spread across the course's full 3,955 XP so the last rank lands near the
// end rather than a little past halfway.
const LEVELS = [
  [0, 'Reader'],
  [200, 'Querier'],
  [550, 'Joiner'],
  [1000, 'Analyst'],
  [1600, 'Modeller'],
  [2400, 'Engineer'],
  [3300, 'Architect'],
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const ICONS = {
  stages: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M9 2.5L2.5 6L9 9.5L15.5 6L9 2.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M2.5 9.5L9 13L15.5 9.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 12.5L9 16L15.5 12.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  exercises: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="2.5" y="2.5" width="13" height="13" rx="3" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 9L7.7 11.2L12.5 6.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  engine: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><ellipse cx="9" cy="4.5" rx="6" ry="2.2" stroke="currentColor" stroke-width="1.4"/><path d="M3 4.5V13.5C3 14.7 5.7 15.7 9 15.7C12.3 15.7 15 14.7 15 13.5V4.5" stroke="currentColor" stroke-width="1.4"/><path d="M3 9C3 10.2 5.7 11.2 9 11.2C12.3 11.2 15 10.2 15 9" stroke="currentColor" stroke-width="1.4"/></svg>',
  noAccount: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="3.5" y="8" width="11" height="7.5" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M6 8V5.5C6 3.6 7.6 2.3 9.5 2.5C11 2.65 12.2 3.8 12.4 5.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
};

const el = (id) => document.getElementById(id);

// Dynamic tier theming: the whole in-course workspace (buttons, focus rings,
// sidebar marker, progress bar) re-themes to match whichever tier is open,
// via a single t1..t6 class on #shell that CSS custom properties cascade from.
const TIER_ORDER = [...new Set(STAGES.map((s) => s.tier))];
const TIER_CLASSES = ['t1', 't2', 't3', 't4', 't5', 't6'];
const tierClass = (tier) => TIER_CLASSES[TIER_ORDER.indexOf(tier) % TIER_CLASSES.length];

function applyTierTheme(tier) {
  const shell = el('shell');
  shell.classList.remove(...TIER_CLASSES);
  if (tier) shell.classList.add(tierClass(tier));
}

/* ---------- progress ---------- */

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return { done: {}, xp: 0 };
    const parsed = JSON.parse(raw);
    return { done: parsed.done || {}, xp: parsed.xp || 0 };
  } catch {
    return { done: {}, xp: 0 };
  }
}

let progress = loadProgress();

function saveProgress() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(progress));
  } catch {
    // Private browsing or a full quota. Progress is a nicety, not a blocker.
  }
}

// A learner's in-progress query, kept per exercise so navigating between stages does not
// throw away typed work. Separate from progress so clearing one never touches the other.
function loadDrafts() {
  try {
    return JSON.parse(localStorage.getItem(DRAFTS_KEY)) || {};
  } catch {
    return {};
  }
}

let drafts = loadDrafts();

function saveDraft(exerciseId, text) {
  if (text && text.trim()) drafts[exerciseId] = text;
  else delete drafts[exerciseId];
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // Drafts are a convenience; a full quota should never break the editor.
  }
}

const totalExercises = () => STAGES.reduce((n, s) => n + s.exercises.length, 0);
const doneCount = () => Object.keys(progress.done).length;

function levelName(xp) {
  let name = LEVELS[0][1];
  for (const [threshold, label] of LEVELS) if (xp >= threshold) name = label;
  return name;
}

function markDone(exerciseId, xp) {
  if (progress.done[exerciseId]) return false;
  progress.done[exerciseId] = true;
  progress.xp += xp;
  saveProgress();
  return true;
}

/* ---------- helpers ---------- */

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const SQL_KEYWORDS = new Set(('select from where group by order having limit offset join inner left right full outer cross lateral on as and or not null is in between like ilike distinct case when then else end insert into values update set delete create table view materialized index drop alter add column primary key foreign references unique check default constraint with recursive union all intersect except over partition rows range preceding following unbounded current row window exists any some cast begin commit rollback savepoint transaction returning conflict do nothing merge matched using grant revoke role policy enable trigger before after for each execute function procedure language declare return if elsif loop explain analyze vacuum asc desc nulls first last generated always stored fetch qualify setof').split(' '));

// Single-pass tokenizer, in priority order; every token is emitted already escaped so no
// later work can reach inside another token. (The old placeholder version let the number
// pass rewrite a string's placeholder digit, turning `= 'Sci-Fi'` into `= 0` in examples.)
function highlightSql(sql) {
  let out = '';
  let i = 0;
  while (i < sql.length) {
    const rest = sql.slice(i);
    let m;
    if ((m = /^(--[^\n]*|\/\*[\s\S]*?\*\/)/.exec(rest))) {
      out += `<span class="tok-com">${escapeHtml(m[0])}</span>`;
    } else if ((m = /^'(?:[^']|'')*'/.exec(rest))) {
      out += `<span class="tok-str">${escapeHtml(m[0])}</span>`;
    } else if ((m = /^\$\$/.exec(rest))) {
      out += `<span class="tok-str">$$</span>`;
    } else if ((m = /^\d+(?:\.\d+)?\b/.exec(rest))) {
      out += `<span class="tok-num">${m[0]}</span>`;
    } else if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
      out += SQL_KEYWORDS.has(m[0].toLowerCase())
        ? `<span class="tok-kw">${m[0]}</span>`
        : escapeHtml(m[0]);
    } else {
      out += escapeHtml(sql[i]);
      m = [sql[i]];
    }
    i += m[0].length;
  }
  return out;
}
function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  el('toast-layer').appendChild(node);
  setTimeout(() => node.remove(), 2600);
}

/* ---------- engine status ---------- */

onStatusChange((status, detail) => {
  const dot = el('engine-dot');
  const label = el('engine-label');
  if (!dot || !label) return;

  dot.className = `engine-dot ${status === 'idle' ? '' : status}`;
  label.textContent = {
    idle: 'Postgres not started',
    booting: 'Starting Postgres…',
    ready: detail ? `${detail} ready` : 'Postgres ready',
    failed: 'Engine failed to load',
  }[status];
});

/* ---------- sidebar ---------- */

function renderSidebar(currentStageId) {
  const nav = el('stage-list');
  nav.innerHTML = '';

  let lastTier = null;
  STAGES.forEach((stage, i) => {
    if (stage.tier !== lastTier) {
      const label = document.createElement('p');
      label.className = `tier-label ${tierClass(stage.tier)}`;
      label.textContent = stage.tier;
      nav.appendChild(label);
      lastTier = stage.tier;
    }

    const complete = stage.exercises.every((ex) => progress.done[ex.id]);
    const btn = document.createElement('button');
    btn.className = `stage-link ${tierClass(stage.tier)}${complete ? ' done' : ''}`;
    btn.setAttribute('aria-current', String(stage.id === currentStageId));
    btn.innerHTML = `
      <span class="num">${complete ? '<span aria-hidden="true">✓</span>' : String(i + 1).padStart(2, '0')}</span>
      <span>${escapeHtml(stage.title)}</span>
      ${complete ? '<span class="sr-only">Complete</span>' : ''}
    `;
    btn.addEventListener('click', () => navigate(`#/stage/${stage.id}`));
    nav.appendChild(btn);
  });

  const done = doneCount();
  const total = totalExercises();
  const pct = total ? Math.round((done / total) * 100) : 0;
  el('progress-fill').style.width = `${pct}%`;
  el('progress-track').setAttribute('aria-valuenow', String(pct));
  el('progress-note').textContent = `${done} of ${total} exercises`;
  el('xp-count').textContent = String(progress.xp);
  el('level-tag').textContent = levelName(progress.xp);
}

/* ---------- results rendering ---------- */

function renderResult(container, result) {
  if (!result) {
    container.innerHTML = '<p class="results-empty">Run a query to see rows here.</p>';
    return;
  }

  if (!result.ok) {
    container.innerHTML = `<div class="feedback fail"><div><strong>Postgres says</strong><pre>${escapeHtml(result.error)}</pre></div></div>`;
    return;
  }

  if (!result.columns.length) {
    const n = result.affected;
    container.innerHTML = `<p class="affected-note">Statement ran. <strong>${n}</strong> ${n === 1 ? 'row' : 'rows'} affected.</p>`;
    return;
  }

  const head = result.columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('');
  const body = result.rows.map((row, i) => {
    const cells = row.map((v) => {
      if (v === null || v === undefined) return '<td class="null">null</td>';
      const isNum = typeof v === 'number' || (typeof v === 'string' && v !== '' && !Number.isNaN(Number(v)));
      const text = v instanceof Date ? v.toISOString() : (typeof v === 'object' ? JSON.stringify(v) : String(v));
      return `<td class="${isNum ? 'num' : ''}">${escapeHtml(text)}</td>`;
    }).join('');
    // Stagger is capped so a 200-row result does not animate for ten seconds.
    const delay = i < 20 ? ` style="animation-delay:${i * 18}ms"` : '';
    return `<tr class="result-row-in"${delay}>${cells}</tr>`;
  }).join('');

  container.innerHTML = `
    <table class="result">
      <thead><tr>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table>
  `;
}

async function renderSchema(container) {
  container.innerHTML = '<p class="results-empty">Reading schema…</p>';
  try {
    const tables = await introspect();
    if (!tables.length) {
      container.innerHTML = '<p class="results-empty">No tables yet. Create one to see it here.</p>';
      return;
    }
    container.innerHTML = `<div class="schema">${tables.map((t) => `
      <div class="schema-table">
        <div class="schema-name">${escapeHtml(t.name)}
          <span class="schema-count">${t.rowCount === null ? '' : `${t.rowCount} rows`}</span>
        </div>
        <ul class="schema-cols">
          ${t.columns.map((c) => `
            <li>
              <span>${escapeHtml(c.name)}</span>
              ${c.key === 'PRIMARY KEY' ? '<span class="schema-key">PK</span>' : ''}
              ${c.key === 'FOREIGN KEY' ? '<span class="schema-key fk">FK</span>' : ''}
              <span class="schema-type">${escapeHtml(c.type)}</span>
            </li>`).join('')}
        </ul>
      </div>`).join('')}</div>`;
  } catch (err) {
    container.innerHTML = `<p class="results-empty">Could not read the schema: ${escapeHtml(err.message)}</p>`;
  }
}

/* ---------- exercise ---------- */

function buildExercise(stage, exercise, index) {
  const node = document.createElement('section');
  node.className = `exercise${progress.done[exercise.id] ? ' done' : ''}`;
  node.innerHTML = `
    <div class="exercise-head">
      <h3>Exercise ${index + 1} — ${escapeHtml(exercise.title)}<span class="xp-tag">${exercise.xp} XP</span></h3>
      <p>${exercise.prompt}</p>
    </div>
    <div class="exercise-body">
      <div class="exercise-pane">
        <div class="pane-head"><span class="pane-title">Query</span></div>
        <div class="editor-wrap">
          <textarea class="editor" spellcheck="false" aria-label="SQL editor for exercise ${index + 1}" placeholder="Write your SQL here…">${escapeHtml(drafts[exercise.id] ?? exercise.starter ?? '')}</textarea>
        </div>
        <div class="exercise-actions">
          <button class="btn btn-primary" data-run>Run</button>
          <button class="btn btn-ghost" data-reset title="Restore this stage’s data">Reset data</button>
          <button class="btn btn-ghost" data-solution>Show answer</button>
          <span class="kbd-hint"><kbd>${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}</kbd>+<kbd>↵</kbd></span>
        </div>
      </div>
      <div class="exercise-pane">
        <div class="pane-head" role="tablist">
          <button class="tab-btn" data-tab="results" role="tab" id="tab-results-${exercise.id}" aria-controls="panel-${exercise.id}" aria-selected="true">Results</button>
          <button class="tab-btn" data-tab="schema" role="tab" id="tab-schema-${exercise.id}" aria-controls="panel-${exercise.id}" aria-selected="false">Schema</button>
          <span class="pane-meta" data-meta></span>
        </div>
        <div class="results" data-results role="tabpanel" id="panel-${exercise.id}" aria-labelledby="tab-results-${exercise.id}"><p class="results-empty">Run a query to see rows here.</p></div>
      </div>
    </div>
    <div data-feedback aria-live="polite" role="status"></div>
  `;

  const editor = node.querySelector('.editor');
  const results = node.querySelector('[data-results]');
  const feedback = node.querySelector('[data-feedback]');
  const meta = node.querySelector('[data-meta]');
  const runBtn = node.querySelector('[data-run]');
  let tab = 'results';
  let lastResult = null;

  function showTab(next) {
    tab = next;
    node.querySelectorAll('.tab-btn').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.tab === next));
    });
    results.setAttribute('aria-labelledby', `tab-${next}-${exercise.id}`);
    if (next === 'schema') renderSchema(results);
    else renderResult(results, lastResult);
  }

  node.querySelectorAll('.tab-btn').forEach((b) => {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  });

  async function doRun() {
    runBtn.disabled = true;
    runBtn.textContent = 'Running…';
    feedback.innerHTML = '';
    meta.textContent = '';

    try {
      await useSeed(stage.id, stage.seed);
      const outcome = await verify(exercise, stage, editor.value);
      lastResult = outcome.result || null;
      if (tab === 'results') renderResult(results, lastResult);
      if (lastResult && lastResult.ok) {
        meta.textContent = `${lastResult.rows.length} ${lastResult.rows.length === 1 ? 'row' : 'rows'} · ${lastResult.ms.toFixed(0)}ms`;
      }

      if (outcome.pass) {
        feedback.innerHTML = `<div class="feedback pass"><span class="icon">✓</span><div><strong>Correct.</strong>${exercise.explain ? ` ${exercise.explain}` : ''}</div></div>`;
        node.classList.add('done');
        if (markDone(exercise.id, exercise.xp)) {
          const pill = document.querySelector('.xp-pill');
          pill.classList.remove('bump');
          void pill.offsetWidth;
          pill.classList.add('bump');
          toast(`+${exercise.xp} XP`);
          renderSidebar(stage.id);
        }
      } else if (outcome.error) {
        feedback.innerHTML = `<div class="feedback fail"><span class="icon">!</span><div><strong>That query did not run.</strong><pre>${escapeHtml(outcome.error)}</pre></div></div>`;
      } else {
        feedback.innerHTML = `<div class="feedback fail"><span class="icon">!</span><div><strong>Not quite.</strong> ${escapeHtml(outcome.reason)}</div></div>`;
      }
    } catch (err) {
      feedback.innerHTML = `<div class="feedback fail"><span class="icon">!</span><div><strong>Something went wrong.</strong><pre>${escapeHtml(err.message)}</pre></div></div>`;
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = 'Run';
    }
  }

  runBtn.addEventListener('click', doRun);

  editor.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      doRun();
      return;
    }
    // Tab indents by two spaces instead of leaving the field — this is a code editor.
    // Shift+Tab is left alone so keyboard users always have a way out (no focus trap).
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const s = editor.selectionStart;
      const t = editor.selectionEnd;
      editor.value = editor.value.slice(0, s) + '  ' + editor.value.slice(t);
      editor.selectionStart = editor.selectionEnd = s + 2;
      saveDraft(exercise.id, editor.value);
    }
  });

  // Persist typed work so moving between stages never loses it.
  editor.addEventListener('input', () => saveDraft(exercise.id, editor.value));

  node.querySelector('[data-reset]').addEventListener('click', async () => {
    await reseed(stage.id, stage.seed);
    lastResult = null;
    feedback.innerHTML = '';
    meta.textContent = '';
    showTab(tab);
    toast('Data restored');
  });

  node.querySelector('[data-solution]').addEventListener('click', (e) => {
    editor.value = exercise.solution;
    saveDraft(exercise.id, editor.value);
    editor.focus();
    e.target.textContent = 'Answer shown';
    e.target.disabled = true;
  });

  return node;
}

/* ---------- pages ---------- */

function renderHome() {
  applyTierTheme(null);
  const main = el('main');
  const total = totalExercises();
  const tiers = TIER_ORDER;

  main.innerHTML = `
    <div class="hero">
      <p class="hero-badge"><span class="dot"></span>Interactive course</p>
      <h1>Learn SQL by querying a real database.</h1>
      <p>A full PostgreSQL 18 runs inside this browser tab. Every idea in the course is something you type, run, and see rows come back from — from your first <code>SELECT</code> to window frames, query plans and row-level security.</p>
      <div class="hero-actions">
        <button class="btn btn-primary pill" id="start-btn">${doneCount() ? 'Continue' : 'Start with stage 01'}</button>
        <button class="btn btn-ghost pill" id="warm-btn">Start the database now</button>
      </div>
    </div>

    <dl class="facts">
      <div class="fact t1"><div class="fact-icon">${ICONS.stages}</div><div><dt>Stages</dt><dd>${STAGES.length}</dd></div></div>
      <div class="fact t2"><div class="fact-icon">${ICONS.exercises}</div><div><dt>Exercises</dt><dd>${total}</dd></div></div>
      <div class="fact t3"><div class="fact-icon">${ICONS.engine}</div><div><dt>Engine</dt><dd>Postgres 18</dd></div></div>
      <div class="fact t4"><div class="fact-icon">${ICONS.noAccount}</div><div><dt>Account needed</dt><dd>None</dd></div></div>
    </dl>

    <div class="prose"><h2>What you will cover</h2></div>
    <div class="tier-grid">
      ${tiers.map((tier, i) => {
        const stages = STAGES.filter((s) => s.tier === tier);
        return `<div class="tier-card t${(i % 6) + 1}">
          <span class="tier-badge">${ROMAN[i] || i + 1}</span>
          <h3>${escapeHtml(tier)}</h3>
          <p>${stages.map((s) => escapeHtml(s.title)).join(' · ')}</p>
        </div>`;
      }).join('')}
    </div>
  `;

  el('start-btn').addEventListener('click', () => {
    const next = STAGES.find((s) => s.exercises.some((ex) => !progress.done[ex.id])) || STAGES[0];
    navigate(`#/stage/${next.id}`);
  });
  el('warm-btn').addEventListener('click', (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Starting…';
    boot().then(
      () => { e.target.textContent = 'Database ready'; },
      () => { e.target.textContent = 'Could not start'; e.target.disabled = false; }
    );
  });

  renderSidebar(null);
}

function renderStage(stage) {
  applyTierTheme(stage.tier);
  const main = el('main');
  const index = STAGES.indexOf(stage);
  const prev = STAGES[index - 1];
  const next = STAGES[index + 1];

  main.innerHTML = `
    <article class="prose">
      <p class="kicker">Stage ${String(index + 1).padStart(2, '0')} · ${escapeHtml(stage.tier)}</p>
      <h1>${escapeHtml(stage.title)}</h1>
      <p class="lede">${stage.summary}</p>
      ${stage.body}
    </article>
    <div id="exercise-slot"></div>
    <nav class="stage-nav">
      ${prev ? `<button class="btn btn-ghost" id="prev-btn">← ${escapeHtml(prev.title)}</button>` : '<span></span>'}
      ${next ? `<button class="btn btn-primary" id="next-btn">${escapeHtml(next.title)} →</button>` : '<span></span>'}
    </nav>
  `;

  // Examples inside lesson prose get syntax highlighting after insertion.
  main.querySelectorAll('.example pre code, pre[data-sql]').forEach((block) => {
    block.innerHTML = highlightSql(block.textContent);
  });

  const slot = el('exercise-slot');
  stage.exercises.forEach((ex, i) => slot.appendChild(buildExercise(stage, ex, i)));

  if (prev) el('prev-btn').addEventListener('click', () => navigate(`#/stage/${prev.id}`));
  if (next) el('next-btn').addEventListener('click', () => navigate(`#/stage/${next.id}`));

  renderSidebar(stage.id);

  // Warm the engine and this stage's data while the learner reads the lesson.
  useSeed(stage.id, stage.seed).catch(() => {});
}

/* ---------- routing ---------- */

function navigate(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  const match = location.hash.match(/^#\/stage\/(.+)$/);
  const stage = match ? STAGES.find((s) => s.id === match[1]) : null;

  if (stage) renderStage(stage);
  else renderHome();

  window.scrollTo({ top: 0, behavior: 'instant' });
  el('main').focus({ preventScroll: true });
}

window.addEventListener('hashchange', route);

el('home-link').addEventListener('click', (e) => {
  e.preventDefault();
  navigate('#/');
});

el('panel-toggle').addEventListener('click', () => {
  const shell = el('shell');
  const hidden = shell.classList.toggle('panel-hidden');
  el('panel-toggle').setAttribute('aria-expanded', String(!hidden));
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') el('modal-backdrop').classList.add('hidden');
});

if (!STAGES.length) {
  el('main').innerHTML = '<div class="prose"><h1>No lessons loaded</h1><p>lessons.js did not load. Check the console.</p></div>';
} else {
  route();
}
