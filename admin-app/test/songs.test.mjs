import test from 'node:test';
import assert from 'node:assert/strict';
import { audioFileName, uploadBranch, buildSongJson, uploadSong } from '../web/js/songs.js';
import { createClient } from '../web/js/github.js';
import { SITES } from '../web/js/sites.js';

test('file names keep spaces but lose paths and unsafe characters', () => {
  assert.equal(audioFileName('C:\\Music\\Freedom House 011 B90pm.mp3'), 'Freedom House 011 B90pm.mp3');
  assert.equal(audioFileName('a?b#c.wav'), 'a b c.wav');
  assert.equal(audioFileName('..hidden.mp3'), 'hidden.mp3');
});

test('upload branch names are unique per second and safe', () => {
  const at = new Date('2026-12-14T01:30:05Z');
  assert.equal(uploadBranch('Midnight Glide!', 'x.mp3', at), 'song-upload/midnight-glide-20261214-013005');
  assert.equal(uploadBranch('', 'Freedom House 011.mp3', at), 'song-upload/freedom-house-011-20261214-013005');
});

test('song details: only what was typed, with checks', () => {
  assert.deepEqual(buildSongJson({}, 'a.mp3'), { file: 'a.mp3', types: [], replace: false, review: false, deploy: true });
  assert.deepEqual(buildSongJson({ title: ' T ', artists: 'A, B & C', bpm: '120', date: '2026-12-13', album: 'LIP', trackNo: '4', types: { stems: true, vocals: false }, review: true, deploy: false }, 'a.wav'),
    { file: 'a.wav', title: 'T', artists: ['A', 'B', 'C'], project: 'LIP', trackNo: 4, bpm: 120, date: '2026-12-13', types: ['stems'], replace: false, review: true, deploy: false });
  assert.throws(() => buildSongJson({}, 'a.zip'), /audio file/);
  assert.throws(() => buildSongJson({ bpm: 'fast' }, 'a.mp3'), /BPM/);
  assert.throws(() => buildSongJson({ date: '12/13/2026' }, 'a.mp3'), /Date/);
});

test('uploadSong makes one commit on a new branch off main', async () => {
  const calls = [];
  const replies = { 'GET /git/ref/heads/main': { object: { sha: 'p' } }, 'GET /git/commits/p': { tree: { sha: 't' } }, 'POST /git/blobs': { sha: 'b' }, 'POST /git/trees': { sha: 't2' }, 'POST /git/commits': { sha: 'c' }, 'POST /git/refs': {} };
  const fetchImpl = async (url, init) => {
    const path = new URL(url).pathname.replace('/repos/jerm747-dev/jerm747-player', '');
    calls.push({ key: `${init.method} ${path}`, body: init.body && JSON.parse(init.body) });
    return { ok: true, status: 201, text: async () => JSON.stringify(replies[`${init.method} ${path}`]) };
  };
  const gh = createClient({ token: 'x', fetchImpl });
  const res = await uploadSong(gh, 'jerm747-dev/jerm747-player', { name: 'Song.mp3' }, { title: 'Song' }, async () => 'QUJD', new Date('2026-12-14T00:00:00Z'));
  assert.equal(res.branch, 'song-upload/song-20261214-000000');
  assert.deepEqual(calls.map((c) => c.key), ['GET /git/ref/heads/main', 'GET /git/commits/p', 'POST /git/blobs', 'POST /git/trees', 'POST /git/commits', 'POST /git/refs']);
  assert.deepEqual(calls[2].body, { content: 'QUJD', encoding: 'base64' });
  assert.deepEqual(calls[4].body.parents, ['p']);
  assert.deepEqual(calls[5].body, { ref: 'refs/heads/song-upload/song-20261214-000000', sha: 'c' });
});

test('only the Music site has Add a song, and it watches add-song.yml', () => {
  const withSongs = SITES.filter((s) => s.songUpload);
  assert.deepEqual(withSongs.map((s) => s.id), ['music']);
  assert.equal(withSongs[0].repo, 'jerm747-dev/jerm747-player');
  assert.ok(withSongs[0].watch.includes(withSongs[0].songUpload.workflow));
  assert.ok(withSongs[0].prBranches.includes('song/'));
});
