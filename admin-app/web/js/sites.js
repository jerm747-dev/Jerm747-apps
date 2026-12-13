// What the admin app controls, grouped by site. Edit this file to add a site or a button;
// the tests in admin-app/test check that every entry is well formed and that each workflow
// and input named here exists in the repo's .github/workflows folder.
//
// Fields
//   upload.path     folder in the repo a zip is committed to (on main). A workflow there picks it up.
//   upload.accept   file types offered by the picker.
//   actions[]       workflow_dispatch buttons. `fixed` inputs are sent as-is; `inputs` are shown as fields.
//   watch[]         extra workflow files whose runs show in the site's run list.
//   statusFile      a Markdown file shown read-only (Meshy's STATUS.md).
//   prBranches      open PRs whose branch starts with one of these show with a Merge button.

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
    url: 'https://jerm747.games',
    repo: APPS,
    upload: { label: 'Upload site zip', path: 'inbox/games', accept: '.zip' },
    patch: { label: 'Upload patch', path: 'patches', accept: '.patch,.diff' },
    prBranches: ['zip/games-', 'patch/'],
    actions: [
      { label: 'Deploy jerm747.games', workflow: 'deploy-websites.yml', fixed: { site: 'jerm747.games' }, inputs: [dryRun, fullUpload] },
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
    url: 'https://jerm747.com',
    repo: PLAYER,
    upload: { label: 'Upload site zip', path: 'inbox/site', accept: '.zip' },
    prBranches: ['zip/'],
    actions: [{ label: 'Deploy jerm747.com', workflow: 'deploy-site.yml', inputs: [dryRun, fullUpload] }],
    watch: ['zip-to-pr.yml'],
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
    url: 'https://jerm747.dev',
    repo: APPS,
    upload: { label: 'Upload site zip', path: 'inbox/dev', accept: '.zip' },
    patch: { label: 'Upload patch', path: 'patches', accept: '.patch,.diff' },
    prBranches: ['zip/dev-', 'patch/'],
    actions: [
      { label: 'Deploy jerm747.dev', workflow: 'deploy-websites.yml', fixed: { site: 'jerm747.dev' }, inputs: [dryRun, fullUpload] },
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
    upload: { label: 'Upload Flowtainment zip', path: 'inbox/flowtainment', accept: '.zip' },
    prBranches: ['zip/flowtainment-'],
    actions: [{ label: 'Deploy Flowtainment', workflow: 'deploy-flowtainment.yml', inputs: [dryRun, fullUpload] }],
    watch: ['zip-to-pr.yml'],
  },
  {
    id: 'meshy',
    name: 'Meshy Studio',
    subtitle: '3D model queue',
    repo: MESHY,
    upload: { label: 'Upload pack zip', path: 'inbox', accept: '.zip' },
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
