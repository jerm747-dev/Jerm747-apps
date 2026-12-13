// Builds the low-poly race LOD of a 747 GP car from its in-game high-poly file.
// usage: node make-lod.mjs <gameDir> <carId> <bodyTris> <wheelTris> <texSize>
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import sharp from 'sharp';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const [gameDir, id, bodyT = '20000', wheelT = '2500', texS = '1024'] = process.argv.slice(2);
const BODY_T = +bodyT, WHEEL_T = +wheelT, TEX = +texS;
await S.ready; S.useExperimentalFeatures = true;

function loadJs(file) { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx); return ctx.window; }

function readGLB(buf) {
  const jl = buf.readUInt32LE(12), js = JSON.parse(buf.subarray(20, 20 + jl).toString());
  const bs = 20 + jl + 8, bv = js.bufferViews, a = js.accessors;
  const view = (i, T, c) => { const v = bv[a[i].bufferView]; const b = buf.subarray(bs + v.byteOffset, bs + v.byteOffset + a[i].count * c * T.BYTES_PER_ELEMENT); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  return {
    pos: view(0, Float32Array, 3), nrm: view(1, Float32Array, 3), uv: view(2, Float32Array, 2),
    idx: Uint32Array.from(view(3, a[3].componentType === 5123 ? Uint16Array : Uint32Array, 1)),
    images: js.images.map(im => { const v = bv[im.bufferView]; return { mime: im.mimeType, data: buf.subarray(bs + v.byteOffset, bs + v.byteOffset + v.byteLength) }; }),
  };
}

// drop listed triangles, then keep only the vertices still used
function compact(m, drop) {
  const n = m.idx.length / 3, keep = new Uint8Array(n).fill(1);
  if (drop) for (const t of drop) keep[t] = 0;
  const remap = new Int32Array(m.pos.length / 3).fill(-1), idx = [];
  let nv = 0;
  for (let t = 0; t < n; t++) if (keep[t]) for (let k = 0; k < 3; k++) { const v = m.idx[t * 3 + k]; if (remap[v] < 0) remap[v] = nv++; idx.push(remap[v]); }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  for (let v = 0; v < remap.length; v++) { const r = remap[v]; if (r < 0) continue; pos.set(m.pos.subarray(v * 3, v * 3 + 3), r * 3); nrm.set(m.nrm.subarray(v * 3, v * 3 + 3), r * 3); uv.set(m.uv.subarray(v * 2, v * 2 + 2), r * 2); }
  return { ...m, pos, nrm, uv, idx: Uint32Array.from(idx) };
}

function simplify(m, targetTris) {
  const target = Math.min(m.idx.length, targetTris * 3);
  // normals and UVs weigh in so seams and creases survive
  const attr = new Float32Array((m.pos.length / 3) * 5);
  for (let v = 0; v < m.pos.length / 3; v++) { attr.set(m.nrm.subarray(v * 3, v * 3 + 3), v * 5); attr[v * 5 + 3] = m.uv[v * 2]; attr[v * 5 + 4] = m.uv[v * 2 + 1]; }
  let [idx, err] = S.simplifyWithAttributes(m.idx, m.pos, 3, attr, 5, [0.5, 0.5, 0.5, 1, 1], null, target, 0.05, []);
  if (idx.length > target * 1.15) [idx, err] = S.simplify(m.idx, m.pos, 3, target, 0.08, []);
  return compact({ ...m, idx: Uint32Array.from(idx) }, null);
}

async function shrink(img, size) {
  const meta = await sharp(img.data).metadata();
  const s = Math.min(size, meta.width);
  return { mime: 'image/jpeg', data: await sharp(img.data).resize(s, s).jpeg({ quality: 82, mozjpeg: true }).toBuffer() };
}

function writeGLB(m) {
  const parts = [], views = [];
  let off = 0;
  const add = b => { const pad = (4 - (b.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length }); parts.push(b, Buffer.alloc(pad)); off += b.length + pad; return views.length - 1; };
  const nv = m.pos.length / 3, small = nv < 65536;
  const I = small ? Uint16Array.from(m.idx) : m.idx;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], m.pos[i]); mx[i % 3] = Math.max(mx[i % 3], m.pos[i]); }
  const acc = [
    { bufferView: add(Buffer.from(m.pos.buffer)), componentType: 5126, count: nv, type: 'VEC3', min: mn, max: mx },
    { bufferView: add(Buffer.from(m.nrm.buffer)), componentType: 5126, count: nv, type: 'VEC3' },
    { bufferView: add(Buffer.from(m.uv.buffer)), componentType: 5126, count: nv, type: 'VEC2' },
    { bufferView: add(Buffer.from(I.buffer)), componentType: small ? 5123 : 5125, count: I.length, type: 'SCALAR' },
  ];
  const images = m.images.map(im => ({ bufferView: add(im.data), mimeType: im.mime }));
  const json = { asset: { version: '2.0', generator: '747 GP LOD builder' }, buffers: [{ byteLength: off }], bufferViews: views, accessors: acc, images,
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3 }] }], nodes: [{ mesh: 0 }], scenes: [{ nodes: [0] }], scene: 0 };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(parts);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const c = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
  return Buffer.concat([head, c(js.length, 0x4e4f534a), js, c(bin.length, 0x004e4942), bin]);
}

const carW = loadJs(path.join(gameDir, 'cars', id + '.js'));
const body = readGLB(Buffer.from(carW.__CARS[id], 'base64'));
const cut = carW.__CARCUT && carW.__CARCUT[id];
const drop = cut ? new Uint32Array(Buffer.from(cut.drop, 'base64').buffer.slice(0)) : null;
const before = body.idx.length / 3;
let lod = simplify(compact(body, drop), BODY_T);
lod.images = await Promise.all(body.images.map(im => shrink(im, TEX)));
const out = { body: writeGLB(lod).toString('base64'), wheels: cut ? cut.wheels : [], wheelSet: {} };
const report = [`${id} body: ${before} tris (high) -> ${lod.idx.length / 3} tris (low), textures ${TEX}px`];

const wheelSet = { hyper: 'silver', gt: 'gunmetal', kart: 'kart' }[id] || 'silver';
for (const end of ['front', 'rear']) {
  const wid = `${wheelSet}_${end}`, ww = loadJs(path.join(gameDir, 'cars', 'wheels', wid + '.js')).__WHEELS[wid];
  const wm = readGLB(Buffer.from(ww.b, 'base64')), wb = wm.idx.length / 3;
  const wl = simplify(compact(wm, null), WHEEL_T);
  wl.images = await Promise.all(wm.images.map(im => shrink(im, 512)));
  out.wheelSet[end] = { b: writeGLB(wl).toString('base64'), w: ww.w };
  report.push(`${wid}: ${wb} -> ${wl.idx.length / 3} tris`);
}
const file = path.join(gameDir, 'cars', id + '-lod.js');
fs.writeFileSync(file, `// ${id} race LOD (rivals and distance) — built from cars/${id}.js by make-lod.mjs\n` +
  `window.__CARS_LOD=window.__CARS_LOD||{};window.__CARS_LOD[${JSON.stringify(id)}]=${JSON.stringify(out)};\n`);
report.push(`wrote ${file} ${(fs.statSync(file).size / 1e6).toFixed(2)} MB`);
console.log(report.join('\n'));
