// Music > Add a song. Pick an audio file, type the details, and the app pushes a throwaway
// branch song-upload/<song>-<time> to jerm747-player holding the audio and song.json. The repo's
// add-song.yml workflow adds it to the catalog, uploads the audio to the server, deploys the
// site and deletes the branch. See .github/ADD-SONG.md in jerm747-player.
import { UPLOAD_MAX_BYTES, UPLOAD_WARN_BYTES } from './github.js';

export const SONG_TYPES = [
  { id: 'vocals', label: 'Vocals' },
  { id: 'instrumentals', label: 'Instrumental' },
  { id: 'stems', label: 'Stem' },
  { id: 'extended', label: 'Extended' },
];
export const AUDIO_EXT = /\.(mp3|wav|m4a|aac|flac|ogg)$/i;

// Keeps the file name readable (spaces are fine in git) but drops path and unsafe characters.
export function audioFileName(name) {
  const base = String(name || '').split(/[\\/]/).pop();
  const cleaned = base.replace(/[:*?"<>|#%{}^~[\]`]+/g, ' ').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().replace(/^\.+/, '');
  return cleaned || 'song.mp3';
}

// song-upload/midnight-glide-20261214-013005 (UTC time, so two uploads never share a branch)
export function uploadBranch(title, fileName, now = new Date()) {
  const from = title || String(fileName || '').replace(AUDIO_EXT, '');
  const slug = from.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'song';
  const t = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  return `song-upload/${slug}-${t}`;
}

// The details the workflow reads (scripts/add-song.mjs in jerm747-player). Throws a readable message.
export function buildSongJson(values, fileName) {
  if (!AUDIO_EXT.test(fileName || '')) throw new Error('Pick an audio file: .mp3, .wav, .m4a, .aac, .flac or .ogg.');
  const title = String(values.title || '').trim();
  const artists = String(values.artists || '').split(/\s*[,&]\s*/).map((a) => a.trim()).filter(Boolean);
  const bpmText = String(values.bpm ?? '').trim();
  const bpm = bpmText === '' ? null : Number(bpmText);
  if (bpm !== null && !(bpm >= 20 && bpm <= 400)) throw new Error('BPM must be a number from 20 to 400.');
  const date = String(values.date || '').trim();
  if (date && !/^20\d{2}-\d{2}-\d{2}$/.test(date)) throw new Error('Date must look like 2026-12-13.');
  const album = String(values.album || '').trim();
  const trackText = String(values.trackNo ?? '').trim();
  const trackNo = trackText === '' ? null : Number(trackText);
  if (trackNo !== null && !(Number.isInteger(trackNo) && trackNo > 0 && trackNo < 1000)) throw new Error('Track number must be a whole number.');
  const out = { file: fileName };
  if (title) out.title = title;
  if (artists.length) out.artists = artists;
  if (album) out.project = album;
  if (trackNo) out.trackNo = trackNo;
  if (bpm !== null) out.bpm = bpm;
  if (date) out.date = date;
  out.types = SONG_TYPES.map((t) => t.id).filter((id) => values.types && values.types[id]);
  out.replace = !!values.replace;
  out.review = !!values.review;
  out.deploy = values.deploy !== false;
  return out;
}

// Pushes the branch. readBase64 turns the File into base64 (FileReader in the app).
export async function uploadSong(gh, repo, file, values, readBase64, now = new Date()) {
  const name = audioFileName(file.name);
  const song = buildSongJson(values, name);
  const branch = uploadBranch(song.title, name, now);
  const base64 = await readBase64(file);
  await gh.createBranchWithFiles(repo, branch, [
    { path: `song-upload/${name}`, base64 },
    { path: 'song-upload/song.json', text: JSON.stringify(song, null, 2) + '\n' },
  ], `Song upload: ${song.title || name}`);
  return { branch, song };
}

// The card on the Music page. ui = helpers from app.js.
export function renderSongUpload(site, gh, ui) {
  const { h, toast, guard, confirmBox, fileToBase64, onUploaded } = ui;
  const cfg = site.songUpload;
  const values = { types: {}, deploy: true };
  const field = (label, name, attrs = {}) => h('label', {}, label,
    h('input', { type: 'text', name, ...attrs, oninput: (e) => { values[name] = e.target.value; } }));
  const check = (label, onchange, checked = false, name) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', name, checked, onchange }), label);
  const fileInput = h('input', { type: 'file', name: 'song-file', accept: cfg.accept, 'aria-label': 'Song file' });
  const btn = h('button', { class: 'primary', id: 'add-song' }, cfg.label);
  const status = h('p', { class: 'muted small', id: 'song-status' });

  btn.addEventListener('click', () => guard(btn, async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return toast('Pick a song file first.', 'error');
    if (file.size > UPLOAD_MAX_BYTES) return toast(`That file is ${(file.size / 1048576).toFixed(0)} MB. The limit is ${UPLOAD_MAX_BYTES / 1048576} MB; an MP3 export is much smaller.`, 'error');
    buildSongJson(values, audioFileName(file.name)); // check the details before the long upload
    if (file.size > UPLOAD_WARN_BYTES && !(await confirmBox('Large file', `This is ${(file.size / 1048576).toFixed(0)} MB and may take a while on mobile data.`, 'Upload'))) return;
    btn.textContent = 'Uploading...';
    status.textContent = `Sending ${(file.size / 1048576).toFixed(1)} MB...`;
    const res = await uploadSong(gh, site.repo, file, values, fileToBase64);
    status.textContent = `Uploaded. "${res.song.title || file.name}" is being added (${res.branch}). ${res.song.review ? 'A pull request opens when it is ready.' : 'It goes live after the deploy finishes, in a few minutes.'}`;
    toast('Song uploaded. Watch Recent runs for "Add a song".', 'success');
    fileInput.value = '';
    if (onUploaded) onUploaded(res);
  }).finally(() => { btn.textContent = cfg.label; }));

  return h('section', { class: 'card song-upload' },
    h('h3', {}, cfg.label),
    fileInput,
    field('Title (blank = read it from the file name)', 'title', { autocomplete: 'off' }),
    field('Artists (comma separated, blank = Jerm747)', 'artists', { autocomplete: 'off' }),
    field('BPM', 'bpm', { inputmode: 'decimal' }),
    h('label', {}, 'Date made (blank = today)', h('input', { type: 'date', name: 'date', oninput: (e) => { values.date = e.target.value; } })),
    h('div', { class: 'type-row' }, h('span', { class: 'small' }, 'Types'),
      SONG_TYPES.map((t) => check(t.label, (e) => { values.types[t.id] = e.target.checked; }, false, `type-${t.id}`))),
    h('details', {}, h('summary', { class: 'small' }, 'More options'),
      field('Album (LIP = Letters In Purple)', 'album', { autocomplete: 'off' }),
      field('Track number', 'trackNo', { inputmode: 'numeric' }),
      check('Go live right away (deploy the site)', (e) => { values.deploy = e.target.checked; }, true, 'deploy'),
      check('Review first (open a pull request instead)', (e) => { values.review = e.target.checked; }, false, 'review'),
      check('Replace a file with the same name on the server', (e) => { values.replace = e.target.checked; }, false, 'replace')),
    btn, status,
    h('p', { class: 'muted small' }, `The audio goes straight to the server's audio/ folder, not into git. Keep a copy in your music folder on your PC too. ${site.repo} · ${cfg.workflow}`));
}
