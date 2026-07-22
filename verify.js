// verify.js — decides whether a learner's SQL is correct.
//
// The rule: never compare query text. Run the reference solution and the learner's query
// against the same freshly-seeded database and compare the result sets. Any correct
// answer passes, including ones better than the reference.

import { run, runTrusted, reseed } from './db.js';

// Postgres hands back mixed JS types: numerics as strings, dates as Date, jsonb as
// objects. Two queries that are semantically identical can differ in representation,
// so everything is flattened to a comparable string before comparison.
export function normalise(value) {
  if (value === null || value === undefined) return ' null';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : value.toFixed(6);
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'bigint') return String(value);
  if (Array.isArray(value)) return `[${value.map(normalise).join(',')}]`;
  if (typeof value === 'object') {
    // Stable key order so {a:1,b:2} and {b:2,a:1} compare equal.
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${k}:${normalise(value[k])}`).join(',')}}`;
  }

  const s = String(value).trim();
  // Numeric strings ('42', '3.140000') normalise to the same form as real numbers.
  if (s !== '' && !Number.isNaN(Number(s))) {
    const n = Number(s);
    return Number.isInteger(n) ? String(n) : n.toFixed(6);
  }
  return s;
}

function rowKey(row) {
  return row.map(normalise).join('');
}

// Row order only matters when the exercise is actually about ordering, which we detect
// from the reference solution containing a top-level ORDER BY.
export function referenceIsOrdered(sql) {
  const stripped = String(sql)
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ');
  // ORDER BY inside a window (OVER (... ORDER BY ...)) does not order the result.
  const withoutWindows = stripped.replace(/over\s*\([^)]*\)/gi, ' ');
  return /\border\s+by\b/i.test(withoutWindows);
}

function compareRows(actualRows, expectedRows, ordered) {
  if (actualRows.length !== expectedRows.length) {
    return {
      pass: false,
      reason: `Your query returned ${actualRows.length} ${plural(actualRows.length, 'row')}, but the answer has ${expectedRows.length}.`,
    };
  }

  if (ordered) {
    for (let i = 0; i < expectedRows.length; i++) {
      const a = actualRows[i];
      const e = expectedRows[i];
      for (let c = 0; c < e.length; c++) {
        if (normalise(a[c]) !== normalise(e[c])) {
          return {
            pass: false,
            reason: `Row ${i + 1}, column ${c + 1} is ${display(a[c])}, but should be ${display(e[c])}. Check your ORDER BY.`,
          };
        }
      }
    }
    return { pass: true };
  }

  // Unordered: multiset comparison, so duplicates still have to match.
  const counts = new Map();
  for (const row of expectedRows) {
    const k = rowKey(row);
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  for (const row of actualRows) {
    const k = rowKey(row);
    const n = counts.get(k);
    if (!n) {
      return {
        pass: false,
        reason: `This row is not in the answer: ${row.map(display).join(', ')}`,
      };
    }
    counts.set(k, n - 1);
  }
  const missing = [...counts.entries()].find(([, n]) => n > 0);
  if (missing) {
    return { pass: false, reason: 'Your result is missing at least one expected row.' };
  }
  return { pass: true };
}

function plural(n, word) {
  return n === 1 ? word : `${word}s`;
}

function display(v) {
  if (v === null || v === undefined) return 'null';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function compareColumns(actual, expected, exercise) {
  if (actual.columns.length !== expected.columns.length) {
    return {
      pass: false,
      reason: `Your query returned ${actual.columns.length} ${plural(actual.columns.length, 'column')}, but the answer has ${expected.columns.length}.`,
    };
  }
  // Column names are only enforced when the exercise explicitly asks for an alias.
  if (exercise.checkColumnNames) {
    for (let i = 0; i < expected.columns.length; i++) {
      if (actual.columns[i] !== expected.columns[i]) {
        return {
          pass: false,
          reason: `Column ${i + 1} is named "${actual.columns[i]}", but should be named "${expected.columns[i]}". Use AS to name it.`,
        };
      }
    }
  }
  return { pass: true };
}

// Main entry point.
//
// Two exercise shapes:
//  - SELECT exercises: compare the learner's result to the reference's result.
//  - Mutation exercises (INSERT/UPDATE/DELETE/DDL/trigger/role): the learner's query
//    returns nothing meaningful, so we run `exercise.check` against the resulting
//    database state and compare *that* instead.
export async function verify(exercise, stage, learnerSql) {
  if (!learnerSql || !learnerSql.trim()) {
    return { pass: false, reason: 'Write a query first.' };
  }

  // The learner may have mutated the database on a previous attempt. Start clean so a
  // second Run behaves exactly like the first.
  await reseed(stage.id, stage.seed);
  const actual = await run(learnerSql);

  if (!actual.ok) {
    return { pass: false, error: actual.error, result: actual };
  }

  const isMutation = Boolean(exercise.check);

  if (isMutation) {
    const actualState = await run(exercise.check);
    if (!actualState.ok) {
      return {
        pass: false,
        reason: `Your statement ran, but the database is not in the expected shape yet (${actualState.error.split('\n')[0]}).`,
        result: actual,
      };
    }

    await reseed(stage.id, stage.seed);
    await runTrusted(exercise.solution);
    const expectedState = await runTrusted(exercise.check);

    const rowsOutcome = compareRows(
      actualState.rows,
      expectedState.rows,
      referenceIsOrdered(exercise.check)
    );

    // Restore the learner's own state so the results pane shows what they produced.
    await reseed(stage.id, stage.seed);
    await run(learnerSql);
    const shown = await run(exercise.check);

    return rowsOutcome.pass
      ? { pass: true, result: shown, mutation: true }
      : { ...rowsOutcome, result: shown, mutation: true };
  }

  // SELECT exercise.
  const expected = await runTrusted(exercise.solution);

  const colOutcome = compareColumns(actual, expected, exercise);
  if (!colOutcome.pass) return { ...colOutcome, result: actual };

  const ordered = exercise.ordered ?? referenceIsOrdered(exercise.solution);
  const rowOutcome = compareRows(actual.rows, expected.rows, ordered);
  if (!rowOutcome.pass) return { ...rowOutcome, result: actual };

  // A few tuning exercises assert on the query plan rather than the rows.
  if (exercise.planMustNotMatch) {
    const plan = await run(`explain ${learnerSql}`);
    const text = plan.rows.map((r) => r.join(' ')).join('\n');
    const pattern = new RegExp(exercise.planMustNotMatch, 'i');
    if (pattern.test(text)) {
      return {
        pass: false,
        reason: `The rows are right, but the query plan still shows "${exercise.planMustNotMatch}". ${exercise.planHint || ''}`.trim(),
        result: actual,
      };
    }
  }

  return { pass: true, result: actual };
}
