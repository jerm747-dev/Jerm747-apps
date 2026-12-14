import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeZip } from './ziphelper.mjs';
import { execFileSync } from 'node:child_process';
import { listZip, readText, openZip } from '../web/js/zipread.js';
import { suggest, stripWrapper, clashes, nextStep, cleanFiles } from '../web/js/wizard-match.js';
import { zipTargets } from '../web/js/sites.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Targets with fake repo trees, as the wizard sees them after asking GitHub.
function targetsWith(trees) {
  return zipTargets().map((t) => ({ ...t, tree: t.dest === null ? null : new Set(trees[t.dest] || []) }));
}
const WAVE = ['index.html', 'race-0.15.js', 'project.json', 'assets/models/mara/README.txt', 'riders/riptide.glb'];
const GP = ['index.html', 'controls.html', 'VERSION.txt', 'cars/car1.js', 'hazards/contact.js'];
const TREES = {
  'jerm747-dev/public/sites/747-heavy/games/wave-run-747': WAVE,
  'jerm747-games/public/projects/wave-run-747': WAVE,
  'jerm747-dev/public/sites/747-heavy/games/747gp': GP,
  'jerm747-games/public/projects/747GP': [...GP, 'dirt-tracks.js'],
  '747GP': GP,
  'jerm747-dev/public/sites/flowtainment': ['index.html', 'app.js', 'player.js', 'style.css', 'media/a.mp4'],
  'jerm747-dev': ['package.json', 'src/App.jsx', 'src/pages/Admin.jsx', 'public/sites/flowtainment/index.html'],
  'jerm747-games': ['package.json', 'src/main.jsx', 'src/Admin.jsx'],
  'jerm747-dev/public/sites/747-heavy': ['index.html', 'data/library.json', 'games/747gp/index.html'],
  '': ['package.json', 'src/router.jsx', 'public/admin/studio/index.html'],
};

test('reads a zip made elsewhere: names, deflate and stored entries, UTF-8', async () => {
  const z = makeZip({ 'a/hello.txt': 'hi there', 'a/é.md': '# notes' });
  const e = listZip(z);
  assert.deepEqual(e.map((x) => x.name), ['a/hello.txt', 'a/é.md']);
  assert.equal(await readText(z, e[0]), 'hi there');
  const s = makeZip({ 'x.txt': 'stored' }, { store: true });
  assert.equal(await readText(s, listZip(s)[0]), 'stored');
  assert.throws(() => listZip(new Uint8Array([1, 2, 3, 4])), /Not a zip/);
});

test('reads a real zip made by Python (the format GitHub and Windows produce)', async () => {
  const code = "import io,sys,zipfile\nb=io.BytesIO()\nz=zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED)\nz.writestr('wave-run-747/index.html','<html>'*50)\nz.writestr('wave-run-747/project.json','{\"version\":\"0.18\"}')\nz.writestr('wave-run-747/',b'')\nz.close()\nsys.stdout.buffer.write(b.getvalue())";
  const py = new Uint8Array(execFileSync('python3', ['-I', '-c', code]));
  const items = await openZip('wave-run-747-0.18.zip', py);
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].files, ['wave-run-747/index.html', 'wave-run-747/project.json']);
});

test('a bundle of zips is opened into its parts, with its notes', async () => {
  const inner1 = makeZip({ 'wave-run-747/index.html': 'x' });
  const inner2 = makeZip({ 'Meshy_Queue.csv': 'order,job', 'dragon/dragon_view1.png': 'png' });
  const bundle = makeZip({ 'README.md': 'Big update: Wave Run 0.18 and a Meshy pack', 'wave.zip': inner1, 'packs/dragons.zip': inner2, '__MACOSX/._wave.zip': 'junk' });
  const items = await openZip('update.zip', bundle);
  assert.deepEqual(items.map((i) => [i.name, !!i.bundle, i.from]), [['update.zip', true, null], ['wave.zip', false, 'update.zip'], ['dragons.zip', false, 'update.zip']]);
  assert.match(items[0].readme, /Big update/);
});

test('Wave Run folder zip: strong match, and both copies offered', () => {
  const r = suggest({ name: 'wave-run-747-0.18.zip', files: WAVE.map((f) => `wave-run-747/${f}`).concat('wave-run-747/riders/skim.glb') }, targetsWith(TREES));
  assert.equal(r.confidence, 'high');
  assert.equal(r.best.target.dest.split('/').pop(), 'wave-run-747');
  assert.equal(r.copies.length, 1, 'the games-site copy is offered too');
  assert.ok(r.questions.some((q) => /Update one, or all/.test(q)));
  assert.equal(r.best.matched, 5);
  assert.equal(r.best.fresh, 1);
});

test('747 GP zip goes to a 747 GP folder, not Wave Run', () => {
  const r = suggest({ name: '747-Heavy-747GP-1_3_26.zip', files: GP.map((f) => `747gp/${f}`) }, targetsWith(TREES));
  assert.match(r.best.target.dest, /747gp$/i);
  assert.notEqual(r.confidence, 'none');
});

test('Meshy pack is recognised by its Meshy_Queue.csv even with no repo tree', () => {
  const r = suggest({ name: 'dragons.zip', files: ['Meshy_Queue.csv', 'dragon/dragon_view1.png'] }, targetsWith(TREES));
  assert.equal(r.best.target.site.id, 'meshy');
  assert.equal(r.confidence, 'high');
  assert.match(nextStep(r.best.target), /Dry run/);
});

test('Flowtainment zip by its files alone (name says nothing)', () => {
  const r = suggest({ name: 'update3.zip', files: ['index.html', 'app.js', 'player.js', 'style.css'] }, targetsWith(TREES));
  assert.equal(r.best.target.site.id, 'flowtainment');
});

test('something brand new: no match, asks where it goes', () => {
  const r = suggest({ name: 'holiday-photos.zip', files: ['IMG_001.jpg', 'IMG_002.jpg'] }, targetsWith(TREES));
  assert.equal(r.confidence, 'none');
  assert.match(r.questions[0], /None of your sites/);
});

test('files with the right names in the wrong folders are flagged', () => {
  const r = suggest({ name: 'flowtainment-fix.zip', files: ['site/web/index.html', 'site/web/app.js', 'site/web/player.js', 'site/web/style.css'] }, targetsWith(TREES));
  assert.equal(r.best.target.site.id, 'flowtainment');
  assert.ok(r.questions.some((q) => /extra or missing folder level/.test(q)));
});

test('wrapper folder rule matches unzip-safe.py', () => {
  assert.deepEqual(stripWrapper(['v3/index.html', 'v3/a.js'], new Set(['index.html'])), { files: ['index.html', 'a.js'], wrapper: 'v3' });
  assert.deepEqual(stripWrapper(['src/App.jsx'], new Set(['src/main.jsx'])).wrapper, null, 'kept when the site has that folder');
  const py = readFileSync(join(ROOT, '.github/scripts/unzip-safe.py'), 'utf8');
  assert.match(py, /wrapped and not \(dest and os\.path\.isdir\(os\.path\.join\(dest, entries\[0\]\)\)\)/);
});

test('junk files are ignored and two zips aimed at one place are flagged', () => {
  assert.deepEqual(cleanFiles(['a/', '__MACOSX/x', 'b/.DS_Store', 'c.txt', '../evil']), ['c.txt']);
  assert.equal(clashes([{ name: 'a.zip', targetIds: ['heavy:x'] }, { name: 'b.zip', targetIds: ['heavy:x'] }]).length, 1);
});

test('every wizard target has an inbox folder the zip inbox knows', () => {
  const sh = readFileSync(join(ROOT, '.github/scripts/zip-to-pr.sh'), 'utf8');
  for (const t of zipTargets().filter((x) => x.repo === 'jerm747-dev/Jerm747-apps')) {
    const key = t.inbox.split('/')[1];
    const m = new RegExp(`^\\s*${key}\\)\\s*echo "([^"]*)"`, 'm').exec(sh);
    assert.ok(m, `zip-to-pr.sh has no case for ${t.inbox}`);
    assert.equal(m[1], t.dest, `${t.inbox}: sites.js dest and zip-to-pr.sh disagree`);
  }
});
