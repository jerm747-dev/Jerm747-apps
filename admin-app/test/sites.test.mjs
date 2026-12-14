import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES, workflowsByRepo, defaultInputs, cleanInputs, matchesPrBranch, deployTargets, stepProgress, trackTargets, uploadWorkflow } from '../web/js/sites.js';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const THIS_REPO = 'jerm747-dev/Jerm747-apps';

// Reads the names (and choice options) of a workflow's workflow_dispatch inputs without a YAML library.
function dispatchInputs(file) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((l) => /^\s+workflow_dispatch:/.test(l));
  if (start < 0) return null;
  const base = lines[start].search(/\S/);
  const inputs = {};
  let inInputs = false, inputIndent = -1, current = null, inOptions = false;
  for (const l of lines.slice(start + 1)) {
    if (!l.trim() || l.trim().startsWith('#')) continue;
    const ind = l.search(/\S/);
    if (ind <= base) break;
    if (/^\s+inputs:\s*$/.test(l)) { inInputs = true; continue; }
    if (!inInputs) continue;
    if (inputIndent < 0) inputIndent = ind;
    if (ind === inputIndent) { current = l.trim().replace(/:.*/, ''); inputs[current] = { options: [] }; inOptions = false; continue; }
    const t = l.trim();
    const inline = t.match(/^options:\s*\[(.*)\]/);
    if (inline) { inputs[current].options = inline[1].split(',').map((s) => s.trim()); continue; }
    if (/^options:\s*$/.test(t)) { inOptions = true; continue; }
    if (inOptions && t.startsWith('- ')) { inputs[current].options.push(t.slice(2).replace(/#.*/, '').trim()); continue; }
    if (/^type:\s*\w+/.test(t)) inputs[current].type = t.split(':')[1].trim();
    inOptions = false;
  }
  return inputs;
}

test('every site entry is well formed', () => {
  const ids = new Set();
  for (const s of SITES) {
    assert.ok(s.id && s.name && s.repo, `site ${s.id} needs id, name, repo`);
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`); ids.add(s.id);
    assert.match(s.repo, /^jerm747-dev\/[\w.-]+$/);
    assert.ok(s.actions.length > 0, `${s.id} has no actions`);
    for (const up of s.uploads || []) {
      assert.ok(up.path && !up.path.startsWith('/') && !up.path.includes('..'), `${s.id} upload path`);
      assert.ok(up.accept);
    }
    for (const a of [...s.actions, ...(s.extraActions || [])]) {
      assert.match(a.workflow, /^[\w.-]+\.ya?ml$/);
      for (const i of a.inputs || []) {
        assert.ok(['boolean', 'choice', 'string'].includes(i.type), `${a.label}.${i.name} type`);
        if (i.type === 'choice') assert.ok(i.options.includes(i.default), `${a.label}.${i.name} default is an option`);
      }
    }
  }
});

test('the five platforms are all present', () => {
  assert.deepEqual(SITES.map((s) => s.id), ['games', 'music', 'dev', 'flowtainment', 'heavy', 'meshy']);
  for (const s of SITES) for (const a of s.admin || []) assert.match(a.url, /^https:\/\//, `${s.id} admin link`);
  for (const s of SITES) if (s.url) assert.match(s.url, /^https:\/\//, `${s.id} url`);
});

test('every Jerm747-apps workflow the app uses exists, accepts dispatch, and has the inputs the app sends', () => {
  const wfs = workflowsByRepo().get(THIS_REPO);
  for (const wf of wfs) assert.ok(existsSync(join(REPO_ROOT, '.github/workflows', wf)), `missing workflow ${wf}`);
  for (const s of SITES) {
    for (const a of [...s.actions, ...(s.extraActions || [])]) {
      if ((a.repo || s.repo) !== THIS_REPO) continue;
      const declared = dispatchInputs(join(REPO_ROOT, '.github/workflows', a.workflow));
      assert.ok(declared, `${a.workflow} has no workflow_dispatch trigger`);
      for (const [k, v] of Object.entries(a.fixed || {})) {
        assert.ok(declared[k], `${a.workflow} has no input ${k}`);
        if (declared[k].options.length) assert.ok(declared[k].options.includes(v), `${a.workflow} input ${k} has no option ${v}`);
      }
      for (const i of a.inputs || []) {
        assert.ok(declared[i.name], `${a.workflow} has no input ${i.name}`);
        if (i.type === 'choice') for (const o of i.options) assert.ok(declared[i.name].options.includes(o), `${a.workflow} ${i.name} lacks option ${o}`);
      }
    }
  }
});

test('zip inbox folders in this repo are handled by zip-to-pr', () => {
  const script = readFileSync(join(REPO_ROOT, '.github/scripts/zip-to-pr.sh'), 'utf8');
  for (const s of SITES.filter((x) => x.repo === THIS_REPO)) {
    for (const up of (s.uploads || []).filter((u) => u.path.startsWith('inbox/'))) {
      const target = up.path.split('/')[1];
      assert.match(script, new RegExp(`^\\s*${target}\\)`, 'm'), `zip-to-pr.sh has no case for inbox/${target}`);
    }
  }
});

test('input helpers keep fixed values and drop blank strings', () => {
  const meshy = SITES.find((s) => s.id === 'meshy').actions[0];
  const d = defaultInputs(meshy);
  assert.equal(d.dry_run, true);
  assert.deepEqual(cleanInputs(meshy, { ...d, jobs: ' 2 ' }), { dry_run: true, jobs: '2' });
  const games = SITES.find((s) => s.id === 'games');
  assert.equal(defaultInputs(games.actions[0]).site, 'jerm747.games');
  assert.equal(defaultInputs(games.actions[0]).dry_run, true, 'deploys default to a dry run');
  assert.ok(matchesPrBranch(games, 'zip/games-site-abc123'));
  assert.ok(!matchesPrBranch(games, 'claude/other'));
});

test('deploy targets and step progress feed the progress bar', () => {
  const t = deployTargets();
  const dev = t.find((x) => x.workflow === 'deploy-dev-site.yml');
  assert.deepEqual(dev.sites, ['flowtainment', 'heavy']);
  assert.ok(t.some((x) => x.repo === 'jerm747-dev/jerm747-player' && x.workflow === 'deploy-site.yml'));
  const p = stepProgress([{ steps: [{ name: 'a', status: 'completed' }, { name: 'Upload to GoDaddy', status: 'in_progress' }, { name: 'c', status: 'queued' }, { name: 'd', status: 'queued' }] }]);
  assert.equal(p.fraction, 0.25);
  assert.equal(p.current, 'Upload to GoDaddy');
  assert.equal(stepProgress([]).fraction, 0);
});

test('the activity bar tracks every workflow, and every upload maps to a tracked workflow', () => {
  const t = trackTargets();
  const key = (x) => `${x.repo} ${x.workflow}`;
  assert.equal(t.find((x) => x.workflow === 'deploy-websites.yml').kind, 'ftp');
  assert.equal(t.find((x) => x.workflow === 'zip-to-pr.yml' && x.repo === THIS_REPO).kind, 'github');
  assert.equal(t.find((x) => x.workflow === 'build-arcade.yml').kind, 'github');
  for (const s of SITES) for (const u of s.uploads || []) {
    const wf = uploadWorkflow(s, u);
    assert.ok(t.some((x) => key(x) === `${s.repo} ${wf}`), `${s.id} ${u.path} -> ${wf} is not tracked`);
  }
  assert.equal(uploadWorkflow(SITES.find((s) => s.id === 'games'), { path: 'patches' }), 'patch-to-pr.yml');
  assert.equal(uploadWorkflow(SITES.find((s) => s.id === 'meshy'), { path: 'inbox' }), 'meshy-queue.yml');
});
