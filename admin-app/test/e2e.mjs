// Browser test: runs the real web app in Chromium with api.github.com mocked, and checks
// the flows the phone uses: set a token, open each site, start a workflow, upload a zip,
// merge a waiting PR. Run: npm run test:e2e   (set CHROMIUM_PATH to use a specific browser)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { serve } from './serve.mjs';
import { makeZip } from './ziphelper.mjs';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 412, height: 915 }, userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile Safari/537.36 HoverDeck/0.3.10-debug' });
const calls = [];
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

let deployState = 'idle'; // idle -> running -> done, for the progress bar test
let nextRunId = 1000;
let devSiteRuns = null;
let zipRuns = null; // controls zip-to-pr runs for the GitHub-side tracking test // when set, the exact deploy-dev-site runs to report (dry run then real run test)
const run = (id, state, conclusion) => ({ id, display_title: 'run ' + id, status: state, conclusion, html_url: `https://github.com/x/runs/${id}`, created_at: new Date().toISOString(), event: 'workflow_dispatch' });

const siteHits = [];
await page.route(/^https:\/\/jerm747\.(games|dev|com)\//, (route) => {
  siteHits.push(route.request().url());
  return route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>live site</h1>' });
});
await page.route('https://api.github.com/**', async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const call = { method: req.method(), path: url.pathname, auth: req.headers().authorization, body: req.postData() ? JSON.parse(req.postData()) : null };
  calls.push(call);
  const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: body === undefined ? '' : JSON.stringify(body) });
  const p = url.pathname;
  if (p === '/user') return call.auth === 'Bearer good-token' ? json(200, { login: 'jerm747-dev' }) : json(401, { message: 'Bad credentials' });
  if (p.endsWith('/dispatches')) return json(204);
  if (p === '/repos/jerm747-dev/Jerm747-apps/actions/workflows/zip-to-pr.yml/runs' && zipRuns) return json(200, { workflow_runs: zipRuns });
  if (p.endsWith('/runs/900/jobs')) return json(200, { jobs: [{ steps: [{ name: 'Set up job', status: 'completed' }, { name: 'Unpack each zip on its own branch and open a PR', status: 'in_progress' }, { name: 'Complete job', status: 'queued' }] }] });
  if (p.includes('deploy-dev-site.yml/runs') && devSiteRuns) return json(200, { workflow_runs: devSiteRuns });
  if (p.endsWith('/runs/888/jobs')) return json(200, { jobs: [{ steps: [{ name: 'Checkout', status: 'completed' }, { name: 'Install lftp', status: 'completed' }, { name: 'Upload to GoDaddy (never deletes)', status: 'in_progress' }, { name: 'Save', status: 'queued' }] }] });
  if (p.includes('deploy-dev-site.yml/runs') && deployState !== 'idle') {
    return json(200, { workflow_runs: [{ ...run(777, deployState === 'running' ? 'in_progress' : 'completed', deployState === 'running' ? null : 'success'), display_title: 'Deploy jerm747.dev/sites/flowtainment' }] });
  }
  if (p.endsWith('/runs/777/jobs')) return json(200, { jobs: [{ steps: [{ name: 'Checkout', status: 'completed' }, { name: 'Upload to GoDaddy (never deletes)', status: 'in_progress' }] }] });
  if (p.includes('/actions/workflows/') && p.endsWith('/runs')) return json(200, { workflow_runs: [run(nextRunId++, 'completed', 'success')] });
  if (p.endsWith('/pulls') && call.method === 'GET') return json(200, p.includes('Jerm747-apps') ? [
    { number: 31, title: 'Zip: Flow v3 into jerm747-dev/public/sites/flowtainment', head: { ref: 'zip/flowtainment-flow-v3-ab12cd34' }, html_url: 'https://github.com/pr/31' },
    { number: 5, title: 'Unrelated', head: { ref: 'claude/other' }, html_url: 'https://github.com/pr/5' },
  ] : []);
  if (p.endsWith('/merge')) return json(200, { merged: true });
  // git data API, used by Add a song
  if (p.endsWith('/git/ref/heads/main')) return json(200, { object: { sha: 'main-sha' } });
  if (p.endsWith('/git/commits/main-sha')) return json(200, { tree: { sha: 'main-tree' } });
  if (p.endsWith('/git/blobs')) return json(201, { sha: 'blob-sha' });
  // repo folder trees, used by the upload wizard
  const WAVE = ['index.html', 'js/game.js', 'js/waves.js', 'assets/sea.png', 'project.json'];
  if (p === '/repos/jerm747-dev/Jerm747-apps/contents/jerm747-dev/public/sites/747-heavy/games') return json(200, [{ name: 'wave-run-747', type: 'dir', sha: 'wr-heavy' }, { name: '747gp', type: 'dir', sha: 'gp-heavy' }]);
  if (p === '/repos/jerm747-dev/Jerm747-apps/contents/jerm747-games/public/projects') return json(200, [{ name: 'wave-run-747', type: 'dir', sha: 'wr-games' }]);
  if (/\/git\/trees\/(wr-heavy|wr-games)$/.test(p)) return json(200, { tree: WAVE.map((f) => ({ path: f, type: 'blob' })), truncated: false });
  if (/\/git\/trees\/[^/]+$/.test(p) && call.method === 'GET') return json(200, { tree: [], truncated: false });
  if (p.endsWith('/git/trees')) return json(201, { sha: 'new-tree' });
  if (p.endsWith('/git/commits') && call.method === 'POST') return json(201, { sha: 'new-commit' });
  if (p.endsWith('/git/refs') && call.method === 'POST') return json(201, { ref: call.body.ref });
  if (p === '/repos/jerm747-dev/Jerm747-apps/releases/tags/hover-deck-latest') return json(200, { name: '747 Hover Deck v0.3.12', body: '' });
  if (/\/check-runs\/\d+\/annotations$/.test(p)) return json(200, [
    { title: 'Deploy files', message: 'files 3 of 1200\ngames/747gp/index.html\ngames/747gp/cars/car.js\ndata/library.json' },
    { title: 'Something else', message: 'ignore me' },
  ]);
  if (/\/actions\/runs\/\d+\/jobs$/.test(p) && !p.endsWith('/777/jobs') && !p.endsWith('/888/jobs') && !p.endsWith('/900/jobs')) {
    return json(200, { jobs: [{ id: 4242, name: 'jerm747.dev/sites/747-heavy', status: 'completed', completed_at: new Date().toISOString(), steps: [] }] });
  }
  if (p.startsWith('/repos/jerm747-dev/Jerm747-apps/contents/jerm747-dev/public/sites/747-heavy/data/library.json')) {
    return json(200, { content: readFileSync(join(REPO_ROOT, 'jerm747-dev/public/sites/747-heavy/data/library.json')).toString('base64') });
  }
  if (/\/contents\/.*(package|project)\.json$/.test(p)) return json(200, { content: Buffer.from('{"version":"9.9.9"}').toString('base64') });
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
    assert.deepEqual(names, ['Games', 'Music', 'Dev', 'Flowtainment', '747 Heavy', 'Meshy Studio']);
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

  await step('Music: Add a song pushes the audio and details to a song-upload branch', async () => {
    await page.goto(base + '#/site/music');
    await page.waitForSelector('.song-upload');
    await page.setInputFiles('.song-upload input[type=file]', { name: 'Midnight Glide v2.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3 fake mp3') });
    await page.fill('.song-upload input[name=title]', 'Midnight Glide');
    await page.fill('.song-upload input[name=artists]', 'Jerm747, AJ Martin');
    await page.fill('.song-upload input[name=bpm]', '96.41');
    await page.check('.song-upload input[name=type-vocals]');
    await page.click('#add-song');
    await waitToast('Song uploaded');
    const blob = calls.find((c) => c.path.endsWith('/git/blobs'));
    assert.equal(blob.path, '/repos/jerm747-dev/jerm747-player/git/blobs');
    assert.equal(Buffer.from(blob.body.content, 'base64').toString(), 'ID3 fake mp3');
    const tree = calls.find((c) => c.path.endsWith('/git/trees'));
    assert.equal(tree.body.base_tree, 'main-tree');
    assert.deepEqual(tree.body.tree.map((t) => t.path), ['song-upload/Midnight Glide v2.mp3', 'song-upload/song.json']);
    assert.deepEqual(JSON.parse(tree.body.tree[1].content), {
      file: 'Midnight Glide v2.mp3', title: 'Midnight Glide', artists: ['Jerm747', 'AJ Martin'], bpm: 96.41,
      types: ['vocals'], replace: false, review: false, deploy: true,
    });
    const ref = calls.find((c) => c.path.endsWith('/git/refs'));
    assert.match(ref.body.ref, /^refs\/heads\/song-upload\/midnight-glide-\d{8}-\d{6}$/);
    assert.equal(ref.body.sha, 'new-commit');
    assert.match(await page.textContent('#song-status'), /goes live/);
  });

  await step('Admin tab links every admin page', async () => {
    await page.click('nav button[data-page=admin]');
    await page.waitForSelector('.link-list a');
    const hrefs = await page.$$eval('.link-list a', (as) => as.map((a) => a.href));
    for (const u of ['https://jerm747.games/#/admin', 'https://jerm747.dev/#/admin', 'https://jerm747.com/admin/chart', 'https://jerm747.dev/sites/nige-hood/admin/']) {
      assert.ok(hrefs.includes(u), `missing ${u}`);
    }
  });

  await step('Websites tab shows the live site and reloads it', async () => {
    await page.click('nav button[data-page=web]');
    await page.waitForSelector('#site-frame');
    await page.waitForFunction(() => document.querySelector('#site-frame').src.startsWith('https://jerm747.games/'));
    await page.selectOption('.web-bar select', 'heavy');
    await page.waitForFunction(() => document.querySelector('#site-frame').src.startsWith('https://jerm747.dev/sites/747-heavy/'));
    const before = siteHits.length;
    await page.click('#reload-site');
    await page.waitForTimeout(300);
    assert.ok(siteHits.length > before, 'reload fetched the site again');
  });

  await step('a running deploy shows a progress bar on the Websites tab, then offers Reload', async () => {
    deployState = 'running';
    await page.evaluate(() => { location.hash = '#/site/flowtainment'; });
    await page.waitForSelector('[data-workflow="deploy-dev-site.yml"]');
    await page.click('[data-workflow="deploy-dev-site.yml"]');
    const d = calls.find((c) => c.path.endsWith('deploy-dev-site.yml/dispatches'));
    assert.equal(d.body.inputs.site, 'flowtainment');
    await page.click('nav button[data-page=web]');
    await page.waitForSelector('#deploy-bar .progress', { timeout: 15000 });
    assert.match(await page.textContent('#deploy-bar'), /50%/);
    assert.match(await page.textContent('#deploy-bar'), /Upload to GoDaddy/);
    await page.waitForSelector('#site-frame', { state: 'visible', timeout: 5000 }); // site still visible under the bar
    if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT });
    deployState = 'done';
    await page.waitForSelector('#deploy-reload', { timeout: 20000 });
    assert.match(await page.textContent('#deploy-bar'), /Deploy finished/);
    const before = siteHits.length;
    await page.click('#deploy-reload');
    await page.waitForTimeout(300);
    assert.ok(siteHits.length > before, 'Reload site reloaded the frame');
    assert.equal(await page.locator('#deploy-reload').count(), 0, 'finished deploy dismissed');
  });

  await step('after a dry run, a real run takes over the bar with live details', async () => {
    const at = (s) => new Date(Date.now() + s * 1000).toISOString();
    devSiteRuns = [{ ...run(887, 'completed', 'success'), display_title: 'Deploy jerm747.dev/sites/747-heavy (dry run)', created_at: at(-1) }];
    await page.evaluate(() => { location.hash = '#/site/heavy'; });
    await page.waitForSelector('[data-workflow="deploy-dev-site.yml"]');
    await page.click('[data-workflow="deploy-dev-site.yml"]'); // dry run (default)
    await page.waitForFunction(() => /Dry run finished/.test(document.querySelector('#deploy-bar')?.textContent || ''), null, { timeout: 15000 });
    // now a real run: untick dry run, confirm, and GitHub lists the new run a moment later
    const card = page.locator('section.action', { has: page.locator('[data-workflow="deploy-dev-site.yml"]') });
    await card.locator('input[name=dry_run]').uncheck();
    await card.locator('button.primary').click();
    await clickDialogOk();
    await page.waitForFunction(() => document.querySelector('#deploy-bar [data-kind=waiting]'), null, { timeout: 5000 });
    devSiteRuns = [{ ...run(888, 'in_progress', null), display_title: 'Deploy jerm747.dev/sites/747-heavy', created_at: at(0), run_started_at: at(0) }, devSiteRuns[0]];
    await page.waitForFunction(() => /Step 3 of 4: Upload to GoDaddy/.test(document.querySelector('#deploy-bar')?.textContent || ''), null, { timeout: 15000 });
    const text = await page.textContent('#deploy-bar');
    assert.match(text, /Deploy jerm747\.dev\/sites\/747-heavy/);
    assert.match(text, /Live/);
    assert.match(text, /50%/);
    assert.doesNotMatch(text, /Dry run finished/);
    const live = calls.filter((c) => c.path.endsWith('deploy-dev-site.yml/dispatches')).pop();
    assert.deepEqual(live.body.inputs, { site: '747-heavy', dry_run: 'false', full_upload: 'false' });
    devSiteRuns = null;
  });

  await step('GitHub-side work: a zip upload is tracked through Zip to PR, labeled GitHub, with a link', async () => {
    const at = (s) => new Date(Date.now() + s * 1000).toISOString();
    zipRuns = [{ ...run(899, 'completed', 'success'), display_title: 'old', created_at: at(-3600) }];
    await page.evaluate(() => { location.hash = '#/site/games'; });
    await page.waitForSelector('input[type=file]');
    await page.waitForTimeout(500);
    await page.locator('input[type=file]').first().setInputFiles({ name: 'games-site.zip', mimeType: 'application/zip', buffer: Buffer.alloc(2000, 1) });
    await page.click('button:has-text("Upload site zip")');
    await waitToast('Uploaded games-site.zip');
    await page.waitForSelector('#deploy-bar [data-kind=waiting][data-where=github]', { timeout: 5000 });
    assert.match(await page.textContent('#deploy-bar [data-kind=waiting]'), /Zip to pull request/);
    zipRuns = [{ ...run(900, 'in_progress', null), display_title: 'Upload games-site.zip from the admin app', created_at: at(0), run_started_at: at(0) }, zipRuns[0]];
    await page.waitForSelector('#deploy-bar [data-kind=running][data-where=github]', { timeout: 15000 });
    const item = page.locator('#deploy-bar [data-kind=running][data-where=github]');
    assert.match(await item.textContent(), /GitHub/);
    assert.match(await item.textContent(), /Step 2 of 3: Unpack each zip/);
    assert.equal(await item.locator('a').getAttribute('href'), 'https://github.com/x/runs/900');
    zipRuns[0] = { ...zipRuns[0], status: 'completed', conclusion: 'success' };
    await page.waitForFunction(() => /Pull request opened on GitHub/.test(document.querySelector('#deploy-bar')?.textContent || ''), null, { timeout: 15000 });
    zipRuns = null;
  });

  await step('header shows the installed APK version', async () => {
    assert.equal(await page.textContent('#hdr-version'), 'v0.3.10-debug');
  });

  await step('Deploys tab: app version with update, last deploy per site with file count, versions', async () => {
    devSiteRuns = [
      { ...run(950, 'completed', 'success'), display_title: 'Deploy jerm747.dev/sites/747-heavy', created_at: '2026-12-14T03:00:00Z', run_started_at: '2026-12-14T03:00:05Z' },
      { ...run(949, 'completed', 'success'), display_title: 'Deploy jerm747.dev/sites/flowtainment', created_at: '2026-12-14T02:00:00Z' },
    ];
    await page.click('nav button[data-page=deploys]');
    await page.waitForSelector('#app-version');
    assert.equal(await page.textContent('#app-version'), 'v0.3.10-debug');
    await page.waitForFunction(() => /Download v0\.3\.12/.test(document.querySelector('#main').textContent));
    const heavy = page.locator('[data-deploy-site=heavy]');
    await heavy.locator('text=3 files uploaded').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-deploy-site=flowtainment] .last-deploy a').getAttribute('href'), '#/deploys/flowtainment/949');
    await heavy.locator('text=v0.2.2 HD').waitFor();
    assert.match(await heavy.textContent(), /747 GP \(on 747 Heavy\)\s*v1\.3\.\d+/);
    assert.match(await heavy.textContent(), /Wave Run 747 \(on 747 Heavy\)\s*v0\.\d+/);
    await page.locator('[data-deploy-site=games]').locator('text=v9.9.9').first().waitFor();
    if (process.env.SHOT_DEPLOYS) await page.screenshot({ path: process.env.SHOT_DEPLOYS, fullPage: true });
  });

  await step('Deploys: history and one deploy with timestamps and its changed files', async () => {
    await page.locator('[data-deploy-site=heavy] a:has-text("History")').click();
    await page.waitForSelector('.run-list li a');
    await page.locator('.run-list li a').first().click();
    await page.waitForSelector('.file-list li');
    const files = await page.$$eval('.file-list li', (els) => els.map((e) => e.textContent));
    assert.deepEqual(files, ['games/747gp/index.html', 'games/747gp/cars/car.js', 'data/library.json']);
    assert.match(await page.textContent('#main'), /3 of 1,200 files uploaded/);
    assert.match(await page.textContent('#main'), /Started/);
    assert.match(await page.textContent('#main'), /Finished/);
    const hist = await page.evaluate(() => location.hash);
    assert.equal(hist, '#/deploys/heavy/950');
    devSiteRuns = null;
  });

  await step('Upload wizard: opens a zip of zips, places each one, asks about copies, uploads where confirmed', async () => {
    const wave = makeZip({ 'wave-run-747/index.html': '<h1>wave</h1>', 'wave-run-747/js/game.js': 'x', 'wave-run-747/js/waves.js': 'y', 'wave-run-747/assets/sea.png': 'png', 'wave-run-747/js/new-boss.js': 'z' });
    const pack = makeZip({ 'Meshy_Queue.csv': 'order,job,images\n1,Ship,Ship/ship_view1.png', 'Ship/ship_view1.png': 'png' });
    const bundle = makeZip({ 'README.txt': 'Wave Run update plus a new model pack', 'Wave Run v0.4.zip': wave, 'Ship Pack.zip': pack });
    const odd = makeZip({ 'notes/todo.txt': 'hello', 'notes/ideas.txt': 'more' });
    await page.goto(base + '#/');
    await page.click('#open-wizard');
    await page.waitForSelector('#wiz-files');
    await page.setInputFiles('#wiz-files', [
      { name: 'Friday drop.zip', mimeType: 'application/zip', buffer: Buffer.from(bundle) },
      { name: 'random.zip', mimeType: 'application/zip', buffer: Buffer.from(odd) },
    ]);
    await page.click('#wiz-look');
    await page.waitForSelector('#wiz-upload');
    const item = (n) => page.locator(`[data-wiz-item="${n}"]`);
    assert.match(await item('Friday drop.zip').textContent(), /A bundle of 2 zips/);
    const waveCard = item('Wave Run v0.4.zip');
    assert.equal((await waveCard.locator('.badge.conf').textContent()).trim(), 'Strong match');
    assert.match(await waveCard.textContent(), /Update one, or all of them\?/);
    assert.match(await waveCard.textContent(), /inside Friday drop\.zip/);
    assert.equal((await item('Ship Pack.zip').locator('.badge.conf').textContent()).trim(), 'Strong match');
    assert.match(await item('Ship Pack.zip').textContent(), /Meshy/);
    assert.equal((await item('random.zip').locator('.badge.conf').textContent()).trim(), 'No match');
    assert.equal(await page.locator('[data-wiz-select="random.zip"]').inputValue(), '');
    // choose both copies of Wave Run
    const sel = page.locator('[data-wiz-select="Wave Run v0.4.zip"]');
    const all = await sel.locator('option', { hasText: 'All copies' }).getAttribute('value');
    await sel.selectOption(all);
    await page.waitForFunction(() => document.querySelector('#wiz-upload').textContent === 'Upload 3 zips');
    const before = calls.length;
    await page.click('#wiz-upload');
    assert.match(await page.textContent('.dialog'), /Wave Run v0\.4\.zip → 747 Heavy/);
    await clickDialogOk();
    await page.waitForSelector('#wiz-done .next-steps li');
    await page.waitForFunction(() => document.querySelectorAll('#wiz-done .next-steps li').length === 3);
    const puts = calls.slice(before).filter((c) => c.method === 'PUT' && c.path.includes('/contents/')).map((c) => c.path).sort();
    assert.deepEqual(puts, [
      '/repos/jerm747-dev/Jerm747-apps/contents/inbox/waverun-games/Wave-Run-v0.4.zip',
      '/repos/jerm747-dev/Jerm747-apps/contents/inbox/waverun-heavy/Wave-Run-v0.4.zip',
      '/repos/jerm747-dev/meshy-studio/contents/inbox/Ship-Pack.zip',
    ]);
    const sent = calls.slice(before).find((c) => c.method === 'PUT' && c.path.endsWith('/inbox/Ship-Pack.zip'));
    assert.deepEqual(Buffer.from(sent.body.content, 'base64'), Buffer.from(pack));
    assert.equal(await page.locator('#wiz-done .warn').count(), 0);
    if (process.env.SHOT_WIZARD) await page.screenshot({ path: process.env.SHOT_WIZARD, fullPage: true });
  });

  await step('Activity lists every action', async () => {
    await page.goto(base + '#/activity');
    await page.waitForFunction(() => document.querySelectorAll('.run-list li .badge.success').length >= 8);
  });

  await step('no script errors', async () => {
    assert.deepEqual(errors.filter((e) => !/Failed to load resource/.test(e)), []);
  });

  console.log('e2e passed');
} finally {
  await browser.close();
  server.close();
}
