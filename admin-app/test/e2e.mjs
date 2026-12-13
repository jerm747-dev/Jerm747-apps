// Browser test: runs the real web app in Chromium with api.github.com mocked, and checks
// the flows the phone uses: set a token, open each site, start a workflow, upload a zip,
// merge a waiting PR. Run: npm run test:e2e   (set CHROMIUM_PATH to use a specific browser)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const calls = [];
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const run = (id, state, conclusion) => ({ id, display_title: 'run ' + id, status: state, conclusion, html_url: `https://github.com/x/runs/${id}`, created_at: new Date().toISOString(), event: 'workflow_dispatch' });

await page.route('https://api.github.com/**', async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const call = { method: req.method(), path: url.pathname, auth: req.headers().authorization, body: req.postData() ? JSON.parse(req.postData()) : null };
  calls.push(call);
  const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: body === undefined ? '' : JSON.stringify(body) });
  const p = url.pathname;
  if (p === '/user') return call.auth === 'Bearer good-token' ? json(200, { login: 'jerm747-dev' }) : json(401, { message: 'Bad credentials' });
  if (p.endsWith('/dispatches')) return json(204);
  if (p.includes('/actions/workflows/') && p.endsWith('/runs')) return json(200, { workflow_runs: [run(p.length, 'completed', 'success')] });
  if (p.endsWith('/pulls') && call.method === 'GET') return json(200, p.includes('Jerm747-apps') ? [
    { number: 31, title: 'Zip: Flow v3 into jerm747-dev/public/sites/flowtainment', head: { ref: 'zip/flowtainment-flow-v3-ab12cd34' }, html_url: 'https://github.com/pr/31' },
    { number: 5, title: 'Unrelated', head: { ref: 'claude/other' }, html_url: 'https://github.com/pr/5' },
  ] : []);
  if (p.endsWith('/merge')) return json(200, { merged: true });
  if (p.includes('/contents/STATUS.md')) return json(200, { content: Buffer.from('# Meshy queue\n3 of 10 jobs done').toString('base64') });
  if (p.includes('/contents/') && call.method === 'GET') return json(404, { message: 'Not Found' });
  if (p.includes('/contents/') && call.method === 'PUT') return json(201, { commit: { html_url: 'https://github.com/commit/1' } });
  return json(404, { message: 'Not Found' });
});

const step = async (name, fn) => {
  try { await fn(); console.log(`ok - ${name}`); } catch (e) { console.log(`not ok - ${name}`); console.log('page errors:', errors); throw e; }
};
const clickDialogOk = () => page.click('.dialog [data-ok]');
const waitToast = (text) => page.waitForFunction((t) => [...document.querySelectorAll('.toast')].some((e) => e.textContent.includes(t)), text);

try {
  await page.goto(base);

  await step('first launch asks for a token', async () => {
    await page.waitForSelector('#token');
    assert.equal(await page.textContent('h2'), 'Set up');
  });

  await step('a bad token is explained', async () => {
    await page.fill('#token', 'bad');
    await page.click('#save');
    await page.waitForSelector('.toast.error');
    assert.match(await page.textContent('.toast.error'), /fresh token/);
  });

  await step('a good token is saved and opens the sites', async () => {
    await page.fill('#token', 'good-token');
    await page.click('#save');
    await page.waitForSelector('.site-card');
    const names = await page.$$eval('.site-card strong', (els) => els.map((e) => e.textContent));
    assert.deepEqual(names, ['Games', 'Music', 'Dev', 'Flowtainment', 'Meshy Studio']);
    assert.equal(await page.evaluate(() => localStorage.getItem('admin.token')), 'good-token');
  });

  await step('deploy defaults to a dry run and sends the fixed site input', async () => {
    await page.click('[data-site=games]');
    await page.waitForSelector('[data-workflow="deploy-websites.yml"]');
    await page.click('[data-workflow="deploy-websites.yml"]');
    await waitToast('Started Deploy jerm747.games');
    const d = calls.find((c) => c.path.endsWith('deploy-websites.yml/dispatches'));
    assert.deepEqual(d.body, { ref: 'main', inputs: { site: 'jerm747.games', dry_run: 'true', full_upload: 'false' } });
    assert.equal(d.auth, 'Bearer good-token');
  });

  await step('a real deploy asks for confirmation and Cancel sends nothing', async () => {
    const before = calls.filter((c) => c.path.endsWith('/dispatches')).length;
    const card = page.locator('section.action', { has: page.locator('[data-workflow="deploy-websites.yml"]') });
    await card.locator('input[name=dry_run]').uncheck();
    await card.locator('button.primary').click();
    await page.waitForSelector('.dialog');
    await page.click('.dialog button.ghost');
    assert.equal(calls.filter((c) => c.path.endsWith('/dispatches')).length, before);
  });

  await step('recent runs list loads', async () => {
    await page.waitForSelector('#runs .badge.success');
  });

  await step('Flowtainment: zip upload goes to inbox/flowtainment on main', async () => {
    await page.goto(base + '#/site/flowtainment');
    await page.waitForSelector('input[type=file]');
    await page.setInputFiles('input[type=file]', { name: 'Flow v3 (final).zip', mimeType: 'application/zip', buffer: Buffer.from('PK fake zip') });
    await page.click('button:has-text("Upload Flowtainment zip")');
    await waitToast('Uploaded Flow-v3-final.zip');
    const put = calls.find((c) => c.method === 'PUT' && c.path.includes('/contents/'));
    assert.equal(put.path, '/repos/jerm747-dev/Jerm747-apps/contents/inbox/flowtainment/Flow-v3-final.zip');
    assert.equal(Buffer.from(put.body.content, 'base64').toString(), 'PK fake zip');
    assert.equal(put.body.branch, 'main');
  });

  await step('Flowtainment: only its own zip PR is offered, and merging confirms first', async () => {
    await page.waitForSelector('[data-pr="31"]');
    assert.equal(await page.locator('[data-pr="5"]').count(), 0);
    await page.click('[data-pr="31"]');
    await clickDialogOk();
    await page.waitForFunction(() => document.querySelector('.toast.success')?.textContent.includes('Merged #31'));
    const m = calls.find((c) => c.path.endsWith('/pulls/31/merge'));
    assert.deepEqual(m.body, { merge_method: 'squash' });
  });

  await step('Meshy: shows STATUS.md and dry run is on by default', async () => {
    await page.goto(base + '#/site/meshy');
    await page.waitForFunction(() => document.querySelector('#status-file')?.textContent.includes('3 of 10'));
    await page.click('[data-workflow="meshy-queue.yml"]');
    await waitToast('Started Run Meshy queue');
    const d = calls.find((c) => c.path.endsWith('meshy-queue.yml/dispatches'));
    assert.equal(d.path, '/repos/jerm747-dev/meshy-studio/actions/workflows/meshy-queue.yml/dispatches');
    assert.deepEqual(d.body.inputs, { dry_run: 'true' });
  });

  await step('Activity lists every action', async () => {
    await page.goto(base + '#/activity');
    await page.waitForFunction(() => document.querySelectorAll('.run-list li .badge.success').length >= 8);
  });

  await step('no script errors', async () => {
    assert.deepEqual(errors.filter((e) => !/Failed to load resource/.test(e)), []);
  });

  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT, fullPage: true });
  console.log('e2e passed');
} finally {
  await browser.close();
  server.close();
}
