// Assembles a 747 GP car from a raw Meshy Studio body and its Meshy parts. No Blender step.
// usage: node assemble-car.mjs <747gp folder> <meshy-studio folder> <fit.json> [--stats] [--debug out.glb]
// Writes <747gp>/<fit.out>. The fit sheet holds every number: how the Meshy body is turned and sized, where the wheels
// are (and the fused Meshy wheels cut away), the door, glass and lamp regions, door swing, and each part's size and place.
// Same idea as assemble-model-e.mjs, but the body comes straight from meshy-studio/output instead of an older game car.
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; S.useExperimentalFeatures = true;

const args = process.argv.slice(2), flag = k => { const i = args.indexOf(k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const [GAME, STUDIO, FITF] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1] === '--debug'));
const STATS = !!flag('--stats'), DEBUG = flag('--debug');
const FIT = JSON.parse(fs.readFileSync(FITF, 'utf8'));
const OUT = path.join(GAME, FIT.out);

// ---------- GLB helpers (same layout as assemble-model-e.mjs) ----------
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


// ---------- frame: turn the Meshy body into the car frame (metres, +x = driver's left, +y = up, +z = forward) ----------
// axes maps each car axis to a signed Meshy axis, e.g. { "x": "+z", "y": "+y", "z": "-x" } for a body whose nose points at -x.
function axisMap(ax) {
  const k = { x: 0, y: 1, z: 2 };
  return ['x', 'y', 'z'].map(a => { const s = ax[a]; return [k[s[1]], s[0] === '-' ? -1 : 1]; });
}
function turn(m, ax) {
  const M = axisMap(ax), n = m.pos.length / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const [s, g] = M[k]; P[i * 3 + k] = g * m.pos[i * 3 + s]; N[i * 3 + k] = g * m.nrm[i * 3 + s]; }
  return { ...m, pos: P, nrm: N };
}
function bounds(P) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); } return { mn, mx }; }

// ---------- body ----------
const BF = FIT.body;
let body = turn(readGLB(fs.readFileSync(path.join(STUDIO, BF.src))), BF.axes);
{ // size by overall length, centre on x and z, ground at y = 0 (plus lift), then the optional z shift
  const { mn, mx } = bounds(body.pos), s = BF.length / (mx[2] - mn[2]), sy = s * (BF.squashY || 1);
  const c = [(mx[0] + mn[0]) / 2, mn[1], (mx[2] + mn[2]) / 2], P = body.pos;
  for (let i = 0; i < P.length; i += 3) { P[i] = (P[i] - c[0]) * s; P[i + 1] = (P[i + 1] - c[1]) * sy + (BF.lift || 0); P[i + 2] = (P[i + 2] - c[2]) * s + (BF.zShift || 0); }
  if (BF.squashY && BF.squashY !== 1) { const Nn = body.nrm; for (let i = 0; i < Nn.length; i += 3) { Nn[i + 1] /= BF.squashY; const l = Math.hypot(Nn[i], Nn[i + 1], Nn[i + 2]) || 1; Nn[i] /= l; Nn[i + 1] /= l; Nn[i + 2] /= l; } }
  const b = bounds(P); console.log('body', BF.src, 'size', [0, 1, 2].map(k => (b.mx[k] - b.mn[k]).toFixed(3)).join(' x '), 'm');
}
if (BF.maxTris && body.idx.length / 3 > BF.maxTris) { const before = body.idx.length / 3; body = reduce(body, BF.maxTris); console.log(`body ${before} -> ${body.idx.length / 3} tris`); }
// wheel centres in the car frame
const WH = FIT.wheels, wheels = [];
for (const [end, w] of [['front', WH.front], ['rear', WH.rear]]) for (const side of [1, -1])
  wheels.push({ x: side * w.track / 2, y: w.r + (WH.drop || 0), z: w.z, r: w.r, w: w.w, front: end === 'front', side });

// regions: each is a list of tests; the first region whose test passes takes the triangle
const R = FIT.regions || {};
function inBox(b, x, y, z, nx, ny, nz) {
  const ax = Math.abs(x);
  if (b.side && Math.sign(x) !== b.side) return false;
  if (b.x && (x < b.x[0] || x > b.x[1])) return false;
  if (b.absX && (ax < b.absX[0] || ax > b.absX[1])) return false;
  if (b.y && (y < b.y[0] || y > b.y[1])) return false;
  if (b.z && (z < b.z[0] || z > b.z[1])) return false;
  if (b.out != null && Math.sign(x) * nx < b.out) return false;   // faces pointing outward (sideways) only
  if (b.ny && (ny < b.ny[0] || ny > b.ny[1])) return false;
  if (b.nz && (nz < b.nz[0] || nz > b.nz[1])) return false;
  // slanted edges: zFront/zRear can move with height (pillar rake): z < f0 - (y - y0) * rake
  if (b.front && z > b.front.z - Math.max(0, y - b.front.y) * b.front.rake) return false;
  if (b.rear && z < b.rear.z + Math.max(0, y - b.rear.y) * b.rear.rake) return false;
  return true;
}
const CUT = FIT.cut || {};
function classify(x, y, z, nx, ny, nz) {
  if (CUT.wheels) for (const w of wheels) { // fused Meshy wheels: inside the tyre cylinder, outboard of the arch liner
    const d = Math.hypot(y - w.y, z - w.z), ax = Math.abs(x);
    if (Math.sign(x) === w.side && d < w.r + CUT.wheels.pad && ax > Math.abs(w.x) - w.w / 2 - CUT.wheels.inboard) return 'cut';
  }
  for (const [name, list] of Object.entries(R)) for (const b of [].concat(list)) {
    const names = b.mirror ? [[name + 'L', 1], [name + 'R', -1]] : [[name, 0]];
    for (const [nm, sd] of names) if ((!sd || Math.sign(x) === sd) && inBox(b, x, y, z, nx, ny, nz)) return nm;
  }
  return 'body';
}
const P = body.pos, N = body.nrm, I = body.idx, NT = I.length / 3, buckets = {}, box = {};
for (let t = 0; t < NT; t++) {
  const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], C = [0, 1, 2].map(k => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3), Nn = [0, 1, 2].map(k => (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]) / 3);
  const g = classify(...C, ...Nn);
  (buckets[g] ||= []).push(a, b, c);
  const B = (box[g] ||= { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }); for (let k = 0; k < 3; k++) { B.min[k] = Math.min(B.min[k], C[k]); B.max[k] = Math.max(B.max[k], C[k]); }
}
const ORDER = ['body', ...Object.keys(buckets).filter(g => g !== 'body' && g !== 'cut' && !(FIT.dropGroups || []).includes(g)).sort()];
const idx = [], groups = {};
for (const g of ORDER) { const b = buckets[g] || []; groups[g] = [idx.length, b.length]; for (const v of b) idx.push(v); }
console.log('body split:', Object.keys(buckets).map(g => `${g} ${buckets[g].length / 3}`).join(', '));
if (STATS) console.log(JSON.stringify(box, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v));
if (STATS && body.base) { // albedo brightness inside each region: helps set the glass alpha thresholds
  const { data, info } = await sharp(body.base).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [g, b] of Object.entries(buckets)) {
    if (g === 'cut' || g === 'body') continue; const L = [];
    for (let i = 0; i < b.length; i += 3) { const u = (body.uv[b[i] * 2] + body.uv[b[i + 1] * 2] + body.uv[b[i + 2] * 2]) / 3, v = (body.uv[b[i] * 2 + 1] + body.uv[b[i + 1] * 2 + 1] + body.uv[b[i + 2] * 2 + 1]) / 3;
      const x = Math.min(info.width - 1, Math.max(0, Math.floor((u - Math.floor(u)) * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor((v - Math.floor(v)) * info.height))), o = (y * info.width + x) * 3;
      L.push(Math.max(data[o], data[o + 1], data[o + 2]) / 255); }
    L.sort((a, b) => a - b); console.log('albedo', g, [0.1, 0.25, 0.5, 0.75, 0.9].map(q => L[Math.floor(q * (L.length - 1))].toFixed(2)).join(' '));
  }
}
const btex = async (b, q, size) => b ? sharp(b).resize(size, size).jpeg({ quality: q, mozjpeg: true }).toBuffer() : null;
const TS = BF.tex || 2048;
const bodyImgs = await Promise.all([btex(body.base, 86, TS), btex(body.normal, 92, TS), btex(body.mr, 88, TS / 2)]);
const bodyGLB = writeGLB({ pos: P, nrm: N, uv: body.uv, idx: Uint32Array.from(idx) }, bodyImgs.filter(Boolean));
if (DEBUG) { // one GLB per region, coloured, to check the cut regions in a viewer
  fs.writeFileSync(DEBUG, JSON.stringify({ groups: Object.fromEntries(Object.entries(buckets).map(([g, b]) => [g, b])), pos: Array.from(P, v => +v.toFixed(4)), wheels }));
  fs.writeFileSync(DEBUG.replace(/\.json$/, '.glb'), bodyGLB.glb);
  console.log('debug written', DEBUG);
}

// lamp glow map: the lit parts of the Meshy albedo (white or pale lenses, red lamps) and black everywhere else.
// The game puts it on the head and tail lamp regions only, so paint, stripes and trim never glow.
async function glowMap(img, size) {
  if (!img) return null;
  const { data, info } = await sharp(img).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let k = 0;
    if (mx > 0.42 && mx - mn < 0.22) k = Math.min(1, (mx - 0.42) / 0.3);                 // white / pale lens
    else if (r > 0.3 && r > 1.7 * g && r > 1.5 * b) k = Math.min(1, (r - 0.3) / 0.35);     // red lamp
    out[i] = Math.round(255 * r * k / mx * Math.min(1, mx * 1.6)); out[i + 1] = Math.round(255 * g * k / mx * Math.min(1, mx * 1.6)); out[i + 2] = Math.round(255 * b * k / mx * Math.min(1, mx * 1.6));
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 88 }).toBuffer();
}
const glow = FIT.lamps && (FIT.lamps.head || FIT.lamps.tail) ? await glowMap(body.base, FIT.lamps.glowTex || 1024) : null;
// glass alpha map: the glazing regions are cut generously and the albedo decides what is see-through. Pale, grey texels
// (the painted glass) get partial alpha; the black paint, red trim and frames stay solid, so window edges follow the
// texture instead of the triangle edges.
async function glassAlpha(img, size, G) {
  if (!img) return null;
  const { data, info } = await sharp(img).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height), lo = G.lo ?? 0.09, hi = G.hi ?? 0.17, op = G.opacity ?? 0.36;
  for (let i = 0, j = 0; i < data.length; i += 3, j++) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, mx = Math.max(r, g, b), sat = mx - Math.min(r, g, b);
    let t = Math.min(1, Math.max(0, (mx - lo) / (hi - lo))); t = t * t * (3 - 2 * t); if (sat > 0.2) t = 0;
    out[j] = Math.round(255 * (1 - t * (1 - op)));
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 1 } }).jpeg({ quality: 90 }).toBuffer();
}
const galpha = FIT.glass ? await glassAlpha(body.base, FIT.glass.tex || 1024, FIT.glass) : null;

// door hinges: 'lift' (Model E style, up and forward) hinges at the upper front of the door; 'swing' (conventional,
// front-hinged) at the front edge, halfway up the door, on the outer skin.
const DOOR = FIT.door || null;
const hinge = s => {
  const d = box['door' + s], gl = box['glass' + s]; if (!d) return null;
  const ax = Math.max(Math.abs(d.min[0]), Math.abs(d.max[0])), sign = s === 'L' ? 1 : -1, front = Math.max(d.max[2], gl ? gl.max[2] : -9);
  if (DOOR && DOOR.style === 'swing') return [sign * (ax - (DOOR.inset || 0.03)), (d.min[1] + d.max[1]) / 2, front - (DOOR.inset || 0.03)];
  return [sign * Math.min(ax, 0.9), Math.max(gl ? gl.max[1] : d.max[1], d.max[1]) - 0.02, front - 0.02];
};

// ---------- parts ----------
const parts = {};
for (const p of FIT.parts || []) {
  const f = path.join(STUDIO, p.src);
  if (!fs.existsSync(f)) { console.warn('missing part', p.src); continue; }
  let m = readGLB(fs.readFileSync(f)); const before = m.idx.length / 3;
  if (p.maxTris && before > p.maxTris) m = reduce(m, p.maxTris);
  const jpg = (b, q) => b ? sharp(b).resize(p.tex, p.tex).jpeg({ quality: q, mozjpeg: true }).toBuffer() : null;
  const imgs = await Promise.all([jpg(m.base, 84), jpg(m.mr, 88), jpg(m.normal, 92)]);
  const w = writeGLB(m, imgs.filter(Boolean));
  parts[p.id] = { b: w.glb.toString('base64'), min: w.min.map(v => +v.toFixed(4)), max: w.max.map(v => +v.toFixed(4)), maps: ['base', imgs[1] && 'mr', imgs[2] && 'normal'].filter(Boolean) };
  console.log(`${p.id}: ${before} -> ${m.idx.length / 3} tris, ${p.tex}px, ${(w.glb.length / 1e6).toFixed(2)} MB`);
}
const r3 = v => +v.toFixed(3);
const data = {
  id: FIT.id, name: FIT.name,
  body: { b: bodyGLB.glb.toString('base64'), groups, hinge: DOOR ? { L: hinge('L'), R: hinge('R') } : null,
    box: Object.fromEntries(Object.entries(box).filter(([g]) => g !== 'cut').map(([g, b]) => [g, { min: b.min.map(r3), max: b.max.map(r3) }])),
    glow: glow ? glow.toString('base64') : null, glassAlpha: galpha ? galpha.toString('base64') : null },
  wheels: wheels.map(w => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, typeof v === 'number' ? r3(v) : v]))),
  parts,
  fit: { door: DOOR, wheel: FIT.wheel, glass: FIT.glass || null, lamps: FIT.lamps || null, cam: FIT.cam || null, cabin: FIT.cabin || null, paint: FIT.paint || null,
    parts: (FIT.parts || []).map(({ id, role, attach, spin, axis, size, sizeAxis, at, steer, end }) => ({ id, role, attach, spin, axis, size, sizeAxis, at, steer, end })) },
};
fs.writeFileSync(OUT, `// ${FIT.name}, assembled by jerm747-dev/tools/747gp/assemble-car.mjs from meshy-studio/${BF.src} and its Meshy parts.\n` +
  `// Do not hand-edit: change tools/747gp/${path.basename(FITF)} and re-run.\n(window.__GPCAR=window.__GPCAR||{})[${JSON.stringify(FIT.id)}]=${JSON.stringify(data)};\n`);
if (data.body.hinge && data.body.hinge.L) console.log(`hinges L ${data.body.hinge.L.map(v => v.toFixed(2))} R ${data.body.hinge.R.map(v => v.toFixed(2))}`);
console.log(`wrote ${OUT} ${(fs.statSync(OUT).size / 1e6).toFixed(2)} MB`);
