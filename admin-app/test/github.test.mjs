import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient, stringifyInputs, runState, safeFileName, decodeBase64Utf8, explainError, GitHubError, relativeTime } from '../web/js/github.js';

function fakeFetch(handler) {
  const calls = [];
  const fn = async (url, opts) => {
    const call = { url, method: opts.method, headers: opts.headers, body: opts.body ? JSON.parse(opts.body) : undefined };
    calls.push(call);
    const { status = 200, json } = (await handler(call)) || {};
    return { status, ok: status >= 200 && status < 300, text: async () => (json === undefined ? '' : JSON.stringify(json)) };
  };
  fn.calls = calls;
  return fn;
}

test('dispatch posts string inputs to the workflow on main with the token', async () => {
  const f = fakeFetch(() => ({ status: 204 }));
  const gh = createClient({ token: 'abc', fetchImpl: f });
  await gh.dispatch('jerm747-dev/Jerm747-apps', 'deploy-websites.yml', { site: 'jerm747.dev', dry_run: true });
  const [c] = f.calls;
  assert.equal(c.method, 'POST');
  assert.equal(c.url, 'https://api.github.com/repos/jerm747-dev/Jerm747-apps/actions/workflows/deploy-websites.yml/dispatches');
  assert.equal(c.headers.Authorization, 'Bearer abc');
  assert.deepEqual(c.body, { ref: 'main', inputs: { site: 'jerm747.dev', dry_run: 'true' } });
});

test('runs are summarised with a single state word', async () => {
  const f = fakeFetch(() => ({ json: { workflow_runs: [
    { id: 1, display_title: 'Deploy', status: 'completed', conclusion: 'success', html_url: 'u1', created_at: '2026-01-01T00:00:00Z', event: 'workflow_dispatch' },
    { id: 2, name: 'Deploy', status: 'in_progress', conclusion: null, html_url: 'u2', created_at: '2026-01-01T00:00:00Z', event: 'push' },
  ] } }));
  const runs = await createClient({ token: 't', fetchImpl: f }).runs('a/b', 'x.yml', 2);
  assert.deepEqual(runs.map((r) => r.state), ['success', 'running']);
  assert.match(f.calls[0].url, /per_page=2$/);
});

test('putFile creates a new file when none exists', async () => {
  const f = fakeFetch((c) => (c.method === 'GET' ? { status: 404, json: { message: 'Not Found' } } : { status: 201, json: { commit: { html_url: 'c' } } }));
  const res = await createClient({ token: 't', fetchImpl: f }).putFile('a/b', 'inbox/games/my site.zip', 'QUJD', 'msg');
  const put = f.calls[1];
  assert.equal(put.method, 'PUT');
  assert.equal(put.url, 'https://api.github.com/repos/a/b/contents/inbox/games/my%20site.zip');
  assert.deepEqual(put.body, { message: 'msg', content: 'QUJD', branch: 'main' });
  assert.equal(res.commit, 'c');
});

test('putFile replaces an existing file by passing its sha', async () => {
  const f = fakeFetch((c) => (c.method === 'GET' ? { json: { sha: 'old' } } : { status: 200, json: {} }));
  await createClient({ token: 't', fetchImpl: f }).putFile('a/b', 'inbox/x.zip', 'QQ==', 'm');
  assert.equal(f.calls[1].body.sha, 'old');
});

test('putFile stops on a permission error instead of overwriting blindly', async () => {
  const f = fakeFetch(() => ({ status: 403, json: { message: 'Resource not accessible by personal access token' } }));
  await assert.rejects(createClient({ token: 't', fetchImpl: f }).putFile('a/b', 'x.zip', 'QQ==', 'm'), (e) => e instanceof GitHubError && e.status === 403);
  assert.equal(f.calls.length, 1);
});

test('errors become actionable sentences', () => {
  assert.match(explainError(401, { message: 'Bad credentials' }, 'x'), /fresh token/);
  assert.match(explainError(403, { message: 'API rate limit exceeded' }, 'x'), /rate limit/);
  assert.match(explainError(404, {}, 'start deploy.yml'), /not be on main yet/);
  assert.match(explainError(500, {}, 'merge'), /HTTP 500/);
});

test('network failure is reported, not thrown raw', async () => {
  const gh = createClient({ token: 't', fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
  await assert.rejects(gh.whoami(), (e) => e instanceof GitHubError && /no connection/.test(e.message));
});

test('bad repo names are refused before any request', async () => {
  const f = fakeFetch(() => ({}));
  await assert.rejects(createClient({ fetchImpl: f }).runs('../../etc', 'x.yml'));
  assert.equal(f.calls.length, 0);
});

test('merge uses squash by default', async () => {
  const f = fakeFetch(() => ({ json: { merged: true } }));
  await createClient({ token: 't', fetchImpl: f }).merge('a/b', 12);
  assert.equal(f.calls[0].url, 'https://api.github.com/repos/a/b/pulls/12/merge');
  assert.deepEqual(f.calls[0].body, { merge_method: 'squash' });
});

test('helpers', () => {
  assert.deepEqual(stringifyInputs({ a: true, b: false, c: 3, d: null, e: undefined, f: 'x' }), { a: 'true', b: 'false', c: '3', f: 'x' });
  assert.equal(runState('queued', null), 'running');
  assert.equal(runState('completed', 'failure'), 'failed');
  assert.equal(runState('completed', 'cancelled'), 'cancelled');
  assert.equal(runState('completed', 'skipped'), 'other');
  assert.equal(safeFileName('C:\\Users\\me\\My Site (v2).zip'), 'My-Site-v2.zip');
  assert.equal(safeFileName('../../.hidden'), 'hidden');
  assert.equal(safeFileName(''), 'upload');
  assert.equal(decodeBase64Utf8('aMOpbGxv\n'), 'héllo');
  assert.equal(relativeTime('2026-01-01T00:00:00Z', Date.parse('2026-01-01T00:05:00Z')), '5 min ago');
});
