// Assembles the Model E (Cinder Wyvern Rev E) from the game body and the Meshy Studio parts. No Blender step.
// usage: node assemble-model-e.mjs <747gp folder> <meshy-studio folder> [fit.json] [--stats]
// Writes <747gp>/cars/model-e.js. Edit model-e.fit.json (positions, sizes, door swing, cut regions) and re-run.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import sharp from 'sharp';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; S.useExperimentalFeatures = true;

const [GAME, STUDIO, FITF = new URL('./model-e.fit.json', import.meta.url).pathname] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const STATS = process.argv.includes('--stats');
const FIT = JSON.parse(fs.readFileSync(FITF, 'utf8'));
const OUT = path.join(GAME, 'cars/model-e.js');

// ---------- GLB helpers (same layout as pack-props.mjs) ----------
function readGLB(buf) {
  const jl = buf.readUInt32LE(12), js = JSON.parse(buf.subarray(20, 20 + jl).toString().replace(/[\0 ]+$/, '')), bs = 20 + jl + 8;
  const P = js.meshes[0].primitives[0], A = js.accessors, bv = js.bufferViews;
  const raw = i => { const v = bv[A[i].bufferView], o = bs + (v.byteOffset || 0) + (A[i].byteOffset || 0); return buf.subarray(o, o + v.byteLength - (A[i].byteOffset || 0)); };
  const view = i => { const v = bv[i]; return buf.subarray(bs + (v.byteOffset || 0), bs + (v.byteOffset || 0) + v.byteLength); };
  const img = t => t ? view(js.images[js.textures ? js.textures[t.index].source : t.index].bufferView) : null;
  const M = js.materials ? js.materials[P.material || 0] : {}, pbr = M.pbrMetallicRoughness || {};
  const pos = A[P.attributes.POSITION], it = A[P.indices].componentType;
  const copy = (b, T, n) => new T(b.buffer.slice(b.byteOffset, b.byteOffset + n * T.BYTES_PER_ELEMENT));
  return { pos: copy(raw(P.attributes.POSITION), Float32Array, pos.count * 3), nrm: copy(raw(P.attributes.NORMAL), Float32Array, pos.count * 3),
    uv: copy(raw(P.attributes.TEXCOORD_0), Float32Array, pos.count * 2), idx: Uint32Array.from(copy(raw(P.indices), it === 5123 ? Uint16Array : Uint32Array, A[P.indices].count)),
    base: img(pbr.baseColorTexture), mr: img(pbr.metallicRoughnessTexture), normal: img(M.normalTexture), js };
}
function writeGLB(m, images) {
  const parts = [], views = []; let off = 0;
  const add = b => { b = Buffer.from(b.buffer ? Buffer.from(b.buffer, b.byteOffset, b.byteLength) : b); const pad = (4 - (b.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length }); parts.push(b, Buffer.alloc(pad)); off += b.length + pad; return views.length - 1; };
  const n = m.pos.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = m.pos[i * 3 + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
  const small = n < 65536, IX = small ? Uint16Array.from(m.idx) : Uint32Array.from(m.idx);
  const acc = [
    { bufferView: add(m.pos), componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx },
    { bufferView: add(m.nrm), componentType: 5126, count: n, type: 'VEC3' },
    { bufferView: add(m.uv), componentType: 5126, count: n, type: 'VEC2' },
    { bufferView: add(IX), componentType: small ? 5123 : 5125, count: IX.length, type: 'SCALAR' },
  ];
  const json = { asset: { version: '2.0', generator: '747 GP Model E assembler' }, buffers: [{ byteLength: 0 }], bufferViews: views, accessors: acc,
    images: images.map(d => ({ bufferView: add(d), mimeType: 'image/jpeg' })), meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3 }] }], nodes: [{ mesh: 0 }], scenes: [{ nodes: [0] }], scene: 0 };
  json.buffers[0].byteLength = off;
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(parts), head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const c = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
  return { glb: Buffer.concat([head, c(js.length, 0x4e4f534a), js, c(bin.length, 0x004e4942), bin]), min: mn, max: mx };
}
function reduce(m, target) {
  const nv = m.pos.length / 3, attr = new Float32Array(nv * 5);
  for (let v = 0; v < nv; v++) { attr.set(m.nrm.subarray(v * 3, v * 3 + 3), v * 5); attr[v * 5 + 3] = m.uv[v * 2]; attr[v * 5 + 4] = m.uv[v * 2 + 1]; }
  const [idx] = S.simplifyWithAttributes(m.idx, m.pos, 3, attr, 5, [0.5, 0.5, 0.5, 1, 1], null, target * 3, 0.15, []);
  const remap = new Int32Array(nv).fill(-1), out = []; let n = 0;
  for (const v of idx) { if (remap[v] < 0) remap[v] = n++; out.push(remap[v]); }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let v = 0; v < nv; v++) { const r = remap[v]; if (r < 0) continue; P.set(m.pos.subarray(v * 3, v * 3 + 3), r * 3); N.set(m.nrm.subarray(v * 3, v * 3 + 3), r * 3); U.set(m.uv.subarray(v * 2, v * 2 + 2), r * 2); }
  return { ...m, pos: P, nrm: N, uv: U, idx: Uint32Array.from(out) };
}

// ---------- body: load, drop the wheels, split doors / glass / baked mirrors and wing ----------
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(GAME, FIT.body.src), 'utf8'), ctx);
const bodyKey = Object.keys(ctx.window.__CARS)[0];
const body = readGLB(Buffer.from(ctx.window.__CARS[bodyKey], 'base64'));
const cut = ctx.window.__CARCUT[FIT.body.cut];
const drop = new Set(new Uint32Array(Uint8Array.from(Buffer.from(cut.drop, 'base64')).buffer));
const R = FIT.regions, D = R.door;
const zf = y => y < D.belt ? D.front : D.front - (y - D.belt) * D.aPillarRake;
const zr = y => y < D.belt ? D.rear : D.rear + (y - D.belt) * D.cPillarRake;
function classify(x, y, z, nx, ny, nz) {
  const ax = Math.abs(x), side = x > 0 ? 'L' : 'R';
  if (z < R.wing.zBelow && (y > R.wing.yAbove || (y > R.wing.endplateYAbove && ax > R.wing.endplateAbsX))) return 'wing';
  if (y > R.mirror.yAbove && ax > R.mirror.absXAbove && z > R.mirror.zFrom && z < R.mirror.zTo) return 'mirror';
  const out = x * nx > 0;
  if (y >= D.belt && y < D.top && z < zf(y) && z > zr(y) && out && Math.abs(nx) > 0.35) return 'glass' + side;
  if (ax > D.absXAbove && y > D.bottom && y < D.belt + 0.06 && z > zr(y) && z < zf(y) && x * nx > -0.05) return 'door' + side;
  const W = R.windshield;
  if (y > W.yAbove && ax < W.absXBelow && z > W.zFrom && z < W.zTo && ny > W.nyAbove && nz > W.nzAbove) return 'windshield';
  return 'body';
}
const P = body.pos, N = body.nrm, I = body.idx, NT = I.length / 3;
const buckets = {}, box = {};
for (let t = 0; t < NT; t++) {
  if (drop.has(t)) continue;
  const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], C = [0, 1, 2].map(k => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3), Nn = [0, 1, 2].map(k => (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]) / 3);
  const g = classify(...C, ...Nn);
  (buckets[g] ||= []).push(a, b, c);
  const B = (box[g] ||= { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }); for (let k = 0; k < 3; k++) { B.min[k] = Math.min(B.min[k], C[k]); B.max[k] = Math.max(B.max[k], C[k]); }
}
// door = lower skin + its window; mirrors and wing are replaced by the Meshy parts
const ORDER = ['body', 'doorL', 'glassL', 'doorR', 'glassR', 'windshield'];
const idx = [], groups = {};
for (const g of ORDER) { const b = buckets[g] || []; groups[g] = [idx.length, b.length]; for (const v of b) idx.push(v); }
const hinge = s => { const d = box['door' + s], gl = box['glass' + s]; return [ (s === 'L' ? 1 : -1) * Math.min(Math.max(Math.abs(d.min[0]), Math.abs(d.max[0])), 0.9), Math.max(gl ? gl.max[1] : d.max[1], d.max[1]) - 0.02, Math.max(d.max[2], gl ? gl.max[2] : -9) - 0.02 ]; };
const bodyGLB = writeGLB({ pos: P, nrm: N, uv: body.uv, idx: Uint32Array.from(idx) }, [body.base, body.normal, body.mr].filter(Boolean));
const tri = g => (buckets[g] || []).length / 3;
console.log('body split:', Object.keys(buckets).map(g => `${g} ${tri(g)}`).join(', '));
if (STATS) console.log(JSON.stringify(box, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v));

// ---------- parts ----------
const parts = {};
for (const p of FIT.parts) {
  const f = path.join(STUDIO, 'output/747GP', p.src);
  let m = readGLB(fs.readFileSync(f)); const before = m.idx.length / 3;
  if (p.maxTris && before > p.maxTris) m = reduce(m, p.maxTris);
  const jpg = (b, q) => b ? sharp(b).resize(p.tex, p.tex).jpeg({ quality: q, mozjpeg: true }).toBuffer() : null;
  const imgs = (await Promise.all([jpg(m.base, 84), jpg(m.mr, 88), jpg(m.normal, 92)]));
  const w = writeGLB(m, imgs.filter(Boolean));
  parts[p.id] = { b: w.glb.toString('base64'), min: w.min.map(v => +v.toFixed(4)), max: w.max.map(v => +v.toFixed(4)), maps: ['base', imgs[1] && 'mr', imgs[2] && 'normal'].filter(Boolean) };
  console.log(`${p.id}: ${before} -> ${m.idx.length / 3} tris, ${p.tex}px, ${(w.glb.length / 1e6).toFixed(2)} MB`);
}
const tex = {};
for (const [k, rel] of Object.entries(FIT.textures || {})) {
  const f = path.join(STUDIO, rel); if (!fs.existsSync(f)) { console.warn('missing texture', rel); continue; }
  tex[k] = (k === 'gauge' ? await sharp(f).resize(512).png().toBuffer() : await sharp(f).resize(512, 512).jpeg({ quality: 84 }).toBuffer()).toString('base64');
  tex[k + 'Type'] = k === 'gauge' ? 'image/png' : 'image/jpeg';
}
const data = { body: { b: bodyGLB.glb.toString('base64'), groups, hinge: { L: hinge('L'), R: hinge('R') }, box }, wheels: cut.wheels, parts, tex,
  fit: { door: FIT.door, wheel: FIT.wheel, parts: FIT.parts.map(({ id, attach, spin, axis, size, sizeAxis, at }) => ({ id, attach, spin, axis, size, sizeAxis, at })) } };
fs.writeFileSync(OUT, `// Model E (Cinder Wyvern Rev E), assembled by jerm747-dev/tools/747gp/assemble-model-e.mjs from cars/hyper.js and meshy-studio/output/747GP.\n` +
  `// Do not hand-edit: change tools/747gp/model-e.fit.json and re-run.\nwindow.__MODEL_E=${JSON.stringify(data)};\n`);
console.log(`hinges L ${data.body.hinge.L.map(v => v.toFixed(2))} R ${data.body.hinge.R.map(v => v.toFixed(2))}\nwrote ${OUT} ${(fs.statSync(OUT).size / 1e6).toFixed(2)} MB`);
