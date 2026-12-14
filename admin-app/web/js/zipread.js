// Minimal ZIP reader for the upload wizard: lists entries from the central directory and
// unpacks single entries (stored or deflate) with the browser's DecompressionStream.
// Works in the Android WebView, desktop browsers and Node 18+. No ZIP64 (files over 4 GB).

import { cleanFiles } from './wizard-match.js';

export class ZipError extends Error {}

export function listZip(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  // End of central directory: signature 0x06054b50, within the last 64 KB + 22 bytes.
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new ZipError('Not a zip file (no end-of-archive record).');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  if (p === 0xffffffff || count === 0xffff) throw new ZipError('This zip uses the ZIP64 format, which the wizard can’t read.');
  const dec = new TextDecoder();
  const entries = [];
  for (let n = 0; n < count; n++) {
    if (p + 46 > b.length || dv.getUint32(p, true) !== 0x02014b50) throw new ZipError('The zip’s file list is damaged.');
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const size = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true);
    const offset = dv.getUint32(p + 42, true);
    const rawName = b.subarray(p + 46, p + 46 + nameLen);
    const name = (flags & 0x800 ? dec.decode(rawName) : latin1(rawName)).replace(/\\/g, '/');
    entries.push({ name, dir: name.endsWith('/'), size, csize, method, offset, encrypted: !!(flags & 1) });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function latin1(u8) {
  // Old zips from Windows use the DOS code page; ASCII names are the common case.
  let s = '';
  for (const c of u8) s += String.fromCharCode(c);
  return s;
}

export async function readEntry(bytes, entry) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const h = entry.offset;
  if (dv.getUint32(h, true) !== 0x04034b50) throw new ZipError(`Can't find ${entry.name} in the zip.`);
  if (entry.encrypted) throw new ZipError(`${entry.name} is password-protected.`);
  const start = h + 30 + dv.getUint16(h + 26, true) + dv.getUint16(h + 28, true);
  const data = b.subarray(start, start + entry.csize);
  if (entry.method === 0) return data.slice();
  if (entry.method !== 8) throw new ZipError(`${entry.name} uses a compression the wizard can't read.`);
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function readText(bytes, entry, max = 64 * 1024) {
  if (entry.size > max) return null;
  return new TextDecoder().decode(await readEntry(bytes, entry));
}

// Opens one zip: its file list, a README if there is one, and any zips inside it.
export async function openZip(name, bytes, from = null) {
  const entries = listZip(bytes);
  const files = entries.filter((e) => !e.dir).map((e) => e.name);
  const clean = cleanFiles(files);
  const readmeEntry = entries.filter((e) => !e.dir && /(^|\/)(readme|notes?|instructions?)[^/]*\.(md|txt)$/i.test(e.name))
    .sort((a, b) => a.name.split('/').length - b.name.split('/').length)[0];
  const readme = readmeEntry ? await readText(bytes, readmeEntry) : null;
  const zipEntries = entries.filter((e) => !e.dir && /\.zip$/i.test(e.name) && !/(^|\/)__MACOSX\//.test(e.name));
  const inner = [];
  for (const e of zipEntries) {
    try { inner.push(...await openZip(e.name.split('/').pop(), await readEntry(bytes, e), name)); } catch (err) { inner.push({ name: e.name.split('/').pop(), from: name, error: err.message }); }
  }
  // A zip that only carries other zips (plus notes) is a bundle: its zips are the real items.
  const other = clean.filter((f) => !/\.zip$/i.test(f) && f !== (readmeEntry && readmeEntry.name));
  const bundle = zipEntries.length > 0 && other.length === 0;
  const self = { name, from, bytes, size: bytes.length, files: clean.filter((f) => !/\.zip$/i.test(f)), readme, inner: zipEntries.map((e) => e.name.split('/').pop()), bundle };
  return [self, ...inner];
}

