// db.js — PGlite (PostgreSQL 18 in WASM) wrapper for SQLQuest.
//
// One database instance per session. Each stage owns a schema seed; entering a stage
// drops whatever the previous stage left behind and replays that seed, so every
// exercise starts from a clean, known database.

let PGLITE_URL = 'https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.5.4/dist/index.js';

// Lets the Node test harness point at a local build of PGlite instead of the CDN.
export function setEngineUrl(url) {
  PGLITE_URL = url;
}

let db = null;
let bootPromise = null;
let currentSeedId = null;
const listeners = new Set();

// 'idle' | 'booting' | 'ready' | 'failed'
let status = 'idle';

function setStatus(next, detail) {
  status = next;
  listeners.forEach((fn) => fn(next, detail));
}

export function getStatus() {
  return status;
}

export function onStatusChange(fn) {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}

// Boot is lazy and idempotent. The landing page and lesson prose render without it;
// we only pay the ~5MB engine download when the learner reaches an exercise.
export function boot() {
  if (bootPromise) return bootPromise;

  setStatus('booting');
  bootPromise = (async () => {
    const { PGlite } = await import(PGLITE_URL);
    db = await PGlite.create();
    const res = await db.query('select version()');
    const version = String(res.rows[0].version).split(' on ')[0];
    setStatus('ready', version);
    return db;
  })().catch((err) => {
    bootPromise = null;
    setStatus('failed', err);
    throw err;
  });

  return bootPromise;
}

// One database, many callers: the page warms a stage's seed while the learner reads, and
// a Run can arrive mid-flight. Without serialisation two seeds interleave and the second
// fails with "relation already exists", so every database operation goes through this
// queue and they run strictly one at a time.
let opQueue = Promise.resolve();

function serialize(fn) {
  const result = opQueue.then(fn, fn);
  // The queue itself must never stay rejected, or every later operation inherits it.
  opQueue = result.then(() => {}, () => {});
  return result;
}

// Wipe everything the learner (or the previous stage) created. `public` is dropped and
// recreated rather than truncated so tables, views, functions, triggers, types and
// policies all go at once. Roles live outside the schema, so they are dropped separately.
async function resetDatabase() {
  await db.exec(`
    drop schema if exists public cascade;
    create schema public;
  `);

  const roles = await db.query(`
    select rolname from pg_roles
    where rolname not like 'pg\\_%' and rolname <> current_user
  `);
  for (const { rolname } of roles.rows) {
    try {
      await db.exec(`drop owned by "${rolname}" cascade; drop role "${rolname}"`);
    } catch {
      // A role we cannot drop is harmless — the next seed does not depend on its absence.
    }
  }
}

// Load a stage's dataset. Cheap to call repeatedly: re-seeding the same stage is skipped
// unless `force` is set, which is what the "Reset database" button uses.
export async function useSeed(seedId, seedSql, { force = false } = {}) {
  await boot();
  return serialize(async () => {
    // Re-checked inside the queue: an identical seed may have completed while this call
    // was waiting its turn, and replaying it would fail on the existing tables.
    if (currentSeedId === seedId && !force) return;

    currentSeedId = null;
    await resetDatabase();
    if (seedSql && seedSql.trim()) {
      await db.exec(seedSql);
    }
    currentSeedId = seedId;
  });
}

export async function reseed(seedId, seedSql) {
  return useSeed(seedId, seedSql, { force: true });
}

// Run learner SQL. Returns a normalised shape so callers never touch PGlite's response
// directly. Multi-statement input goes through exec() and we report the last result.
export async function run(sql) {
  await boot();
  return serialize(() => runNow(sql));
}

// Learner SQL can mutate the database, so a run must never interleave with a seed.
async function runNow(sql) {
  const started = performance.now();
  let results;
  try {
    results = await db.exec(sql);
  } catch (err) {
    return {
      ok: false,
      // Postgres's own message, unedited — reading these is part of learning SQL.
      error: err && err.message ? err.message : String(err),
      ms: performance.now() - started,
    };
  }

  const last = results[results.length - 1];
  const ms = performance.now() - started;

  if (!last) {
    return { ok: true, columns: [], rows: [], affected: 0, ms, statements: 0 };
  }

  return {
    ok: true,
    columns: (last.fields || []).map((f) => f.name),
    types: (last.fields || []).map((f) => f.dataTypeID),
    rows: (last.rows || []).map((row) => (last.fields || []).map((f) => row[f.name])),
    affected: last.affectedRows ?? 0,
    ms,
    statements: results.length,
  };
}

// Run SQL we wrote ourselves (reference solutions, check queries). Errors here are bugs
// in the course content, not learner mistakes, so they throw loudly.
export async function runTrusted(sql) {
  const result = await run(sql);
  if (!result.ok) {
    throw new Error(`Course content error running:\n${sql}\n\n${result.error}`);
  }
  return result;
}

// Snapshot of the current schema, for the Schema tab. The learner should never have to
// guess a column name.
export async function introspect() {
  await boot();

  const cols = await db.query(`
    select c.table_name, c.column_name, c.data_type, c.is_nullable, c.ordinal_position
    from information_schema.columns c
    join information_schema.tables t
      on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and t.table_type in ('BASE TABLE', 'VIEW')
    order by c.table_name, c.ordinal_position
  `);

  const keys = await db.query(`
    select kcu.table_name, kcu.column_name, tc.constraint_type
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu
      on kcu.constraint_name = tc.constraint_name
     and kcu.table_schema = tc.table_schema
    where tc.table_schema = 'public'
      and tc.constraint_type in ('PRIMARY KEY', 'FOREIGN KEY')
  `);

  const keyMap = new Map();
  for (const k of keys.rows) {
    keyMap.set(`${k.table_name}.${k.column_name}`, k.constraint_type);
  }

  const counts = new Map();
  const tableNames = [...new Set(cols.rows.map((r) => r.table_name))];
  for (const name of tableNames) {
    try {
      const r = await db.query(`select count(*)::int as n from "${name}"`);
      counts.set(name, r.rows[0].n);
    } catch {
      counts.set(name, null);
    }
  }

  return tableNames.map((name) => ({
    name,
    rowCount: counts.get(name),
    columns: cols.rows
      .filter((r) => r.table_name === name)
      .map((r) => ({
        name: r.column_name,
        type: r.data_type,
        nullable: r.is_nullable === 'YES',
        key: keyMap.get(`${name}.${r.column_name}`) || null,
      })),
  }));
}
