import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDeployNotice, deployNotices, readVersions, apkVersion, releaseVersion, isNewer } from '../web/js/deploys.js';
import { SITES } from '../web/js/sites.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

test('reads the deploy file list notice written by ftp-upload.sh', () => {
  const n = parseDeployNotice('files 3 of 120\nindex.html\nassets/a.js\nb 100%.js');
  assert.deepEqual(n, { count: 3, total: 120, dry: false, files: ['index.html', 'assets/a.js', 'b 100%.js'], more: 0 });
  const d = parseDeployNotice('files 405 of 405 (dry run, nothing uploaded)\nf1\n... and 5 more');
  assert.equal(d.dry, true);
  assert.equal(d.more, 5);
  assert.equal(parseDeployNotice('something else'), null);
  assert.equal(deployNotices([{ title: 'Other', message: 'files 1 of 1' }, { title: 'Deploy files', message: 'files 0 of 9' }]).length, 1);
});

test('the notice format matches what ftp-upload.sh prints', () => {
  const sh = readFileSync(join(ROOT, '.github/scripts/ftp-upload.sh'), 'utf8');
  assert.match(sh, /::notice title=Deploy files::/);
  assert.match(sh, /printf 'files %s of %s%s\\n'/);
  assert.match(sh, /\.\.\. and \$\(\(COUNT-400\)\) more/);
});

test('version readers', () => {
  assert.deepEqual(readVersions({ label: 'Site', read: 'json:version' }, '{"version":"2.1.1"}'), [{ label: 'Site', version: '2.1.1', date: '' }]);
  assert.equal(readVersions({ label: 'GP', read: 'line:Version:' }, '747 GP\nVersion: 1.3.25\nDate: 2026-12-04')[0].version, '1.3.25');
  assert.equal(readVersions({ label: 'GP', read: 'line:Version:' }, '747 GP\nVersion: 1.3.25\nDate: 2026-12-04')[0].date, '2026-12-04');
  assert.equal(readVersions({ label: 'x', read: 'json:version' }, 'not json')[0].version, '');
});

test('747 Heavy versions come from its library.json (site and each game)', () => {
  const heavy = SITES.find((s) => s.id === 'heavy');
  const text = readFileSync(join(ROOT, heavy.versions[0].path), 'utf8');
  const [site] = readVersions(heavy.versions[0], text);
  assert.equal(site.version, '0.2.2 HD');
  const games = readVersions(heavy.versions[1], text);
  assert.ok(games.some((g) => g.label.startsWith('747 GP') && /^\d/.test(g.version)));
  assert.ok(games.some((g) => g.label.startsWith('Wave Run') && /^\d/.test(g.version)));
});

test('every version source in this repo exists and yields a version', () => {
  for (const s of SITES.filter((x) => x.repo === 'jerm747-dev/Jerm747-apps')) {
    for (const v of s.versions || []) {
      const rows = readVersions(v, readFileSync(join(ROOT, v.path), 'utf8'));
      for (const r of rows) assert.ok(r.version, `${s.id}: ${r.label} has no version`);
    }
  }
});

test('APK version from the user agent, release name, and update check', () => {
  assert.equal(apkVersion('Mozilla/5.0 (Linux; Android 14) ... Chrome/131 Mobile Safari/537.36 HoverDeck/0.3.15-debug'), '0.3.15-debug');
  assert.equal(apkVersion('Mozilla/5.0 Chrome'), null);
  assert.equal(releaseVersion('747 Hover Deck v0.3.21'), '0.3.21');
  assert.ok(isNewer('0.3.15-debug', '0.3.21'));
  assert.ok(!isNewer('0.3.21', '0.3.21'));
  assert.ok(isNewer('0.3.9', '0.3.10'));
  assert.ok(!isNewer('0.4.1', '0.3.99'));
});
