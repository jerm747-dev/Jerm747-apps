// Mirrors a single-mesh GLB across X (positions, normals, winding) and keeps its textures.
import fs from 'fs';
const [src, dst] = process.argv.slice(2);
const b = Buffer.from(fs.readFileSync(src)), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bs = 20 + jl + 8;
const P = j.meshes[0].primitives[0], A = j.accessors, V = j.bufferViews;
const at = i => bs + (V[A[i].bufferView].byteOffset || 0) + (A[i].byteOffset || 0);
for (const k of ['POSITION', 'NORMAL']) { const i = P.attributes[k], o = at(i), st = V[A[i].bufferView].byteStride || 12;
  for (let v = 0; v < A[i].count; v++) b.writeFloatLE(-b.readFloatLE(o + v * st), o + v * st); }
const pa = A[P.attributes.POSITION]; [pa.min[0], pa.max[0]] = [-pa.max[0], -pa.min[0]];
const ii = P.indices, o = at(ii), w = A[ii].componentType === 5123 ? 2 : 4;
for (let t = 0; t < A[ii].count / 3; t++) { const p1 = o + (t * 3 + 1) * w, p2 = o + (t * 3 + 2) * w;
  const a = w === 2 ? b.readUInt16LE(p1) : b.readUInt32LE(p1), c = w === 2 ? b.readUInt16LE(p2) : b.readUInt32LE(p2);
  if (w === 2) { b.writeUInt16LE(c, p1); b.writeUInt16LE(a, p2); } else { b.writeUInt32LE(c, p1); b.writeUInt32LE(a, p2); } }
let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const bin = b.subarray(bs - 8), head = Buffer.alloc(12), ch = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + bin.length, 8);
ch.writeUInt32LE(js.length, 0); ch.writeUInt32LE(0x4e4f534a, 4);
fs.writeFileSync(dst, Buffer.concat([head, ch, js, bin]));
console.log('mirrored', src, '->', dst);
