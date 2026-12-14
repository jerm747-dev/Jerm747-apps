import { createClient, GitHubError, relativeTime, safeFileName, UPLOAD_MAX_BYTES, UPLOAD_WARN_BYTES } from './github.js';
import { SITES, cleanInputs, defaultInputs, matchesPrBranch, trackTargets, uploadWorkflow, stepProgress, zipTargets } from './sites.js';
import { deployBarModel, formatElapsed } from './deploybar.js';
import { deployNotices, readVersions, apkVersion, releaseVersion, isNewer } from './deploys.js';
import { openZip } from './zipread.js';
import { suggest, scoreTarget, confidence, clashes, nextStep, cleanFiles } from './wizard-match.js';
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
  if (page === 'wizard') return renderWizard();
  if (page === 'deploys' && id) return renderDeployHistory(SITES.find((x) => x.id === id), hash.split('/')[2]);
  if (page === 'deploys') return renderDeploys();
  if (page === 'web') return renderWeb(id);
  if (page === 'settings') return renderSettings(false);
  return renderHome();
}

function renderHome() {
  put(main(), 
    h('h2', {}, 'Console'),
    h('a', { class: 'card wizard-card', href: '#/wizard', id: 'open-wizard' },
      h('strong', {}, 'Upload wizard'), h('span', { class: 'muted small' }, 'Pick one or more zips. It looks inside, works out where each one goes, asks about anything unclear, then uploads and tells you the next step.')),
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
    (site.uploads || []).filter((u) => !u.hidden).map((u) => uploadCard(site, u)),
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

// Commits one file to an upload folder, with the activity bar showing the upload and then the
// workflow that picks it up. Shared by the site pages and the upload wizard.
export async function uploadToInbox(site, cfg, name, b64) {
  const upId = `${Date.now()}-${name}-${Math.random()}`;
  uploadsInFlight.set(upId, { name, repo: site.repo, percent: 0 });
  drawBar();
  let res;
  try {
    res = await gh.putFile(site.repo, `${cfg.path}/${name}`, b64, `Upload ${name} from the admin app`, 'main', {
      onProgress: (f) => { const u = uploadsInFlight.get(upId); if (u) { u.percent = Math.round(f * 100); drawBar(); } },
    });
  } finally {
    uploadsInFlight.delete(upId);
    drawBar();
  }
  toast(`Uploaded ${name}.`, 'success');
  const wf = uploadWorkflow(site, cfg);
  const t = trackTargets().find((x) => x.repo === site.repo && x.workflow === wf);
  noteStarted(t ? t.label : wf, site.repo, wf);
  return res;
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
    const res = await uploadToInbox(site, cfg, name, b64);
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
    noteStarted(action.label, repo, action.workflow);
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
  loadActivity(box);
}

async function loadActivity(box) {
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

// ---------- deploys: last deploy per site, versions, and the files each deploy sent ----------
const APP_REPO = 'jerm747-dev/Jerm747-apps';
const RELEASE_TAG = 'hover-deck-latest';
export const APK_URL = `https://github.com/${APP_REPO}/releases/download/${RELEASE_TAG}/747-Hover-Deck.apk`;

function deployActionOf(site) {
  return [...site.actions, ...(site.extraActions || [])].find((a) => a.deploy);
}

// Runs of a site's deploy workflow; a shared workflow (Deploy websites) is filtered by run name.
async function siteDeployRuns(site, n = 10) {
  const a = deployActionOf(site);
  const repo = a.repo || site.repo;
  const runs = await gh.runs(repo, a.workflow, n * 2);
  const want = Object.values(a.fixed || {});
  const others = SITES.flatMap((s) => [...s.actions, ...(s.extraActions || [])])
    .filter((x) => x.deploy && x.workflow === a.workflow && x !== a).flatMap((x) => Object.values(x.fixed || {}));
  return runs.filter((r) => !want.length || want.some((v) => (r.title || '').includes(v)) || !others.some((v) => (r.title || '').includes(v)))
    .slice(0, n).map((r) => ({ ...r, repo }));
}

async function deployFiles(site, run) {
  const a = deployActionOf(site);
  const want = Object.values(a.fixed || {});
  const jobs = await gh.jobs(run.repo, run.id);
  const mine = jobs.filter((j) => !want.length || want.some((v) => (j.name || '').includes(v)) || jobs.length === 1);
  const out = [];
  for (const j of mine.length ? mine : jobs) {
    try { for (const n of deployNotices(await gh.annotations(run.repo, j.id))) out.push({ job: j.name, ...n }); } catch { /* older runs have none */ }
  }
  return { jobs, files: out };
}

function when(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} (${relativeTime(iso)})`;
}

function liveTag(r) {
  return /dry run/i.test(r.title || '') ? h('span', { class: 'badge other' }, 'Dry run') : h('span', { class: 'badge running' }, 'Live');
}

async function loadVersions(site, box) {
  const rows = [];
  for (const v of site.versions || []) {
    try { rows.push(...readVersions(v, await gh.readFile(site.repo, v.path))); } catch { rows.push({ label: v.label, version: '', date: '' }); }
  }
  put(box, rows.map((r) => h('div', { class: 'kv' }, h('span', { class: 'muted' }, r.label), h('strong', {}, r.version ? `v${r.version.replace(/^v/, '')}` : '—'),
    r.date ? h('span', { class: 'muted small' }, r.date) : null)));
}

function appVersionCard() {
  const mine = apkVersion(navigator.userAgent);
  const latest = h('span', { class: 'muted' }, '...');
  const note = h('div', {});
  gh.releaseByTag(APP_REPO, RELEASE_TAG).then((rel) => {
    const v = releaseVersion(rel.name) || releaseVersion(rel.body);
    put(latest, v ? `v${v}` : 'unknown');
    if (mine && v && isNewer(mine, v)) put(note, h('p', {}, h('span', { class: 'badge running' }, 'Update'), ' ', link(APK_URL, `Download v${v} ↗`)));
    else if (mine) put(note, h('p', { class: 'muted small' }, 'You have the newest build.'));
    else put(note, h('p', { class: 'small' }, link(APK_URL, 'Download the APK ↗')));
  }).catch(() => put(latest, 'unknown'));
  return h('section', { class: 'card' }, h('h3', {}, '747 Hover Deck'),
    h('div', { class: 'kv' }, h('span', { class: 'muted' }, 'This app'), h('strong', { id: 'app-version' }, mine ? `v${mine}` : 'web version')),
    h('div', { class: 'kv' }, h('span', { class: 'muted' }, 'Newest build'), latest), note);
}

function renderDeploys() {
  const cards = SITES.filter((s) => deployActionOf(s) || (s.versions || []).length).map((site) => {
    const last = h('div', { class: 'last-deploy' }, h('span', { class: 'muted small' }, deployActionOf(site) ? 'Loading last deploy...' : 'No deploy button for this site.'));
    const vers = h('div', { class: 'versions' });
    const card = h('section', { class: 'card', dataset: { deploySite: site.id } },
      h('div', { class: 'row' }, h('h3', {}, site.name), deployActionOf(site) ? h('a', { href: `#/deploys/${site.id}` }, 'History ›') : null),
      last, (site.versions || []).length ? vers : null);
    if (deployActionOf(site)) {
      siteDeployRuns(site, 1).then(async ([r]) => {
        if (!r) return put(last, h('span', { class: 'muted small' }, 'Never deployed from GitHub yet.'));
        put(last, h('div', { class: 'row start' }, stateBadge(r.state), liveTag(r), h('a', { href: `#/deploys/${site.id}/${r.id}` }, when(r.started || r.created))));
        try {
          const { files } = await deployFiles(site, r);
          const n = files.reduce((t, f) => t + f.count, 0);
          if (files.length) last.append(h('div', { class: 'small muted' }, `${n.toLocaleString()} file${n === 1 ? '' : 's'} ${files.every((f) => f.dry) ? 'would be uploaded' : 'uploaded'}`));
        } catch { /* counts are a bonus */ }
      }).catch((e) => put(last, h('span', { class: 'muted small warn' }, e.message)));
    }
    if ((site.versions || []).length) loadVersions(site, vers);
    return card;
  });
  const act = h('ul', { class: 'run-list' }, h('li', { class: 'muted' }, 'Loading...'));
  put(main(), h('h2', {}, 'Deploys'), appVersionCard(), cards,
    h('section', { class: 'card' }, h('h3', {}, 'Every button, latest run'), act));
  loadActivity(act);
}

async function renderDeployHistory(site, runId) {
  if (!site || !deployActionOf(site)) return renderDeploys();
  const box = h('div', {}, h('p', { class: 'muted' }, 'Loading...'));
  put(main(), h('a', { href: runId ? `#/deploys/${site.id}` : '#/deploys', class: 'back' }, runId ? `‹ ${site.name} deploys` : '‹ Deploys'),
    h('h2', {}, runId ? `${site.name} deploy` : `${site.name} deploys`), box);
  try {
    if (!runId) {
      const runs = await siteDeployRuns(site, 15);
      return put(box, runs.length ? h('ul', { class: 'run-list' }, runs.map((r) => h('li', {},
        h('a', { href: `#/deploys/${site.id}/${r.id}`, class: 'row start plain' }, stateBadge(r.state), liveTag(r), h('span', {}, when(r.started || r.created))))))
        : h('p', { class: 'muted' }, 'No deploys yet.'));
    }
    const runs = await siteDeployRuns(site, 30);
    const r = runs.find((x) => String(x.id) === String(runId)) || { id: runId, repo: deployActionOf(site).repo || site.repo, title: 'Deploy', state: 'other' };
    const { jobs, files } = await deployFiles(site, r);
    const started = r.started || r.created;
    const ended = jobs.map((j) => j.completed_at).filter(Boolean).sort().pop();
    const secs = started && ended ? Math.round((Date.parse(ended) - Date.parse(started)) / 1000) : null;
    put(box,
      h('section', { class: 'card' },
        h('div', { class: 'row start' }, stateBadge(r.state), liveTag(r), h('strong', {}, r.title)),
        h('div', { class: 'kv' }, h('span', { class: 'muted' }, 'Started'), h('span', {}, when(started))),
        ended ? h('div', { class: 'kv' }, h('span', { class: 'muted' }, 'Finished'), h('span', {}, `${when(ended)}${secs !== null ? ` · took ${formatElapsed(secs * 1000)}` : ''}`)) : null,
        r.url ? link(r.url, 'Open on GitHub ↗') : null),
      files.length ? files.map((f) => h('section', { class: 'card deploy-files' },
        h('h3', {}, `${f.count.toLocaleString()} of ${f.total.toLocaleString()} files ${f.dry ? 'would be uploaded (dry run)' : 'uploaded'}`),
        files.length > 1 ? h('p', { class: 'muted small' }, f.job) : null,
        f.count === 0 ? h('p', { class: 'muted' }, 'Nothing had changed since the last deploy.') :
          h('ul', { class: 'file-list' }, f.files.map((p) => h('li', {}, p)), f.more ? h('li', { class: 'muted' }, `... and ${f.more} more`) : null)))
        : h('p', { class: 'muted small' }, 'This run has no file list. Deploys made before the file list was added (or that failed early) don’t have one.'));
  } catch (e) { put(box, h('p', { class: 'warn' }, e.message)); }
}


// ---------- upload wizard: pick zips, it works out where they go ----------
let wizTrees = new Map(); // `${repo}|${dest}` -> Set of paths (cached for this session)

function u8ToBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

async function loadTrees(targets, say) {
  const byLen = [...targets].filter((t) => t.dest !== null && t.dest !== undefined).sort((a, b) => a.dest.length - b.dest.length);
  for (const t of byLen) {
    const key = `${t.repo}|${t.dest}`;
    if (wizTrees.has(key)) continue;
    // Reuse an already-loaded parent folder from the same repo instead of asking GitHub again.
    const parent = [...wizTrees.entries()].find(([k, v]) => {
      const [repo, d] = k.split('|');
      return repo === t.repo && v.complete && (d === '' || t.dest.startsWith(d + '/'));
    });
    if (parent) {
      const [k, v] = parent;
      const d = k.split('|')[1];
      const prefix = d ? t.dest.slice(d.length + 1) + '/' : t.dest + '/';
      const sub = new Set([...v.set].filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length)));
      wizTrees.set(key, { set: sub, complete: true });
      continue;
    }
    say(`Comparing with ${t.repo.split('/')[1]}/${t.dest || ''}...`);
    try {
      const tr = await gh.tree(t.repo, t.dest);
      wizTrees.set(key, { set: new Set(tr.files), complete: !tr.truncated });
    } catch { wizTrees.set(key, { set: null, complete: false }); }
  }
  return targets.map((t) => ({ ...t, tree: t.dest === null || t.dest === undefined ? null : (wizTrees.get(`${t.repo}|${t.dest}`) || {}).set || null }));
}

const CONF_LABEL = { high: 'Strong match', medium: 'Likely', low: 'Weak match', none: 'No match' };

function renderWizard() {
  const input = h('input', { type: 'file', accept: '.zip,application/zip', multiple: true, id: 'wiz-files', 'aria-label': 'Zips' });
  const look = h('button', { class: 'primary', id: 'wiz-look' }, 'Look inside');
  const status = h('p', { class: 'muted small', id: 'wiz-status' });
  const out = h('div', { id: 'wiz-out' });
  put(main(), h('a', { href: '#/', class: 'back' }, '‹ Console'), h('h2', {}, 'Upload wizard'),
    h('section', { class: 'card' },
      h('p', { class: 'small' }, 'Pick one or more zips, including a zip of zips. The wizard reads what’s inside, compares the folders and file names with your repos, and suggests where each one goes. Nothing is uploaded until you confirm.'),
      input, look, status),
    out);
  look.addEventListener('click', () => guard(look, async () => {
    const picked = [...(input.files || [])];
    if (!picked.length) return toast('Pick at least one zip.', 'error');
    const say = (t) => { status.textContent = t; };
    let items = [];
    for (const f of picked) {
      say(`Reading ${f.name}...`);
      try { items.push(...await openZip(f.name, new Uint8Array(await f.arrayBuffer()))); } catch (e) { items.push({ name: f.name, error: e.message }); }
    }
    const targets = await loadTrees(zipTargets(), say);
    say(`Looked inside ${items.length} zip${items.length === 1 ? '' : 's'}.`);
    renderPlan(out, items, targets);
  }));
}

function renderPlan(out, items, targets) {
  const plan = [];
  const cards = items.map((it, idx) => {
    if (it.error) return h('section', { class: 'card wiz-item bad' }, h('h3', {}, it.name), h('p', { class: 'warn' }, `Couldn’t read it: ${it.error}`));
    if (it.bundle) {
      return h('section', { class: 'card wiz-item', dataset: { wizItem: it.name } }, h('h3', {}, it.name),
        h('p', { class: 'muted small' }, `A bundle of ${it.inner.length} zip${it.inner.length === 1 ? '' : 's'}. Each one is listed below on its own.`),
        it.readme ? h('details', { open: true }, h('summary', {}, 'Notes in the bundle'), h('pre', { class: 'status-file' }, it.readme.slice(0, 2000))) : null);
    }
    const res = suggest(it, targets);
    const entry = { name: it.name, item: it, targetIds: [], res };
    plan.push(entry);
    const tooBig = it.size > UPLOAD_MAX_BYTES;
    const sel = h('select', { 'aria-label': `Where ${it.name} goes`, dataset: { wizSelect: it.name } });
    const opts = [];
    if (res.copies.length) opts.push({ value: [res.best, ...res.copies].map((r) => r.target.id).join(','), text: `All copies: ${[res.best, ...res.copies].map((r) => r.target.label).join(' + ')}` });
    for (const r of res.ranked) opts.push({ value: r.target.id, text: `${r.target.label}${r.score > 0 ? ` (${Math.max(0, Math.min(100, r.score))})` : ''}` });
    opts.push({ value: '', text: 'Skip this zip' });
    const initial = tooBig || res.confidence === 'none' ? '' : res.best.target.id;
    for (const o of opts) sel.append(h('option', { value: o.value, selected: o.value === initial }, o.text));
    const why = h('ul', { class: 'small why' });
    const next = h('p', { class: 'small next' });
    const update = () => {
      entry.targetIds = sel.value ? sel.value.split(',') : [];
      const first = targets.find((t) => t.id === entry.targetIds[0]);
      if (!first) { put(why); put(next, h('span', { class: 'muted' }, 'Skipped. Nothing will be uploaded.')); }
      else {
        const sc = scoreTarget(it, first);
        put(why, sc.reasons.length ? sc.reasons.map((r) => h('li', {}, r)) : h('li', { class: 'muted' }, 'No direct evidence; you picked this one.'));
        put(next, h('strong', {}, 'Next: '), nextStep(first), ' ',
          ...entry.targetIds.map((id) => { const t = targets.find((x) => x.id === id); return h('span', { class: 'muted' }, `→ ${t.repo.split('/')[1]}/${t.inbox}/`); }));
      }
      drawClashes();
    };
    sel.addEventListener('change', update);
    const card = h('section', { class: `card wiz-item conf-${res.confidence}`, dataset: { wizItem: it.name } },
      h('div', { class: 'row' }, h('h3', {}, it.name), h('span', { class: `badge conf ${res.confidence}` }, CONF_LABEL[res.confidence])),
      h('p', { class: 'muted small' }, `${(it.size / 1048576).toFixed(1)} MB · ${it.files.length} files${it.from ? ` · inside ${it.from}` : ''}`),
      tooBig ? h('p', { class: 'warn' }, `Too big for the app (limit ${UPLOAD_MAX_BYTES / 1048576} MB). Upload it from a computer instead.`) : null,
      res.questions.length ? h('ul', { class: 'questions' }, res.questions.map((q) => h('li', {}, q))) : null,
      h('label', {}, 'Send it to', sel), why, next,
      it.readme ? h('details', {}, h('summary', {}, 'README in this zip'), h('pre', { class: 'status-file' }, it.readme.slice(0, 2000))) : null);
    if (tooBig) sel.disabled = true;
    setTimeout(update, 0);
    return card;
  });
  const clashBox = h('div', { id: 'wiz-clashes' });
  const go = h('button', { class: 'primary', id: 'wiz-upload' }, 'Upload');
  const done = h('div', { id: 'wiz-done' });
  function drawClashes() {
    const c = clashes(plan.filter((p) => p.targetIds.length));
    put(clashBox, c.map((x) => h('p', { class: 'warn small' }, x)));
    const n = plan.reduce((t, p) => t + p.targetIds.length, 0);
    go.textContent = n ? `Upload ${n} zip${n === 1 ? '' : 's'}` : 'Nothing to upload';
    go.disabled = !n;
  }
  go.addEventListener('click', () => guard(go, async () => {
    const jobs = plan.flatMap((p) => p.targetIds.map((id) => ({ p, t: targets.find((x) => x.id === id) })));
    const list = jobs.map(({ p, t }) => `${p.name} → ${t.label}`).join('\n');
    if (!(await confirmBox(`Upload ${jobs.length} zip${jobs.length === 1 ? '' : 's'}?`, list, 'Upload'))) return;
    const results = [];
    for (const { p, t } of jobs) {
      try {
        await uploadToInbox(t.site, t.upload, safeFileName(p.name), u8ToBase64(p.item.bytes));
        results.push(h('li', {}, h('strong', {}, `${p.name} → ${t.label}. `), nextStep(t), ' ', h('a', { href: `#/site/${t.site.id}` }, `Open ${t.site.name} ›`)));
      } catch (e) {
        results.push(h('li', { class: 'warn' }, `${p.name}: ${e.message}`));
      }
    }
    put(done, h('section', { class: 'card' }, h('h3', {}, 'Done. What happens next'), h('ul', { class: 'next-steps' }, results),
      h('p', { class: 'muted small' }, 'The bar at the top follows each upload through GitHub.')));
  }));
  put(out, cards, clashBox, plan.length ? go : null, done);
  drawClashes();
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

// ---------- activity bar, shown on every tab ----------
// Tracks everything the app sets off: file uploads to GitHub, work that runs on GitHub (zip or patch
// to pull request, APK builds, the Meshy queue) and FTP deploys to the live sites. A start from the
// app shows at once, then follows the run GitHub creates for it, step by step, until it finishes.
let deployTimer = null;
let barState = { pending: [], watched: new Set() };
let activeItems = [];
let finishedItems = []; // stay until dismissed or pushed out by newer ones
const uploadsInFlight = new Map(); // id -> { name, repo, percent }
let lastRuns = []; // runs seen so far, so a new start isn't matched to an older run
let tick = 0;

export function noteStarted(label, repo, workflow) {
  const t = trackTargets().find((x) => x.repo === repo && x.workflow === workflow);
  const known = lastRuns.filter((r) => r.repo === repo && r.workflow === workflow).map((r) => r.id);
  barState.pending.push({ label, repo, workflow, kind: t ? t.kind : 'github', since: Date.now(), known });
  pollDeploys(true);
}

export async function pollDeploys(full = true) {
  clearTimeout(deployTimer);
  if (!store.token) return;
  tick++;
  // To stay well inside GitHub's hourly limit: while something is busy, check just the busy
  // workflows every few seconds and everything else once a minute.
  const all = trackTargets();
  const busyKeys = new Set([
    ...barState.pending.map((p) => `${p.repo} ${p.workflow}`),
    ...lastRuns.filter((r) => r.state === 'running').map((r) => `${r.repo} ${r.workflow}`),
  ]);
  const targets = full || tick % 10 === 0 ? all : all.filter((t) => busyKeys.has(`${t.repo} ${t.workflow}`));
  const found = await Promise.all(targets.map(async (t) => {
    try { return (await gh.runs(t.repo, t.workflow, 3)).map((r) => ({ ...r, repo: t.repo, workflow: t.workflow, kind: t.kind, label: t.label })); } catch { return null; }
  }));
  const polled = new Set(targets.filter((t, i) => found[i]).map((t) => `${t.repo} ${t.workflow}`));
  lastRuns = [...lastRuns.filter((r) => !polled.has(`${r.repo} ${r.workflow}`)), ...found.filter(Boolean).flat()];
  const progress = new Map();
  await Promise.all(lastRuns.filter((r) => r.state === 'running').map(async (r) => {
    try {
      const jobs = await gh.request('GET', `/repos/${r.repo}/actions/runs/${r.id}/jobs`, { what: 'read run progress' });
      progress.set(r.id, stepProgress(jobs.jobs));
    } catch { /* keep the bar without percentages */ }
  }));
  const model = deployBarModel({ runs: lastRuns, progress, pending: barState.pending, watched: barState.watched });
  barState = { pending: model.pending, watched: model.watched };
  activeItems = model.items.filter((i) => i.kind !== 'finished');
  const done = model.items.filter((i) => i.kind === 'finished');
  if (done.length) finishedItems = [...done, ...finishedItems.filter((f) => !done.some((d) => d.id === f.id))].slice(0, 3);
  // A newer run of the same workflow replaces its old result, so the bar shows the latest run.
  const sameWf = (a, b) => a.repo === b.repo && a.workflow === b.workflow;
  finishedItems = finishedItems.filter((f) => !activeItems.some((a) => sameWf(a, f)) && !done.some((d) => d !== f && sameWf(d, f) && d.id > f.id));
  drawBar();
  const busy = activeItems.some((i) => i.kind === 'running' || i.kind === 'waiting') || uploadsInFlight.size > 0;
  deployTimer = setTimeout(() => pollDeploys(false), busy ? 6000 : 45000);
}

function whereTag(i) {
  if (i.kind === 'upload' || i.where === 'github') return h('span', { class: 'badge gh' }, 'GitHub');
  return h('span', { class: `badge ${i.dryRun ? 'other' : 'running'}` }, i.dryRun ? 'FTP · Dry run' : 'FTP · Live');
}

function drawBar() {
  const bar = document.getElementById('deploy-bar');
  if (!bar) return;
  const uploads = [...uploadsInFlight.values()].map((u) => ({ kind: 'upload', title: `Uploading ${u.name}`, percent: u.percent,
    text: u.percent >= 100 ? 'Saving on GitHub...' : `Sending to ${u.repo}`, url: `https://github.com/${u.repo}/commits/main` }));
  const items = [...uploads, ...activeItems, ...finishedItems];
  if (!items.length) { bar.hidden = true; put(bar); return; }
  put(bar, items.map((i) => {
    if (i.kind === 'finished') {
      const ok = i.state === 'success';
      const reload = ok && !i.dryRun && i.where !== 'github';
      return h('div', { class: `deploy-item done ${ok ? 'ok' : 'bad'}`, dataset: { kind: 'finished', where: i.where } },
        h('div', { class: 'row' }, whereTag(i), h('strong', { class: 'grow' }, i.text),
          h('button', { class: 'small', id: reload ? 'deploy-reload' : null, onclick: () => {
            if (reload) reloadSite();
            finishedItems = finishedItems.filter((f) => f.id !== i.id);
            drawBar();
          } }, reload ? 'Reload site' : 'OK')),
        h('div', { class: 'small' }, stateBadge(i.state), ' ', link(i.url, `${i.title} ↗`)));
    }
    if (i.kind === 'missing') {
      return h('div', { class: 'deploy-item done bad' }, h('div', { class: 'row' }, whereTag(i), h('strong', {}, i.title)), h('div', { class: 'small' }, i.text));
    }
    const pct = i.percent || 0;
    return h('div', { class: 'deploy-item', dataset: { kind: i.kind, where: i.kind === 'upload' ? 'github' : i.where } },
      h('div', { class: 'row' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), whereTag(i),
        h('strong', { class: 'grow' }, i.title),
        i.url ? link(i.url, i.kind === 'waiting' ? 'Open ↗' : `${pct}% ↗`) : null),
      h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) },
        h('div', { style: `width:${Math.max(4, pct)}%` })),
      h('span', { class: 'muted small' }, i.elapsed !== undefined ? `${i.text} · ${formatElapsed(i.elapsed)}` : i.text));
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
    pollDeploys(true);
    if (firstRun) location.hash = '#/';
  }));
  put(main(), 
    h('h2', {}, firstRun ? 'Set up' : 'Settings'),
    h('section', { class: 'card' },
      h('h3', {}, 'GitHub token'),
      h('p', { class: 'small' }, 'Make a fine-grained token at github.com → Settings → Developer settings → Fine-grained tokens. Repository access: Jerm747-apps, jerm747-player, meshy-studio. Permissions: Actions read and write, Contents read and write, Pull requests read and write, Checks read (for deploy file lists). It is stored only on this device.'),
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
  const v = apkVersion(navigator.userAgent);
  const hv = document.getElementById('hdr-version');
  if (hv) hv.textContent = v ? `v${v}` : 'web';
  route();
  pollDeploys();
}

if (typeof window !== 'undefined' && !window.__ADMIN_NO_AUTOSTART__) start();
