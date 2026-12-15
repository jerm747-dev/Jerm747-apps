// Packs Meshy Studio prop GLBs into one JS file for the proving straight, with game-sized textures.
// usage: node pack-props.mjs [--venue=<trackId>] <out.js> <name=file.glb@texSize[@maxTris]> ...
// With --venue the file fills window.__VENUE_PROPS[<trackId>] (venues/<trackId>/props.js, loaded by visuals/venue.js)
// instead of window.__QC_PROPS.
import fs from 'fs';
import sharp from 'sharp';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; S.useExperimentalFeatures = true;

const args = process.argv.slice(2), venue = (args.find(a => a.startsWith('--venue=')) || '').slice(8);
const [out, ...jobs] = args.filter(a => !a.startsWith('--'));
function readGLB(buf) {
  const jl = buf.readUInt32LE(12), js = JSON.parse(buf.subarray(20, 20 + jl).toString()), bs = 20 + jl + 8;
  const P = js.meshes[0].primitives[0], A = js.accessors, bv = js.bufferViews;
  const raw = i => { const v = bv[A[i].bufferView], o = bs + (v.byteOffset || 0) + (A[i].byteOffset || 0); return buf.subarray(o, o + v.byteLength - (A[i].byteOffset || 0)); };
  const img = t => { const im = js.images[js.textures[t.index].source], v = bv[im.bufferView]; return buf.subarray(bs + (v.byteOffset || 0), bs + (v.byteOffset || 0) + v.byteLength); };
  const M = js.materials[P.material], pbr = M.pbrMetallicRoughness || {};
  const pos = A[P.attributes.POSITION];
  return { pos: raw(P.attributes.POSITION).subarray(0, pos.count * 12), nrm: raw(P.attributes.NORMAL).subarray(0, pos.count * 12), uv: raw(P.attributes.TEXCOORD_0).subarray(0, pos.count * 8),
    idx: raw(P.indices).subarray(0, A[P.indices].count * (A[P.indices].componentType === 5123 ? 2 : 4)), idxType: A[P.indices].componentType, count: pos.count, icount: A[P.indices].count,
    min: pos.min, max: pos.max, base: img(pbr.baseColorTexture), mr: pbr.metallicRoughnessTexture ? img(pbr.metallicRoughnessTexture) : null, normal: M.normalTexture ? img(M.normalTexture) : null };
}
function writeGLB(m, images) {
  const parts = [], views = []; let off = 0;
  const add = b => { const pad = (4 - (b.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length }); parts.push(Buffer.from(b), Buffer.alloc(pad)); off += b.length + pad; return views.length - 1; };
  const acc = [
    { bufferView: add(m.pos), componentType: 5126, count: m.count, type: 'VEC3', min: m.min, max: m.max },
    { bufferView: add(m.nrm), componentType: 5126, count: m.count, type: 'VEC3' },
    { bufferView: add(m.uv), componentType: 5126, count: m.count, type: 'VEC2' },
    { bufferView: add(m.idx), componentType: m.idxType, count: m.icount, type: 'SCALAR' },
  ];
  const json = { asset: { version: '2.0', generator: '747 GP prop packer' }, buffers: [{ byteLength: off }], bufferViews: views, accessors: acc,
    images: images.map(d => ({ bufferView: add(d), mimeType: 'image/jpeg' })), meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3 }] }], nodes: [{ mesh: 0 }], scenes: [{ nodes: [0] }], scene: 0 };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(parts), head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const c = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
  return Buffer.concat([head, c(js.length, 0x4e4f534a), js, c(bin.length, 0x004e4942), bin]);
}
// simplify with normals + UVs weighted so seams and creases hold
function reduce(m, target) {
  const nv = m.count, pos = new Float32Array(m.pos.buffer.slice(m.pos.byteOffset, m.pos.byteOffset + nv * 12)), nrm = new Float32Array(m.nrm.buffer.slice(m.nrm.byteOffset, m.nrm.byteOffset + nv * 12)), uv = new Float32Array(m.uv.buffer.slice(m.uv.byteOffset, m.uv.byteOffset + nv * 8));
  const I = m.idxType === 5123 ? new Uint16Array(m.idx.buffer.slice(m.idx.byteOffset, m.idx.byteOffset + m.icount * 2)) : new Uint32Array(m.idx.buffer.slice(m.idx.byteOffset, m.idx.byteOffset + m.icount * 4));
  const attr = new Float32Array(nv * 5); for (let v = 0; v < nv; v++) { attr.set(nrm.subarray(v * 3, v * 3 + 3), v * 5); attr[v * 5 + 3] = uv[v * 2]; attr[v * 5 + 4] = uv[v * 2 + 1]; }
  const [idx] = S.simplifyWithAttributes(Uint32Array.from(I), pos, 3, attr, 5, [0.5, 0.5, 0.5, 1, 1], null, target * 3, 0.15, []);
  const remap = new Int32Array(nv).fill(-1), out = []; let n = 0;
  for (const v of idx) { if (remap[v] < 0) remap[v] = n++; out.push(remap[v]); }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let v = 0; v < nv; v++) { const r = remap[v]; if (r < 0) continue; P.set(pos.subarray(v * 3, v * 3 + 3), r * 3); N.set(nrm.subarray(v * 3, v * 3 + 3), r * 3); U.set(uv.subarray(v * 2, v * 2 + 2), r * 2); }
  const small = n < 65536, IX = small ? Uint16Array.from(out) : Uint32Array.from(out);
  return { ...m, pos: Buffer.from(P.buffer), nrm: Buffer.from(N.buffer), uv: Buffer.from(U.buffer), idx: Buffer.from(IX.buffer), idxType: small ? 5123 : 5125, count: n, icount: out.length };
}
const res = {}, lines = [];
for (const job of jobs) {
  const [name, rest] = job.split('='), [file, tex = '1024', maxT = '0'] = rest.split('@'), T = +tex;
  let m = readGLB(fs.readFileSync(file)); const before = m.icount / 3;
  if (+maxT && before > +maxT) m = reduce(m, +maxT);
  const jpg = (b, q) => b ? sharp(b).resize(T, T).jpeg({ quality: q, mozjpeg: true }).toBuffer() : null;
  const imgs = (await Promise.all([jpg(m.base, 84), jpg(m.mr, 88), jpg(m.normal, 92)])).filter(Boolean);
  const glb = writeGLB(m, imgs);
  res[name] = { b: glb.toString('base64'), min: m.min.map(v => +v.toFixed(4)), max: m.max.map(v => +v.toFixed(4)), maps: ['base', m.mr && 'mr', m.normal && 'normal'].filter(Boolean) };
  lines.push(`${name}: ${before} -> ${m.icount / 3} tris, ${T}px, ${(glb.length / 1e6).toFixed(2)} MB`);
}
fs.writeFileSync(out, venue
  ? `// ${venue} venue props generated in Meshy Studio (meshy-studio/output/50_Venue_Props), packed by pack-props.mjs.\n` +
    `(window.__VENUE_PROPS=window.__VENUE_PROPS||{})[${JSON.stringify(venue)}]=${JSON.stringify(res)};\n`
  : `// Queen City props generated in Meshy Studio (meshy-studio/output/747GP), packed by pack-props.mjs.\n` +
    `window.__QC_PROPS=Object.assign(window.__QC_PROPS||{},${JSON.stringify(res)});\n`);
console.log(lines.join('\n') + `\nwrote ${out} ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
