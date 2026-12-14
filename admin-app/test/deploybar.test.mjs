import test from 'node:test';
import assert from 'node:assert/strict';
import { deployBarModel, formatElapsed } from '../web/js/deploybar.js';

const T0 = Date.parse('2026-12-14T02:00:00Z');
const iso = (ms) => new Date(ms).toISOString();
const run = (id, state, created, extra = {}) => ({ id, title: `Deploy ${id}`, state, status: state === 'running' ? 'in_progress' : 'completed', created: iso(created), url: `u${id}`, repo: 'a/b', workflow: 'd.yml', ...extra });
const pend = (since, workflow = 'd.yml') => ({ label: 'Deploy X', repo: 'a/b', workflow, since });

test('a start from the app shows at once, before GitHub lists the run', () => {
  const m = deployBarModel({ runs: [run(1, 'success', T0 - 600000)], pending: [pend(T0)], now: T0 + 2000 });
  assert.deepEqual(m.items.map((i) => i.kind), ['waiting']);
  assert.equal(m.pending.length, 1);
});

test('the waiting item switches to the real run once it appears, with step details', () => {
  const m = deployBarModel({
    runs: [run(1, 'success', T0 - 600000), run(2, 'running', T0 + 3000)],
    progress: new Map([[2, { fraction: 0.5, current: 'Upload to GoDaddy', done: 3, total: 6 }]]),
    pending: [pend(T0)], now: T0 + 20000,
  });
  assert.equal(m.pending.length, 0);
  assert.equal(m.items.length, 1);
  assert.equal(m.items[0].kind, 'running');
  assert.equal(m.items[0].id, 2);
  assert.equal(m.items[0].percent, 50);
  assert.equal(m.items[0].text, 'Step 4 of 6: Upload to GoDaddy');
  assert.ok(m.watched.has(2));
});

test('a dry run followed by a real run: the bar follows the newest one', () => {
  // dry run (1) finished, real run (2) just started
  let m = deployBarModel({ runs: [run(1, 'success', T0, { title: 'Deploy flowtainment (dry run)' })], watched: new Set([1]), now: T0 + 60000 });
  assert.equal(m.items[0].kind, 'finished');
  assert.match(m.items[0].text, /Dry run finished/);
  m = deployBarModel({
    runs: [run(1, 'success', T0, { title: 'Deploy flowtainment (dry run)' }), run(2, 'running', T0 + 70000, { title: 'Deploy flowtainment' })],
    pending: [pend(T0 + 68000)], watched: m.watched, now: T0 + 75000,
  });
  assert.deepEqual(m.items.map((i) => [i.kind, i.id, i.dryRun]), [['running', 2, false]]);
});

test('a fast run that finished between polls still reports as finished', () => {
  const m = deployBarModel({ runs: [run(3, 'failed', T0 + 1000)], pending: [pend(T0)], now: T0 + 30000 });
  assert.equal(m.items[0].kind, 'finished');
  assert.equal(m.items[0].state, 'failed');
});

test('runs started elsewhere (GitHub app) show too, and queued runs say so', () => {
  const m = deployBarModel({ runs: [{ ...run(4, 'running', T0), status: 'queued' }], now: T0 + 5000 });
  assert.equal(m.items[0].text, 'Queued, waiting for a runner...');
});

test('a start GitHub never picks up is reported after two minutes', () => {
  const m = deployBarModel({ runs: [], pending: [pend(T0)], now: T0 + 130000 });
  assert.equal(m.items[0].kind, 'missing');
  assert.equal(m.pending.length, 0);
});

test('old runs of another workflow do not satisfy a pending start', () => {
  const m = deployBarModel({ runs: [run(5, 'success', T0 + 1000)], pending: [pend(T0, 'other.yml')], now: T0 + 3000 });
  assert.equal(m.items[0].kind, 'waiting');
});

test('elapsed time', () => {
  assert.equal(formatElapsed(42000), '42s');
  assert.equal(formatElapsed(125000), '2m 05s');
});

test('a run that already existed before the start is never taken for the new one', () => {
  const m = deployBarModel({ runs: [run(6, 'success', T0 - 1000, { title: 'Deploy (dry run)' })], pending: [{ ...pend(T0), known: [6] }], now: T0 + 2000 });
  assert.equal(m.items[0].kind, 'waiting');
});

test('GitHub-side work is labeled and explained when it finishes', async () => {
  const { finishedText } = await import('../web/js/deploybar.js');
  assert.match(finishedText({ state: 'success', kind: 'github', workflow: 'zip-to-pr.yml' }), /Pull request opened on GitHub/);
  assert.match(finishedText({ state: 'success', kind: 'github', workflow: 'build-admin.yml' }), /APK is on the run page/);
  assert.match(finishedText({ state: 'success', kind: 'github', workflow: 'meshy-queue.yml', title: 'x (dry run)' }), /Nothing was spent/);
  assert.match(finishedText({ state: 'failure', kind: 'github' }), /Failed on GitHub/);
  const m = deployBarModel({ runs: [run(9, 'running', T0, { kind: 'github', workflow: 'zip-to-pr.yml' })], now: T0 + 1000 });
  assert.equal(m.items[0].where, 'github');
});

test('several runs at once: one finishing is reported while another keeps going', () => {
  const m = deployBarModel({
    runs: [run(10, 'running', T0 + 5000), run(11, 'success', T0, { kind: 'github', workflow: 'zip-to-pr.yml' })],
    watched: new Set([11]), now: T0 + 9000,
  });
  assert.deepEqual(m.items.map((i) => [i.kind, i.id]), [['running', 10], ['finished', 11]]);
  assert.ok(!m.watched.has(11));
});
