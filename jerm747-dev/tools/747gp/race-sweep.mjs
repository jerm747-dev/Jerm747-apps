// Load every track in race.html (arcade + time trial) in headless Chrome and report any that fail.
// Serve the games folder first:  (cd jerm747-dev/public/sites/747-heavy/games && python3 -m http.server 8747)
// Then:  node race-sweep.mjs [tracks=all] [modes=arcade,time-trial]
// Needs playwright (PLAYWRIGHT=/path/to/playwright/index.mjs) and Chrome (CHROME=/usr/bin/google-chrome).
// Classic WebGL only: the WebGPU build comes from cdn.jsdelivr. The race start is slow under swiftshader,
// so the check calls __gp.green() and __gp.step() instead of waiting for the lights.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const ALL = 'test,coatl_canyon,nordschleife,monticello,brno,interlagos,suzuka,vir,watkins_glen,daytona,atlanta,charlotte,test_dirt,coatl_dirt,piedmont_dirt';
const tracks = (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : ALL).split(',');
const modes = (process.argv[3] || 'arcade,time-trial').split(',');
const base = process.env.BASE || 'http://localhost:8747/747gp/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const track of tracks) for (const mode of modes) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('heavy-gp747renderer', 'webgl'); } catch (_) {} });
  await ctx.route(/cdn\.jsdelivr/, r => r.abort());
  const p = await ctx.newPage(), errs = new Set();
  p.on('pageerror', e => errs.add(e.message.slice(0, 160)));
  p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.add(r.status() + ' ' + r.url()); });
  await p.goto(`${base}race.html?track=${track}&mode=${mode}&transmission=automatic&opp=3`, { timeout: 120000 }).catch(e => errs.add(e.message));
  let state = 'timed out';
  for (let i = 0; i < 120; i++) {
    await p.waitForTimeout(1000);
    const s = await p.evaluate(() => ({ ok: !!(window.__gp && window.__gp.T.length),
      fail: getComputedStyle(document.getElementById('err')).display !== 'none' && document.getElementById('errWhy').textContent })).catch(() => ({}));
    if (s.fail !== false && s.fail !== undefined) { state = 'error card: ' + s.fail; break; }
    if (s.ok) { state = 'ok'; break; }
  }
  if (state === 'ok') await p.evaluate(() => { const g = window.__gp; g.green(); g.input.gas = true; for (let i = 0; i < 120; i++) g.step(1 / 60); })
    .catch(e => { state = 'drive failed: ' + e.message.slice(0, 120); });
  if (state !== 'ok' || errs.size) bad++;
  console.log(`${state === 'ok' && !errs.size ? 'OK  ' : 'FAIL'} ${track} ${mode} ${state}${errs.size ? ' | ' + [...errs].join(' | ') : ''}`);
  await ctx.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
