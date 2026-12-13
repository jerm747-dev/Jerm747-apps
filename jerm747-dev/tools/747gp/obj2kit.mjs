// Packs the Queen City OBJ blockout kit into one JS file the proving straight can load.
// usage: node obj2kit.mjs <kitDir> <out.js>
import fs from 'fs';
import path from 'path';
const [kitDir, out] = process.argv.slice(2);
const mats = {};
let cur = null;
for (const line of fs.readFileSync(path.join(kitDir, 'Kit_Materials.mtl'), 'utf8').split(/\r?\n/)) {
  const t = line.trim().split(/\s+/);
  if (t[0] === 'newmtl') mats[cur = t[1]] = {};
  else if (t[0] === 'Kd') mats[cur].kd = t.slice(1, 4).map(Number);
  else if (t[0] === 'map_Kd') mats[cur].map = t[1];
}
const r = x => Math.round(x * 1000) / 1000;
const modules = {};
for (const f of fs.readdirSync(kitDir).filter(f => f.endsWith('.obj'))) {
  const v = [], vt = [], parts = {};
  let mat = 'concrete';
  for (const line of fs.readFileSync(path.join(kitDir, f), 'utf8').split(/\r?\n/)) {
    const t = line.trim().split(/\s+/);
    if (t[0] === 'v') v.push(t.slice(1, 4).map(Number));
    else if (t[0] === 'vt') vt.push(t.slice(1, 3).map(Number));
    else if (t[0] === 'usemtl') mat = t[1];
    else if (t[0] === 'f') {
      const c = t.slice(1).map(s => s.split('/').map(n => parseInt(n, 10)));
      const P = parts[mat] || (parts[mat] = { p: [], uv: [] });
      for (let i = 1; i + 1 < c.length; i++) for (const k of [0, i, i + 1]) {
        const [vi, ti] = c[k]; P.p.push(...v[vi - 1].map(r));
        if (ti) P.uv.push(...vt[ti - 1].map(r));
      }
    }
  }
  for (const k in parts) if (!parts[k].uv.length) delete parts[k].uv;
  modules[f.replace(/\.obj$/, '')] = parts;
}
const tris = Object.values(modules).reduce((a, m) => a + Object.values(m).reduce((b, p) => b + p.p.length / 9, 0), 0);
fs.writeFileSync(out, `// Queen City Motor Speedway V4 hand-model kit (meter-scale blockouts; +X along the seam, +Y up, -Z faces the track).\n` +
  `// Built from meshy-studio/B_Queen_City/02_Hand_Model_Kit by obj2kit.mjs. ${tris} triangles in all.\n` +
  `window.__QC_KIT=${JSON.stringify({ mats, modules })};\n`);
console.log(Object.entries(modules).map(([k, m]) => `${k}: ${Object.values(m).reduce((b, p) => b + p.p.length / 9, 0)} tris`).join('\n'), '\n', (fs.statSync(out).size / 1024).toFixed(0), 'KB');
