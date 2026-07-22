// Sweeps the whole course: every reference solution must pass its own exercise against
// its own stage seed. This is the gate before any deploy — no manual spot-checking.
//
//   node --test "test/*.test.mjs"

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const localPglite = pathToFileURL(require.resolve('@electric-sql/pglite')).href;

const { setEngineUrl, boot, useSeed } = await import('../db.js');
setEngineUrl(localPglite);
await boot();

const { verify } = await import('../verify.js');

// lessons.js is a plain browser script that assigns to `window`.
globalThis.window = globalThis.window || {};
new Function(readFileSync(new URL('../lessons.js', import.meta.url), 'utf8'))();
const STAGES = globalThis.window.SQLQUEST_STAGES;

test('the course loaded', () => {
  assert.ok(Array.isArray(STAGES) && STAGES.length > 0, 'no stages found');
});

test('exercise ids are unique', () => {
  const ids = STAGES.flatMap((s) => s.exercises.map((e) => e.id));
  assert.equal(new Set(ids).size, ids.length, 'duplicate exercise id');
});

test('stage ids are unique', () => {
  const ids = STAGES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate stage id');
});

test('every stage seed runs', async () => {
  for (const stage of STAGES) {
    await assert.doesNotReject(
      () => useSeed(stage.id, stage.seed, { force: true }),
      `seed failed for stage "${stage.id}"`
    );
  }
});

test('every exercise is well formed', () => {
  for (const stage of STAGES) {
    for (const ex of stage.exercises) {
      assert.ok(ex.id, `${stage.id}: exercise without id`);
      assert.ok(ex.title, `${ex.id}: no title`);
      assert.ok(ex.prompt, `${ex.id}: no prompt`);
      assert.ok(ex.solution, `${ex.id}: no solution`);
      assert.ok(Number.isInteger(ex.xp) && ex.xp > 0, `${ex.id}: bad xp`);
    }
  }
});

// The real gate.
for (const stage of STAGES) {
  test(`stage: ${stage.id}`, async (t) => {
    for (const ex of stage.exercises) {
      await t.test(ex.id, async () => {
        const outcome = await verify(ex, stage, ex.solution);
        const detail = outcome.error || outcome.reason || '';
        assert.equal(outcome.pass, true, `reference solution failed: ${detail}`);
      });
    }
  });
}

// A solution that returns nothing is almost always a content bug — the exercise would
// "pass" for any query that also returns nothing.
test('no SELECT exercise has an empty expected result', async () => {
  const empties = [];
  for (const stage of STAGES) {
    for (const ex of stage.exercises) {
      if (ex.check) continue;
      await useSeed(stage.id, stage.seed, { force: true });
      const outcome = await verify(ex, stage, ex.solution);
      if (outcome.result && outcome.result.ok && outcome.result.rows.length === 0) {
        empties.push(ex.id);
      }
    }
  }
  assert.deepEqual(empties, [], `these exercises expect zero rows: ${empties.join(', ')}`);
});
