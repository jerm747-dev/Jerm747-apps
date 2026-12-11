// Library: everything kept in this browser (IndexedDB), so work on the web isn't lost.
//   Projects       - named saves you make with "Save to library"; Save again updates the same entry
//   Restore points - automatic snapshots of the open project while you work (every few minutes
//                    when something changed, plus before New / Open / Demo replace it); last 12 kept
//   Exports        - every .mid, .mp3 and .mlane you export, so you can download it again; last 20 kept
// The open project itself is also autosaved to localStorage on every edit (model.js).
const DB = 'midilane', VER = 1, STORES = ['projects', 'snaps', 'exports'];
const KEEP = { snaps: 12, exports: 20 };
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') { rej(new Error('This browser can’t keep a library.')); return; }
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => STORES.forEach((s) => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error('The library couldn’t open.'));
  }).catch((e) => { dbP = null; throw e; });
  return dbP;
}
const tx = async (store, mode, fn) => {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), s = t.objectStore(store); let out;
    const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Storage is full.'));
  });
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const all = (store) => tx(store, 'readonly', (s) => s.getAll()).then((l) => (l || []).sort((a, b) => b.at - a.at));
async function trim(store) {
  const l = await all(store);
  for (const x of l.slice(KEEP[store])) await tx(store, 'readwrite', (s) => s.delete(x.id));
}
const summary = (p) => ({ name: p.name || 'Untitled', bpm: p.bpm, bars: p.bars, tracks: p.tracks.length, notes: p.tracks.reduce((a, t) => a + t.notes.length, 0) });

// ---------- projects ----------
export const listProjects = () => all('projects');
/** Save the project under its name. Same name again: updates that entry. */
export async function saveProject(p, json) {
  const l = await listProjects(), same = l.find((x) => x.name === (p.name || 'Untitled'));
  const rec = { id: same?.id || uid(), at: Date.now(), json, ...summary(p) };
  await tx('projects', 'readwrite', (s) => s.put(rec));
  return { ...rec, updated: !!same };
}
export const getProject = (id) => tx('projects', 'readonly', (s) => s.get(id));
export const deleteProject = (id) => tx('projects', 'readwrite', (s) => s.delete(id));

// ---------- restore points ----------
export const listSnaps = () => all('snaps');
export const getSnap = (id) => tx('snaps', 'readonly', (s) => s.get(id));
let lastSnap = '';
/** why: 'auto' | 'before new' | 'before open' ... Skips when nothing changed since the last one. */
export async function snapshot(p, json, why = 'auto') {
  if (!p.tracks.some((t) => t.notes.length)) return null;
  const body = JSON.stringify(p.tracks.map((t) => t.notes)) + p.bpm + p.bars + p.name;
  if (body === lastSnap) return null;
  lastSnap = body;
  const rec = { id: uid(), at: Date.now(), why, json, ...summary(p) };
  await tx('snaps', 'readwrite', (s) => s.put(rec));
  await trim('snaps');
  return rec;
}

// ---------- exports ----------
export const listExports = () => all('exports');
export const getExport = (id) => tx('exports', 'readonly', (s) => s.get(id));
export const deleteExport = (id) => tx('exports', 'readwrite', (s) => s.delete(id));
export async function addExport(name, bytes, kind) {
  const rec = { id: uid(), at: Date.now(), name, kind, size: bytes.length, bytes: new Uint8Array(bytes) };
  try { await tx('exports', 'readwrite', (s) => s.put(rec)); await trim('exports'); } catch { /* full: the download still happened */ }
  return rec;
}

export function when(at) {
  const d = new Date(at), now = new Date(), mins = Math.round((now - d) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const sameDay = d.toDateString() === now.toDateString();
  return (sameDay ? 'today ' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ') + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
export const size = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB');
