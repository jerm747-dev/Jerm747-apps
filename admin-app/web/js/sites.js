// What the admin app controls, grouped by site. Edit this file to add a site or a button;
// the tests in admin-app/test check that every entry is well formed and that each workflow
// and input named here exists in the repo's .github/workflows folder.
//
// Fields
//   uploads[]       { label, path, accept }: path is the repo folder a file is committed to (on main);
//                   a workflow there picks it up. accept is the file types offered by the picker.
//   url             the live site (Websites tab). admin[] { label, url }: its admin pages (Admin tab).
//   actions[]       workflow_dispatch buttons. `fixed` inputs are sent as-is; `inputs` are shown as fields.
//   watch[]         extra workflow files whose runs show in the site's run list.
//   statusFile      a Markdown file shown read-only (Meshy's STATUS.md).
//   prBranches      open PRs whose branch starts with one of these show with a Merge button.
//   songUpload      { label, workflow, accept }: the Add a song card (js/songs.js), Music only.

const APPS = 'jerm747-dev/Jerm747-apps';
const PLAYER = 'jerm747-dev/jerm747-player';
const MESHY = 'jerm747-dev/meshy-studio';

const dryRun = { name: 'dry_run', label: 'Dry run (upload nothing)', type: 'boolean', default: true };
const fullUpload = { name: 'full_upload', label: 'Upload every file', type: 'boolean', default: false };

export const SITES = [
  {
    id: 'games',
    name: 'Games',
    subtitle: 'jerm747.games, Arcade APK',
    url: 'https://jerm747.games/',
    admin: [{ label: 'jerm747.games admin', url: 'https://jerm747.games/#/admin' }],
    versions: [
      { label: 'jerm747.games site', path: 'jerm747-games/package.json', read: 'json:version' },
      { label: '747 GP', path: 'jerm747-games/public/projects/747GP/project.json', read: 'json:version' },
      { label: 'Wave Run 747', path: 'jerm747-games/public/projects/wave-run-747/project.json', read: 'json:version' },
    ],
    repo: APPS,
    uploads: [
      { label: 'Upload site zip', path: 'inbox/games', accept: '.zip', dest: 'jerm747-games', hints: ['jerm747-games', 'games site', 'arcade site'] },
      { label: 'Upload 747 GP zip (games copy)', path: 'inbox/747gp-games', accept: '.zip', dest: 'jerm747-games/public/projects/747GP', hints: ['747gp', '747 gp'],
        note: 'For a zip of the 747GP folder. It lands in jerm747-games/public/projects/747GP/.' },
      { label: 'Upload Wave Run zip (games copy)', path: 'inbox/waverun-games', accept: '.zip', dest: 'jerm747-games/public/projects/wave-run-747', hints: ['wave run', 'wave-run', 'waverun'],
        note: 'For a zip of the wave-run-747 folder. It lands in jerm747-games/public/projects/wave-run-747/.' },
      { label: '747 GP local build', path: 'inbox/747gp', accept: '.zip', dest: '747GP', hints: ['747gp local', 'local build'], hidden: true },
      { label: 'Upload patch', path: 'patches', accept: '.patch,.diff' },
    ],
    prBranches: ['zip/games-', 'zip/747gp-games-', 'zip/waverun-games-', 'patch/'],
    actions: [
      { label: 'Deploy jerm747.games', deploy: true, workflow: 'deploy-websites.yml', fixed: { site: 'jerm747.games' }, inputs: [dryRun, fullUpload] },
      {
        label: 'Build Arcade APK',
        workflow: 'build-arcade.yml',
        inputs: [{ name: 'variant', label: 'Variant', type: 'choice', options: ['debug', 'deviceTest', 'release'], default: 'debug' }],
      },
    ],
    watch: ['zip-to-pr.yml', 'patch-to-pr.yml'],
  },
  {
    id: 'music',
    name: 'Music',
    subtitle: 'jerm747.com, Beat Room APK',
    url: 'https://jerm747.com/',
    admin: [
      { label: 'Music admin chart', url: 'https://jerm747.com/admin/chart' },
      { label: 'Music library versions', url: 'https://jerm747.com/admin/chart#library' },
      { label: 'Admin studio', url: 'https://jerm747.com/admin/studio/' },
    ],
    versions: [{ label: 'jerm747.com site', path: 'package.json', read: 'json:version' }],
    repo: PLAYER,
    uploads: [{ label: 'Upload site zip', path: 'inbox/site', accept: '.zip', dest: '', hints: ['jerm747.com', 'player', 'music site'] }],
    // Add a song: pushes song-upload/<name> with the audio + song.json; add-song.yml does the rest.
    songUpload: { label: 'Add a song', workflow: 'add-song.yml', accept: 'audio/*,.mp3,.wav,.m4a,.aac,.flac,.ogg' },
    prBranches: ['zip/', 'song/'],
    actions: [{ label: 'Deploy jerm747.com', deploy: true, workflow: 'deploy-site.yml', inputs: [dryRun, fullUpload] }],
    watch: ['zip-to-pr.yml', 'add-song.yml'],
    extraActions: [
      {
        label: 'Build Beat Room APK',
        repo: APPS,
        workflow: 'build-beatroom.yml',
        inputs: [{ name: 'variant', label: 'Variant', type: 'choice', options: ['debug', 'release'], default: 'debug' }],
      },
    ],
  },
  {
    id: 'dev',
    name: 'Dev',
    subtitle: 'jerm747.dev, Patch Bay APK',
    url: 'https://jerm747.dev/',
    admin: [
      { label: 'jerm747.dev admin', url: 'https://jerm747.dev/#/admin' },
      { label: 'Returnity site admin', url: 'https://jerm747.dev/sites/nige-hood/admin/' },
    ],
    versions: [{ label: 'jerm747.dev site', path: 'jerm747-dev/package.json', read: 'json:version' }],
    repo: APPS,
    uploads: [
      { label: 'Upload site zip', path: 'inbox/dev', accept: '.zip', dest: 'jerm747-dev', hints: ['jerm747-dev', 'dev site', 'portal'] },
      { label: 'Upload patch', path: 'patches', accept: '.patch,.diff' },
    ],
    prBranches: ['zip/dev-', 'patch/'],
    actions: [
      { label: 'Deploy jerm747.dev', deploy: true, workflow: 'deploy-websites.yml', fixed: { site: 'jerm747.dev' }, inputs: [dryRun, fullUpload] },
      { label: 'Build Patch Bay APK', workflow: 'build-patchbay.yml', inputs: [{ name: 'signed', label: 'Signed', type: 'boolean', default: true }] },
      { label: 'Build this admin app', workflow: 'build-admin.yml' },
    ],
    watch: ['zip-to-pr.yml', 'patch-to-pr.yml'],
  },
  {
    id: 'flowtainment',
    name: 'Flowtainment',
    subtitle: 'jerm747.dev/sites/flowtainment',
    url: 'https://jerm747.dev/sites/flowtainment/',
    repo: APPS,
    uploads: [{ label: 'Upload Flowtainment zip', path: 'inbox/flowtainment', accept: '.zip', dest: 'jerm747-dev/public/sites/flowtainment', hints: ['flowtainment', 'flow'] }],
    prBranches: ['zip/flowtainment-'],
    actions: [{ label: 'Deploy Flowtainment', deploy: true, workflow: 'deploy-dev-site.yml', fixed: { site: 'flowtainment' }, inputs: [dryRun, fullUpload] }],
    watch: ['zip-to-pr.yml'],
  },
  {
    id: 'heavy',
    name: '747 Heavy',
    subtitle: 'jerm747.dev/sites/747-heavy, Wave Run, 747 GP',
    url: 'https://jerm747.dev/sites/747-heavy/',
    versions: [
      { label: '747 Heavy site', path: 'jerm747-dev/public/sites/747-heavy/data/library.json', read: 'heavy-studio' },
      { label: 'on 747 Heavy', path: 'jerm747-dev/public/sites/747-heavy/data/library.json', read: 'heavy-games' },
    ],
    repo: APPS,
    uploads: [
      { label: 'Upload Wave Run zip', path: 'inbox/waverun-heavy', accept: '.zip', dest: 'jerm747-dev/public/sites/747-heavy/games/wave-run-747', hints: ['wave run', 'wave-run', 'waverun', 'heavy'],
        note: 'For a zip of the wave-run-747 folder. It lands in sites/747-heavy/games/wave-run-747/.' },
      { label: 'Upload 747 GP zip', path: 'inbox/747gp-heavy', accept: '.zip', dest: 'jerm747-dev/public/sites/747-heavy/games/747gp', hints: ['747gp', '747 gp', 'heavy'],
        note: 'For a zip of the 747GP folder. It lands in sites/747-heavy/games/747gp/.' },
      { label: 'Upload whole 747 Heavy site zip', path: 'inbox/747heavy', accept: '.zip', dest: 'jerm747-dev/public/sites/747-heavy', hints: ['747 heavy', '747-heavy', 'heavy'] },
    ],
    prBranches: ['zip/waverun-heavy-', 'zip/747gp-heavy-', 'zip/747heavy-'],
    actions: [{ label: 'Deploy 747 Heavy', deploy: true, workflow: 'deploy-dev-site.yml', fixed: { site: '747-heavy' }, inputs: [dryRun, fullUpload] }],
    watch: ['zip-to-pr.yml'],
  },
  {
    id: 'meshy',
    name: 'Meshy Studio',
    subtitle: '3D model queue',
    admin: [{ label: 'Meshy queue runs (GitHub)', url: 'https://github.com/jerm747-dev/meshy-studio/actions/workflows/meshy-queue.yml' }],
    repo: MESHY,
    uploads: [{ label: 'Upload pack zip', path: 'inbox', accept: '.zip', dest: null, signature: 'Meshy_Queue.csv', hints: ['meshy', 'pack', 'models', 'mesh'] }],
    statusFile: 'STATUS.md',
    actions: [
      {
        label: 'Run Meshy queue',
        workflow: 'meshy-queue.yml',
        inputs: [
          { name: 'dry_run', label: 'Dry run (spend no credits)', type: 'boolean', default: true },
          { name: 'jobs', label: 'New jobs this run (blank = default)', type: 'string', default: '' },
          { name: 'pack', label: 'Only this pack (blank = all)', type: 'string', default: '' },
          { name: 'zip_url', label: 'Pack zip link (for zips over 25 MB)', type: 'string', default: '' },
        ],
      },
    ],
    watch: [],
  },
];

// Every workflow the app may start or watch, per repo. Used by the tests and the Activity tab.
export function workflowsByRepo(sites = SITES) {
  const map = new Map();
  const add = (repo, wf) => {
    if (!map.has(repo)) map.set(repo, new Set());
    map.get(repo).add(wf);
  };
  for (const s of sites) {
    for (const a of s.actions || []) add(s.repo, a.workflow);
    for (const a of s.extraActions || []) add(a.repo || s.repo, a.workflow);
    for (const w of s.watch || []) add(s.repo, w);
  }
  return map;
}

// Default input values for one action, merged with its fixed inputs.
export function defaultInputs(action) {
  const out = { ...(action.fixed || {}) };
  for (const i of action.inputs || []) out[i.name] = i.default ?? (i.type === 'boolean' ? false : '');
  return out;
}

// Drops blank optional strings so the workflow sees its own defaults.
export function cleanInputs(action, values) {
  const out = { ...(action.fixed || {}) };
  for (const i of action.inputs || []) {
    const v = values[i.name];
    if (i.type === 'string' && (v === undefined || String(v).trim() === '')) continue;
    out[i.name] = i.type === 'string' ? String(v).trim() : v;
  }
  return out;
}

export function matchesPrBranch(site, branch) {
  return (site.prBranches || []).some((p) => String(branch || '').startsWith(p));
}

// The workflows that upload to a live site, for the progress bar shown on every tab.
export function deployTargets(sites = SITES) {
  const seen = new Map();
  for (const s of sites) {
    for (const a of [...s.actions, ...(s.extraActions || [])]) {
      if (!a.deploy) continue;
      const repo = a.repo || s.repo;
      const key = `${repo} ${a.workflow}`;
      if (!seen.has(key)) seen.set(key, { repo, workflow: a.workflow, sites: [] });
      seen.get(key).sites.push(s.id);
    }
  }
  return [...seen.values()];
}

// Fraction of a run's steps that are done, from GET .../runs/{id}/jobs. 0..1.
export function stepProgress(jobs) {
  let total = 0, done = 0, current = '';
  for (const j of jobs || []) {
    for (const st of j.steps || []) {
      total++;
      if (st.status === 'completed') done++;
      else if (st.status === 'in_progress' && !current) current = st.name;
    }
  }
  return { fraction: total ? done / total : 0, current, done, total };
}

// Every workflow the app starts or watches, for the activity bar: deploys (FTP to a live site)
// and GitHub-only work (zip/patch to PR, APK builds, Meshy queue, song uploads).
export function trackTargets(sites = SITES) {
  const map = new Map();
  const add = (repo, workflow, label, deploy) => {
    const key = `${repo} ${workflow}`;
    if (!map.has(key)) map.set(key, { repo, workflow, label, kind: deploy ? 'ftp' : 'github' });
    else if (deploy) map.get(key).kind = 'ftp';
  };
  for (const s of sites) {
    for (const a of [...s.actions, ...(s.extraActions || [])]) add(a.repo || s.repo, a.workflow, a.label, !!a.deploy);
    for (const w of s.watch || []) add(s.repo, w, WATCH_LABELS[w] || w.replace(/\.ya?ml$/, ''), false);
  }
  return [...map.values()];
}

const WATCH_LABELS = {
  'zip-to-pr.yml': 'Zip to pull request',
  'patch-to-pr.yml': 'Patch to pull request',
  'add-song.yml': 'Add a song',
};

// The workflow that picks up a file committed by an upload card.
export function uploadWorkflow(site, upload) {
  if (upload.workflow) return upload.workflow;
  if (upload.path === 'patches' || upload.path.startsWith('patches/')) return 'patch-to-pr.yml';
  if (site.repo.endsWith('/meshy-studio')) return 'meshy-queue.yml';
  return 'zip-to-pr.yml';
}

// Every place a zip can go, for the upload wizard: { site, upload, repo, dest, inbox }.
export function zipTargets(sites = SITES) {
  const out = [];
  for (const s of sites) {
    for (const u of s.uploads || []) {
      if (!/zip/.test(u.accept)) continue;
      out.push({
        id: `${s.id}:${u.path}`, site: s, upload: u, repo: s.repo, dest: u.dest, inbox: u.path,
        hints: u.hints || [], signature: u.signature,
        // Copies of the same game in different sites share this key, so the wizard can offer "both".
        sameAs: u.dest ? u.dest.split('/').pop().toLowerCase() : null,
        label: `${s.name}: ${u.label.replace(/^Upload /, '').replace(/ zip\b/, '')}`,
      });
    }
  }
  return out;
}
