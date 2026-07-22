// Node test harness for the verification engine. Runs against a real PGlite instance
// so the comparison logic is exercised against actual Postgres result shapes.
//
//   node --test test/verify.test.mjs
//
// Requires PGlite resolvable locally; see test/README.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const localPglite = pathToFileURL(require.resolve('@electric-sql/pglite')).href;

const { setEngineUrl, boot } = await import('../db.js');
setEngineUrl(localPglite);
await boot();

const { verify, normalise, referenceIsOrdered } = await import('../verify.js');

const stage = {
  id: 'test-stage',
  seed: `
    create table books (
      id serial primary key,
      title text not null,
      author text not null,
      price numeric(6,2) not null,
      year int
    );
    insert into books (title, author, price, year) values
      ('Dune', 'Herbert', 499.00, 1965),
      ('Emma', 'Austen', 299.50, 1815),
      ('Ubik', 'Dick', 350.00, 1969),
      ('Solaris', 'Lem', 275.25, 1961);
  `,
};

test('normalise makes representations comparable', () => {
  assert.equal(normalise('42'), normalise(42));
  assert.equal(normalise('3.140000'), normalise(3.14));
  assert.equal(normalise(null), normalise(undefined));
  assert.equal(normalise({ a: 1, b: 2 }), normalise({ b: 2, a: 1 }));
  assert.notEqual(normalise('abc'), normalise('abd'));
});

test('referenceIsOrdered ignores ORDER BY inside a window', () => {
  assert.equal(referenceIsOrdered('select * from books order by price'), true);
  assert.equal(
    referenceIsOrdered('select rank() over (order by price) from books'),
    false
  );
  assert.equal(referenceIsOrdered('select * from books -- order by price'), false);
});

test('a different but equivalent query passes', async () => {
  const exercise = { solution: 'select title from books where price > 300' };
  const result = await verify(exercise, stage, `
    select b.title from books b where b.price >= 300.01
  `);
  assert.equal(result.pass, true);
});

test('wrong row count fails with a specific reason', async () => {
  const exercise = { solution: 'select title from books where price > 300' };
  const result = await verify(exercise, stage, 'select title from books');
  assert.equal(result.pass, false);
  assert.match(result.reason, /returned 4 rows.*has 2/s);
});

test('row order is enforced only when the reference orders', async () => {
  const ordered = { solution: 'select title from books order by price asc' };
  const wrongWay = await verify(ordered, stage, 'select title from books order by price desc');
  assert.equal(wrongWay.pass, false);
  assert.match(wrongWay.reason, /ORDER BY/);

  const unordered = { solution: 'select title from books' };
  const anyOrder = await verify(unordered, stage, 'select title from books order by title desc');
  assert.equal(anyOrder.pass, true);
});

test('duplicates must match even when unordered', async () => {
  const exercise = { solution: "select author from books where year < 1970" };
  const result = await verify(exercise, stage, `
    select author from books where year < 1970
    union all select author from books where title = 'Dune'
  `);
  assert.equal(result.pass, false);
});

test('column count mismatch is reported before rows', async () => {
  const exercise = { solution: 'select title from books' };
  const result = await verify(exercise, stage, 'select title, author from books');
  assert.equal(result.pass, false);
  assert.match(result.reason, /2 columns.*has 1/s);
});

test('column names checked only when the exercise asks', async () => {
  const strict = {
    solution: 'select title as book_name from books',
    checkColumnNames: true,
  };
  const unaliased = await verify(strict, stage, 'select title from books');
  assert.equal(unaliased.pass, false);
  assert.match(unaliased.reason, /book_name/);

  const aliased = await verify(strict, stage, 'select title as book_name from books');
  assert.equal(aliased.pass, true);
});

test('a SQL error surfaces the raw Postgres message', async () => {
  const exercise = { solution: 'select title from books' };
  const result = await verify(exercise, stage, 'select nope from books');
  assert.equal(result.pass, false);
  assert.match(result.error, /column "nope" does not exist/);
});

test('mutation exercise is judged by resulting database state', async () => {
  const exercise = {
    solution: "update books set price = 100 where author = 'Herbert'",
    check: 'select title, price from books order by title',
  };

  const equivalent = await verify(exercise, stage, `
    update books set price = 100.00 where title = 'Dune'
  `);
  assert.equal(equivalent.pass, true);

  const tooBroad = await verify(exercise, stage, 'update books set price = 100');
  assert.equal(tooBroad.pass, false);
});

test('mutation verification does not leak state between attempts', async () => {
  const exercise = {
    solution: "delete from books where year > 1960",
    check: 'select count(*)::int from books',
  };
  const first = await verify(exercise, stage, 'delete from books where year > 1960');
  const second = await verify(exercise, stage, 'delete from books where year > 1960');
  assert.equal(first.pass, true);
  assert.equal(second.pass, true, 'second attempt must start from a fresh seed');
});

test('DDL exercise verified via information_schema', async () => {
  const exercise = {
    solution: 'create table tags (id serial primary key, label text not null unique)',
    check: `select column_name, data_type from information_schema.columns
            where table_name = 'tags' order by ordinal_position`,
  };
  const result = await verify(exercise, stage, `
    create table tags (id serial primary key, label text not null unique)
  `);
  assert.equal(result.pass, true);
});

test('plan assertion catches a correct query that ignores the index', async () => {
  const indexStage = {
    id: 'plan-stage',
    seed: `
      create table events (id serial primary key, kind text, at timestamptz);
      insert into events (kind, at)
        select case when g % 3 = 0 then 'click' else 'view' end, now() - (g || ' min')::interval
        from generate_series(1, 5000) g;
      analyze events;
    `,
  };
  const exercise = {
    solution: "select count(*)::int from events where kind = 'click'",
    planMustNotMatch: 'Seq Scan',
    planHint: 'Create an index on the column you filter by.',
  };

  const noIndex = await verify(exercise, indexStage, `
    select count(*)::int from events where kind = 'click'
  `);
  assert.equal(noIndex.pass, false, 'a seq scan should be rejected');
  assert.match(noIndex.reason, /Seq Scan/);
});

// Regression: the deployed site raced a lesson-warming seed against a Run and the second
// seed failed with 'relation "books" already exists'. Every DB operation is serialised now.
test('concurrent seeds do not collide', async () => {
  const { useSeed, reseed } = await import('../db.js');
  await assert.doesNotReject(() => Promise.all([
    useSeed(stage.id, stage.seed, { force: true }),
    useSeed(stage.id, stage.seed),
    useSeed(stage.id, stage.seed),
    reseed(stage.id, stage.seed),
  ]));
  const after = await verify({ solution: 'select count(*)::int from books' }, stage,
                             'select count(*)::int from books');
  assert.equal(after.pass, true, 'database should be intact after concurrent seeding');
});

test('a run racing a seed still sees a complete database', async () => {
  const { useSeed, run } = await import('../db.js');
  const [, result] = await Promise.all([
    useSeed(stage.id, stage.seed, { force: true }),
    run('select count(*)::int as n from books'),
  ]);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.rows[0][0], 4, 'the run must not observe a half-built schema');
});

test('empty submission is rejected politely', async () => {
  const result = await verify({ solution: 'select 1' }, stage, '   ');
  assert.equal(result.pass, false);
  assert.match(result.reason, /Write a query/);
});
