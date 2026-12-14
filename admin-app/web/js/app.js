import { createClient, GitHubError, relativeTime, safeFileName, UPLOAD_MAX_BYTES, UPLOAD_WARN_BYTES } from './github.js';
import { SITES, cleanInputs, defaultInputs, matchesPrBranch, deployTargets, stepProgress } from './sites.js';
import { deployBarModel, formatElapsed } from './deploybar.js';
import { renderSongUpload } from './songs.js';

const store = {
  get token() { return localStorage.getItem('admin.token') || ''; },
  set token(v) { v ? localStorage.setItem('admin.token', v) : localStorage.removeItem('admin.token'); },
  get meshyUrl() { return localStorage.getItem('admin.meshyUrl') || ''; },
  set meshyUrl(v) { v ? localStorage.setItem('admin.meshyUrl', v) : localStorage.removeItem('admin.meshyUrl'); },
};

let gh = createClient({ token: store.token });
let refreshTimer = null;
const main = () => document.getElementById('main');

// ---------- tiny DOM helper (text is always set with textContent, never innerHTML) ----------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v; // CSSOM, allowed by the page's CSP
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : String(kid));
  return el;
}

// replaceChildren that accepts nested arrays and skips null/false.
function put(el, ...kids) {
  el.replaceChildren(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}

export function toast(text, kind = 'info') {
  const t = h('div', { class: `toast ${kind}`, role: 'status' }, text);
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), kind === 'error' ? 9000 : 4000);
}

function confirmBox(title, body, okLabel = 'Go') {
  return new Promise((resolve) => {
    const close = (v) => { overlay.remove(); resolve(v); };
    const overlay = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'dialog' },
        h('h3', {}, title),
        h('p', {}, body),
        h('div', { class: 'row end' },
          h('button', { class: 'ghost', onclick: () => close(false) }, 'Cancel'),
          h('button', { class: 'primary', 'data-ok': '', onclick: () => close(true) }, okLabel))));
    document.body.append(overlay);
  });
}

function stateBadge(state) {
  const labels = { running: 'Running', success: 'Passed', failed: 'Failed', cancelled: 'Cancelled', other: 'Done' };
  return h('span', { class: `badge ${state}` }, labels[state] || state);
}

function link(url, text) {
  return h('a', { href: url, target: '_blank', rel: 'noopener' }, text);
}

async function guard(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); } catch (e) {
    toast(e instanceof GitHubError ? e.message : `Something went wrong: ${e.message}`, 'error');
  } finally { if (btn) btn.disabled = false; }
}

// ---------- navigation ----------
export function route() {
  clearInterval(refreshTimer);
  const hash = location.hash.replace(/^#\/?/, '');
  const [page, id] = hash.split('/');
  for (const b of document.querySelectorAll('nav button')) b.classList.toggle('active', b.dataset.page === (page || 'home'));
  if (!store.token && page !== 'settings') return renderSettings(true);
  if (page === 'site' && SITES.some((s) => s.id === id)) return renderSite(SITES.find((s) => s.id === id));
  if (page === 'activity') return renderActivity();
  if (page === 'admin') return renderAdmin();
  if (page === 'web') return renderWeb(id);
  if (page === 'settings') return renderSettings(false);
  return renderHome();
}

function renderHome() {
  put(main(), 
    h('h2', {}, 'Console'),
    h('div', { class: 'grid' }, SITES.map((s) =>
      h('a', { class: 'card site-card', href: `#/site/${s.id}`, dataset: { site: s.id } },
        h('strong', {}, s.name), h('span', { class: 'muted' }, s.subtitle),
        h('span', { class: 'latest', id: `latest-${s.id}` }, '')))),
  );
  for (const s of SITES) loadLatest(s);
}

async function loadLatest(site) {
  const first = site.actions[0];
  try {
    const runs = await gh.runs(site.repo, first.workflow, 1);
    const el = document.getElementById(`latest-${site.id}`);
    if (el && runs[0]) put(el, stateBadge(runs[0].state), ` ${first.label.replace(/^Deploy |^Run /, '')}: ${relativeTime(runs[0].created)}`);
  } catch { /* the card still works without it */ }
}

// ---------- one site ----------
function renderSite(site) {
  const runsBox = h('div', { class: 'runs', id: 'runs' }, h('p', { class: 'muted' }, 'Loading runs...'));
  const prBox = h('div', { id: 'prs' });
  const statusBox = site.statusFile ? h('pre', { class: 'status-file', id: 'status-file' }, 'Loading...') : null;

  put(main(), 
    h('div', { class: 'row' }, h('a', { href: '#/', class: 'back' }, '‹ Console'), site.url ? link(site.url, 'Open site ↗') : null),
    h('h2', {}, site.name),
    h('p', { class: 'muted' }, `${site.subtitle} · ${site.repo}`),
    (site.uploads || []).map((u) => uploadCard(site, u)),
    site.songUpload ? renderSongUpload(site, gh, { h, toast, guard, confirmBox, fileToBase64, onUploaded: () => setTimeout(() => loadRuns(site), 5000) }) : null,
    site.id === 'meshy' ? meshyPcCard() : null,
    site.prBranches ? h('section', { class: 'card' }, h('h3', {}, 'Waiting to merge'), prBox) : null,
    [...site.actions, ...(site.extraActions || [])].map((a) => actionCard(site, a)),
    statusBox ? h('section', { class: 'card' }, h('h3', {}, site.statusFile), statusBox) : null,
    h('section', { class: 'card' }, h('div', { class: 'row' }, h('h3', {}, 'Recent runs'),
      h('button', { class: 'ghost small', onclick: () => loadRuns(site) }, 'Refresh')), runsBox),
  );
  loadRuns(site);
  if (site.prBranches) loadPrs(site);
  if (statusBox) gh.readFile(site.repo, site.statusFile).then((t) => { statusBox.textContent = t; })
    .catch((e) => { statusBox.textContent = e.message; });
}

function uploadCard(site, cfg) {
  const input = h('input', { type: 'file', accept: cfg.accept, 'aria-label': cfg.label });
  const btn = h('button', { class: 'primary' }, cfg.label);
  const note = h('p', { class: 'muted small' }, cfg.note ? `${cfg.note} ` : '', `Commits the file to ${cfg.path}/ on main in ${site.repo}. The repo's workflow takes it from there.`);
  btn.addEventListener('click', () => guard(btn, async () => {
    const file = input.files && input.files[0];
    if (!file) return toast('Pick a file first.', 'error');
    if (file.size > UPLOAD_MAX_BYTES) return toast(`That file is ${(file.size / 1048576).toFixed(0)} MB. The limit here is ${UPLOAD_MAX_BYTES / 1048576} MB; use a download link instead.`, 'error');
    if (file.size > UPLOAD_WARN_BYTES && !(await confirmBox('Large file', `This is ${(file.size / 1048576).toFixed(0)} MB and may take a while on mobile data.`, 'Upload'))) return;
    const name = safeFileName(file.name);
    btn.textContent = 'Uploading...';
    const b64 = await fileToBase64(file);
    const res = await gh.putFile(site.repo, `${cfg.path}/${name}`, b64, `Upload ${name} from the admin app`);
    toast(`Uploaded ${name}.`, 'success');
    input.value = '';
    setTimeout(() => { loadRuns(site); if (site.prBranches) loadPrs(site); }, 4000);
    return res;
  }).finally(() => { btn.textContent = cfg.label; }));
  return h('section', { class: 'card' }, h('h3', {}, cfg.label), input, btn, note);
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(r.error || new Error('Could not read the file'));
    r.readAsDataURL(file);
  });
}

function actionCard(site, action) {
  const repo = action.repo || site.repo;
  const values = defaultInputs(action);
  const fields = (action.inputs || []).map((i) => {
    if (i.type === 'boolean') {
      const cb = h('input', { type: 'checkbox', name: i.name, checked: !!values[i.name], onchange: (e) => { values[i.name] = e.target.checked; } });
      return h('label', { class: 'check' }, cb, i.label);
    }
    if (i.type === 'choice') {
      const sel = h('select', { name: i.name, onchange: (e) => { values[i.name] = e.target.value; } },
        i.options.map((o) => h('option', { value: o, selected: o === values[i.name] }, o)));
      return h('label', {}, i.label, sel);
    }
    return h('label', {}, i.label, h('input', { type: 'text', name: i.name, value: values[i.name], oninput: (e) => { values[i.name] = e.target.value; } }));
  });
  const btn = h('button', { class: 'primary', dataset: { workflow: action.workflow } }, action.label);
  btn.addEventListener('click', () => guard(btn, async () => {
    const inputs = cleanInputs(action, values);
    const live = 'dry_run' in inputs ? inputs.dry_run === false : /deploy|meshy/i.test(action.workflow);
    if (live && !(await confirmBox(action.label, `This is a real run (not a dry run) on ${repo}. Continue?`, 'Run it'))) return;
    await gh.dispatch(repo, action.workflow, inputs);
    toast(`Started ${action.label}. It shows below in a few seconds.`, 'success');
    setTimeout(() => loadRuns(site), 3500);
    if (action.deploy) noteDeployStarted(action.label, repo, action.workflow);
  }));
  return h('section', { class: 'card action' }, h('h3', {}, action.label), fields, btn,
    h('p', { class: 'muted small' }, `${repo} · ${action.workflow}`));
}

async function loadRuns(site) {
  const box = document.getElementById('runs');
  if (!box) return;
  const targets = [
    ...[...site.actions, ...(site.extraActions || [])].map((a) => ({ repo: a.repo || site.repo, workflow: a.workflow, label: a.label })),
    ...(site.watch || []).map((w) => ({ repo: site.repo, workflow: w, label: w.replace(/\.ya?ml$/, '') })),
  ];
  const seen = new Set();
  const unique = targets.filter((t) => { const k = t.repo + t.workflow; if (seen.has(k)) return false; seen.add(k); return true; });
  const results = await Promise.all(unique.map(async (t) => {
    try { return (await gh.runs(t.repo, t.workflow, 5)).map((r) => ({ ...r, label: t.label })); } catch (e) {
      return [{ error: e.message, label: t.label }];
    }
  }));
  const rows = results.flat();
  const ok = rows.filter((r) => !r.error).sort((a, b) => b.created.localeCompare(a.created)).slice(0, 12);
  const errs = rows.filter((r) => r.error);
  put(box, 
    ok.length ? h('ul', { class: 'run-list' }, ok.map((r) => h('li', {},
      stateBadge(r.state), ' ', link(r.url, r.label), h('span', { class: 'muted small' }, ` ${r.event} · ${relativeTime(r.created)}`)))) :
      h('p', { class: 'muted' }, 'No runs yet.'),
    errs.map((e) => h('p', { class: 'muted small warn' }, `${e.label}: ${e.error}`)),
  );
  clearInterval(refreshTimer);
  if (ok.some((r) => r.state === 'running')) refreshTimer = setInterval(() => loadRuns(site), 15000);
}

async function loadPrs(site) {
  const box = document.getElementById('prs');
  if (!box) return;
  try {
    const prs = (await gh.pulls(site.repo)).filter((p) => matchesPrBranch(site, p.branch));
    put(box, prs.length ? h('ul', { class: 'run-list' }, prs.map((p) => {
      const btn = h('button', { class: 'small', dataset: { pr: p.number } }, 'Merge');
      btn.addEventListener('click', () => guard(btn, async () => {
        if (!(await confirmBox(`Merge #${p.number}?`, p.title, 'Merge'))) return;
        await gh.merge(site.repo, p.number);
        toast(`Merged #${p.number}. Deploy when you're ready.`, 'success');
        loadPrs(site);
      }));
      return h('li', {}, link(p.url, `#${p.number} ${p.title}`), ' ', btn);
    })) : h('p', { class: 'muted' }, 'Nothing waiting.'));
  } catch (e) { put(box, h('p', { class: 'muted warn' }, e.message)); }
}

function meshyPcCard() {
  const url = store.meshyUrl;
  return h('section', { class: 'card' }, h('h3', {}, 'Meshy Studio on your PC'),
    url ? link(url, 'Open Meshy Studio ↗') : h('p', { class: 'muted small' }, 'Add its address in Settings once the PC is reachable from your phone (see the README).'));
}

// ---------- activity: latest run of every workflow ----------
async function renderActivity() {
  const box = h('ul', { class: 'run-list' }, h('li', { class: 'muted' }, 'Loading...'));
  put(main(), h('h2', {}, 'Activity'), h('section', { class: 'card' }, box));
  const items = [];
  for (const s of SITES) for (const a of [...s.actions, ...(s.extraActions || [])]) items.push({ site: s, repo: a.repo || s.repo, a });
  const rows = await Promise.all(items.map(async ({ site, repo, a }) => {
    try { const [r] = await gh.runs(repo, a.workflow, 1); return { site, a, r }; } catch (e) { return { site, a, err: e.message }; }
  }));
  put(box, ...rows.map(({ site, a, r, err }) => h('li', {},
    r ? stateBadge(r.state) : h('span', { class: 'badge other' }, err ? 'N/A' : 'Never'), ' ',
    h('strong', {}, site.name), ` ${a.label} `,
    r ? link(r.url, relativeTime(r.created)) : h('span', { class: 'muted small' }, err ? err : ''))));
}


// ---------- admin pages: each site's own admin, opened in the phone's browser ----------
function renderAdmin() {
  put(main(), h('h2', {}, 'Admin'),
    h('p', { class: 'muted small' }, 'These open in your browser, so your saved sign-ins work there.'),
    SITES.filter((s) => s.admin && s.admin.length).map((s) => h('section', { class: 'card' },
      h('h3', {}, s.name),
      h('ul', { class: 'link-list' }, s.admin.map((a) => h('li', {}, link(a.url, `${a.label} ↗`)))))));
}

// ---------- websites: the live sites inside the app, with reload ----------
let webSite = null;
function renderWeb(id) {
  const sites = SITES.filter((s) => s.url);
  webSite = sites.find((s) => s.id === id) || webSite || sites[0];
  const frame = h('iframe', { id: 'site-frame', src: bust(webSite.url), title: webSite.name, referrerpolicy: 'no-referrer' });
  const picker = h('select', { 'aria-label': 'Website', onchange: (e) => { location.hash = `#/web/${e.target.value}`; } },
    sites.map((s) => h('option', { value: s.id, selected: s === webSite }, s.name)));
  put(main(),
    h('div', { class: 'row web-bar' }, picker,
      h('button', { class: 'small', id: 'reload-site', onclick: () => reloadSite() }, 'Reload'),
      link(webSite.url, 'Browser ↗')),
    h('div', { class: 'frame-wrap' }, frame));
}

// Adds a throwaway query so a reload after a deploy skips the browser cache.
export function bust(url, now = Date.now()) {
  const u = new URL(url);
  u.searchParams.set('_r', String(now));
  return u.toString();
}

function reloadSite() {
  const f = document.getElementById('site-frame');
  if (f && webSite) f.src = bust(webSite.url);
}

// ---------- deploy progress bar, shown on every tab ----------
// Always shows the newest deploy: a start from this app shows at once, then follows the run GitHub
// creates for it, step by step, until it finishes. A newer run replaces whatever was shown.
let deployTimer = null;
let barState = { pending: [], watched: new Set() };
let barItems = [];
let barDismissed = null;
let lastRuns = []; // runs seen in the last poll, so a new start isn't matched to an older run

export function noteDeployStarted(label, repo, workflow) {
  const known = lastRuns.filter((r) => r.repo === repo && r.workflow === workflow).map((r) => r.id);
  barState.pending.push({ label, repo, workflow, since: Date.now(), known });
  barDismissed = null;
  pollDeploys();
}

export async function pollDeploys() {
  clearTimeout(deployTimer);
  if (!store.token) return;
  const found = await Promise.all(deployTargets().map(async (t) => {
    try { return (await gh.runs(t.repo, t.workflow, 3)).map((r) => ({ ...r, repo: t.repo, workflow: t.workflow })); } catch { return []; }
  }));
  const runs = found.flat();
  lastRuns = runs;
  const progress = new Map();
  await Promise.all(runs.filter((r) => r.state === 'running').map(async (r) => {
    try {
      const jobs = await gh.request('GET', `/repos/${r.repo}/actions/runs/${r.id}/jobs`, { what: 'read deploy progress' });
      progress.set(r.id, stepProgress(jobs.jobs));
    } catch { /* keep the bar without percentages */ }
  }));
  const model = deployBarModel({ runs, progress, pending: barState.pending, watched: barState.watched });
  barState = { pending: model.pending, watched: model.watched };
  if (model.items.length) barItems = model.items;
  else if (barItems.some((i) => i.kind !== 'finished')) barItems = [];
  drawBar();
  const busy = barItems.some((i) => i.kind === 'running' || i.kind === 'waiting');
  deployTimer = setTimeout(pollDeploys, busy ? 5000 : 30000);
}

function drawBar() {
  const bar = document.getElementById('deploy-bar');
  if (!bar) return;
  const items = barItems.filter((i) => !(i.kind === 'finished' && barDismissed === i.id));
  if (!items.length) { bar.hidden = true; put(bar); return; }
  put(bar, items.map((i) => {
    if (i.kind === 'finished') {
      const ok = i.state === 'success';
      return h('div', { class: `deploy-item done ${ok ? 'ok' : 'bad'}` },
        h('div', { class: 'row' }, h('strong', {}, i.text),
          h('button', { class: 'small', id: 'deploy-reload', onclick: () => { if (ok && !i.dryRun) reloadSite(); barDismissed = i.id; drawBar(); } }, ok && !i.dryRun ? 'Reload site' : 'OK')),
        h('div', { class: 'small' }, stateBadge(i.state), ' ', link(i.url, i.title)));
    }
    if (i.kind === 'missing') return h('div', { class: 'deploy-item done bad' }, h('strong', {}, i.title), h('div', { class: 'small' }, i.text));
    return h('div', { class: 'deploy-item', dataset: { kind: i.kind } },
      h('div', { class: 'row' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }),
        h('strong', {}, i.title), i.dryRun ? h('span', { class: 'badge other' }, 'Dry run') : h('span', { class: 'badge running' }, 'Live'),
        i.url ? link(i.url, i.kind === 'running' ? `${i.percent}%` : 'Open') : h('span', { class: 'muted small' }, '')),
      h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(i.percent || 0) },
        h('div', { style: `width:${Math.max(4, i.percent || 0)}%` })),
      h('span', { class: 'muted small' }, `${i.text} · ${formatElapsed(i.elapsed)}`));
  }));
  bar.hidden = false;
}

// ---------- settings ----------
function renderSettings(firstRun) {
  const tok = h('input', { type: 'password', id: 'token', autocomplete: 'off', placeholder: 'github_pat_...', value: store.token });
  const mesh = h('input', { type: 'url', id: 'meshy-url', placeholder: 'http://your-pc:8080/Meshy-Studio/', value: store.meshyUrl });
  const who = h('p', { class: 'muted', id: 'who' });
  const save = h('button', { class: 'primary', id: 'save' }, 'Save and check');
  save.addEventListener('click', () => guard(save, async () => {
    store.token = tok.value.trim();
    store.meshyUrl = mesh.value.trim();
    gh = createClient({ token: store.token });
    if (!store.token) return toast('Token removed from this device.');
    const me = await gh.whoami();
    who.textContent = `Signed in as ${me.login}.`;
    toast(`Token works for ${me.login}.`, 'success');
    pollDeploys();
    if (firstRun) location.hash = '#/';
  }));
  put(main(), 
    h('h2', {}, firstRun ? 'Set up' : 'Settings'),
    h('section', { class: 'card' },
      h('h3', {}, 'GitHub token'),
      h('p', { class: 'small' }, 'Make a fine-grained token at github.com → Settings → Developer settings → Fine-grained tokens. Repository access: Jerm747-apps, jerm747-player, meshy-studio. Permissions: Actions read and write, Contents read and write, Pull requests read and write. It is stored only on this device.'),
      tok,
      h('h3', {}, 'Meshy Studio address (optional)'),
      mesh,
      save, who),
    h('p', { class: 'muted small' }, '747 Hover Deck · same code runs in the APK and in a browser.'),
  );
}

export function start() {
  window.addEventListener('hashchange', route);
  for (const b of document.querySelectorAll('nav button')) b.addEventListener('click', () => { location.hash = `#/${b.dataset.page === 'home' ? '' : b.dataset.page}`; });
  route();
  pollDeploys();
}

if (typeof window !== 'undefined' && !window.__ADMIN_NO_AUTOSTART__) start();
