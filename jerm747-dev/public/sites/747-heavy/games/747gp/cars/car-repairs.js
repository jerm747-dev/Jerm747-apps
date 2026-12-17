// GPCarRepairs: per-car clean-up for the assembled Meshy cars (cars/assembled-car.js loads this and runs it for every page:
// proving straight, showroom, finish podium). Visual only: no physics, saves or fit sheets change.
//   prepare(X)       after GPAssembledCar.load, before build (geometry, materials, fit tweaks)
//   finish(X, root)  after build (extra meshes)
window.GPCarRepairs = (() => {
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const TRUCKS = ['truck-ss55', 'truck-brb', 'truck-pto', 'truck-vipgt'];

  // ---- body normals: Meshy decimation leaves faceted vertex normals, so clear-coat reflections break into little
  // triangles. Rebuild them from the welded surface (UV seams ignored), keeping real creases sharper than `crease` degrees.
  function smoothNormals(geo, crease) {
    const THREE = window.THREE, pos = geo.attributes.position, idx = geo.index.array, n = pos.count, cosC = Math.cos(crease * Math.PI / 180);
    const key = new Int32Array(n), map = new Map(); let k = 0;
    for (let i = 0; i < n; i++) { const h = Math.round(pos.getX(i) * 2e3) + ',' + Math.round(pos.getY(i) * 2e3) + ',' + Math.round(pos.getZ(i) * 2e3);
      let v = map.get(h); if (v === undefined) { v = k++; map.set(h, v); } key[i] = v; }
    const F = idx.length / 3, fn = new Float32Array(F * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const count = new Int32Array(k + 1);
    for (let f = 0; f < F; f++) {
      a.fromBufferAttribute(pos, idx[3 * f]); b.fromBufferAttribute(pos, idx[3 * f + 1]); c.fromBufferAttribute(pos, idx[3 * f + 2]);
      c.sub(b); a.sub(b); c.cross(a); fn[3 * f] = c.x; fn[3 * f + 1] = c.y; fn[3 * f + 2] = c.z;   // area-weighted
      for (let j = 0; j < 3; j++) count[key[idx[3 * f + j]] + 1]++;
    }
    for (let i = 0; i < k; i++) count[i + 1] += count[i];
    const list = new Int32Array(count[k]), fill = count.slice(0, k);
    for (let f = 0; f < F; f++) for (let j = 0; j < 3; j++) list[fill[key[idx[3 * f + j]]]++] = f;
    const out = new Float32Array(n * 3), seen = new Uint8Array(n);
    const unit = f => { const l = Math.hypot(fn[3 * f], fn[3 * f + 1], fn[3 * f + 2]) || 1; return [fn[3 * f] / l, fn[3 * f + 1] / l, fn[3 * f + 2] / l]; };
    for (let f = 0; f < F; f++) {
      const u = unit(f);
      for (let j = 0; j < 3; j++) {
        const vi = idx[3 * f + j], w = key[vi]; let x = 0, y = 0, z = 0;
        for (let s = count[w]; s < count[w + 1]; s++) { const g = list[s], v = unit(g); if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] >= cosC) { x += fn[3 * g]; y += fn[3 * g + 1]; z += fn[3 * g + 2]; } }
        const l = Math.hypot(x, y, z) || 1; out[3 * vi] += x / l; out[3 * vi + 1] += y / l; out[3 * vi + 2] += z / l; seen[vi] = 1;
      }
    }
    const nrm = geo.attributes.normal;
    for (let i = 0; i < n; i++) { if (!seen[i]) continue; const l = Math.hypot(out[3 * i], out[3 * i + 1], out[3 * i + 2]) || 1; nrm.setXYZ(i, out[3 * i] / l, out[3 * i + 1] / l, out[3 * i + 2] / l); }
    nrm.needsUpdate = true;
  }

  // ---- glazing: the see-through mask comes from the albedo, so its JPEG-noisy edge read as broken glass around every
  // window. Decide per triangle instead: mostly-glass triangles become clean tinted glass, the rest (frame, seals,
  // pillar bits the window box caught) go back to the body and render as paint/trim again.
  function readMask(tex) {
    const img = tex && tex.image; if (!img) return null;
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0); return { w: cv.width, h: cv.height, d: g.getImageData(0, 0, cv.width, cv.height).data };
  }
  function cleanGlass(X, opt) {
    const THREE = window.THREE, M = readMask(X.glass.alphaMap); if (!M) return;
    const uv = X.B.geo.attributes.uv, all = X.B.geo.index.array, G = X.E.body.groups;
    const at = (u, v) => { const x = Math.min(M.w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * M.w))), y = Math.min(M.h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * M.h))); return M.d[4 * (y * M.w + x)] / 255; };
    const W = [[1 / 3, 1 / 3, 1 / 3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45]];
    const glassTris = {}, frame = [];
    for (const name of Object.keys(G)) {
      if (!/^(windshield|quarter[LR]?|rearGlass|glass[LR])$/.test(name)) continue;
      const [s, c] = G[name], keep = [];
      for (let i = s; i < s + c; i += 3) {
        const A = all[i], B = all[i + 1], C = all[i + 2]; let clear = 0;
        for (const w of W) clear += at(w[0] * uv.getX(A) + w[1] * uv.getX(B) + w[2] * uv.getX(C), w[0] * uv.getY(A) + w[1] * uv.getY(B) + w[2] * uv.getY(C)) < .6 ? 1 : 0;
        (!opt.none && clear / W.length >= .5 ? keep : frame).push(A, B, C);
      }
      glassTris[name] = keep;
    }
    const sub = X.sub;
    X.sub = function (name) {
      if (glassTris[name]) { const g = sub(name); g.setIndex(new THREE.BufferAttribute(new all.constructor(glassTris[name]), 1)); g.computeBoundingSphere(); return g; }
      const g = sub(name); if (name !== 'body' || !frame.length) return g;
      const a = g.index.array, m = new a.constructor(a.length + frame.length); m.set(a); m.set(frame, a.length);
      g.setIndex(new THREE.BufferAttribute(m, 1)); g.computeBoundingSphere(); return g;
    };
    // one even tint, no mask: the triangles above already decide what is glass
    Object.assign(X.glass, { alphaMap: null, map: null, opacity: opt.opacity || .66, side: THREE.DoubleSide });
    X.glass.color.set(opt.tint || 0x040507); X.glass.roughness = .05; X.glass.metalness = 0; X.glass.envMapIntensity = .55; X.glass.clearcoat = .6; X.glass.needsUpdate = true;
    X.glassLined = false;   // no dark inner layer: from the cockpit the glass is glass
  }

  // ---- wheel wells: low fused-on tyre shells left under the arches flicker against the new tyres
  const triNormal = (p, a, b, c) => {
    const ux = p.getX(b) - p.getX(a), uy = p.getY(b) - p.getY(a), uz = p.getZ(b) - p.getZ(a), vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a), vz = p.getZ(c) - p.getZ(a);
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
  };
  // opt.well: body bits inside the arch, within that distance of the tyre, are split off and drawn matte black (finish),
  // so leftover shell shards read as wheel-well shadow instead of grey flicker behind the tyre
  function stripLowerTireShells(X, opt = {}) {
    const sub = X.sub;
    X.sub = function (name) {
      const g = sub(name); if (name !== 'body') return g;
      const { array: idx } = g.index, p = g.attributes.position, keep = [], well = [];
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i], b = idx[i + 1], c = idx[i + 2];
        const px = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, py = (p.getY(a) + p.getY(b) + p.getY(c)) / 3, pz = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
        let fused = false, dark = false;
        for (const w of X.E.wheels) {
          const d = Math.hypot(py - w.y, pz - w.z);
          if (px * w.side > Math.abs(w.x) - w.w * .5 - .045 && py < w.y - .035 && d < w.r + .065) fused = true;
          else if (opt.well && px * w.side > Math.abs(w.x) - w.w * .5 - .12 && px * w.side < Math.abs(w.x) + w.w * .5 + .01 && d < w.r + opt.well) {
            // only faces that look in at the tyre (arch liner, shell shards), never the fender skin that faces out
            const n = triNormal(p, a, b, c), ry = (py - w.y) / (d || 1), rz = (pz - w.z) / (d || 1);
            if (n[1] * ry + n[2] * rz < .1 && n[0] * w.side < .6) dark = true;
          }
        }
        if (!fused) (dark ? well : keep).push(a, b, c);
      }
      if (well.length) { const w = sub('body'); w.setIndex(new THREE.BufferAttribute(new idx.constructor(well), 1)); w.computeBoundingSphere(); X.wellGeo = w; }
      g.setIndex(new THREE.BufferAttribute(new idx.constructor(keep), 1)); g.computeBoundingSphere();
      return g;
    };
  }
  // ---- S.S. 55 whitewalls: the Meshy tyre texture let black tread bleed into the white band. Lathe an even tyre with a
  // clean whitewall; hubcaps, wheel centres, width and radius stay as they are.
  function cleanWhitewall(X) {
    const THREE = window.THREE;
    const profile = [[.55, -.39], [.60, -.48], [.64, -.51], [.69, -.54], [.84, -.56], [.88, -.55], [.93, -.50], [.98, -.39], [1, -.27], [1, .27], [.98, .39], [.93, .50], [.88, .55], [.84, .56], [.69, .54], [.64, .51], [.60, .48], [.55, .39], [.55, -.39]];
    const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), 72);
    g.rotateX(Math.PI / 2); g.computeBoundingBox();
    const c = [], p = g.attributes.position, rubber = new THREE.Color(0x15171c), wall = new THREE.Color(0xd5cdbb);
    for (let i = 0; i < p.count; i++) { const z = Math.abs(p.getZ(i)), r = Math.hypot(p.getX(i), p.getY(i)); const col = z > .525 && r >= .688 && r <= .882 ? wall : rubber; c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    X.parts.tire = { ...X.parts.tire, geo: g, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .77, metalness: 0, side: THREE.DoubleSide }), min: g.boundingBox.min.toArray(), max: g.boundingBox.max.toArray() };
  }
  // ---- P.T.O.: shorten the upper cab toward the firewall, blended into the beltline; bed floor, front clip and wheel pivots stay
  function fitPtoCab(X) {
    const pos = X.B.geo.attributes.position, n = X.B.geo.attributes.normal;
    const shift = (y, z) => .16 * smooth(.59, 1.28, y) * smooth(-1.30, -.08, z) * (1 - smooth(.0, 1.52, z));
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), z = pos.getZ(i);
      if (n) {
        const a = (shift(y + .001, z) - shift(y - .001, z)) / .002, b = 1 + (shift(y, z + .001) - shift(y, z - .001)) / .002;
        const nz = n.getZ(i) / b, ny = n.getY(i) - a * nz, nx = n.getX(i), l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(i, nx / l, ny / l, nz / l);
      }
      pos.setZ(i, z + shift(y, z));
    }
    for (const p of X.E.fit.parts) for (const a of p.at || []) a.p[2] += shift(a.p[1], a.p[2]);
    const scr = X.E.fit.cabin && X.E.fit.cabin.screen; if (scr) scr.p[2] += shift(scr.p[1], scr.p[2]);
    pos.needsUpdate = true; X.B.geo.computeBoundingBox(); X.B.geo.computeBoundingSphere();
  }
  // ---- P.T.O.: the Meshy study came out with a bed and rear overhang far longer than the concept (TR03_pto_view1).
  // Pull the rear axle forward and shorten the tail. The rear wheel arch moves as one piece so it stays round;
  // the bed ahead of it and the overhang behind it take up the change. Cab, doors and front clip are untouched.
  const PTO_BED = { cab: -.06, archF: -.86, archR: -1.82, tail: -2.64, axle: .14, tailIn: .3 };
  function fitPtoBed(X) {
    const B = PTO_BED, pos = X.B.geo.attributes.position, n = X.B.geo.attributes.normal;
    const shift = z => B.axle * smooth(B.cab, B.archF, z) + B.tailIn * smooth(B.archR, B.tail, z);
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      if (z > B.cab) continue;
      if (n) { const k = 1 + (shift(z + .001) - shift(z - .001)) / .002, nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i) / k, l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(i, nx / l, ny / l, nz / l); }
      pos.setZ(i, z + shift(z));
    }
    for (const w of X.E.wheels) if (!w.front) w.z += shift(w.z);
    for (const b of Object.values(X.E.body.box || {})) if (b.max[2] < B.cab) { b.min[2] += shift(b.min[2]); b.max[2] += shift(b.max[2]); }
    pos.needsUpdate = true; if (n) n.needsUpdate = true; X.B.geo.computeBoundingBox(); X.B.geo.computeBoundingSphere();
  }

  // ---- B.R.B.: the Meshy body has open window holes, so flat panes go in behind the frames. Corners are
  // [x, y, z] in the car frame (+x = driver's left), listed round the pane; mirror: true adds the right-hand copy.
  const BRB_PANES = [
    { name: 'windshield', pts: [[-.63, 1.45, .415], [.63, 1.45, .415], [.6, 1.835, .225], [-.6, 1.835, .225]] },
    { name: 'door glass', mirror: true, pts: [[.655, 1.395, .36], [.655, 1.395, -.49], [.635, 1.77, -.49], [.635, 1.77, .2]] },
    { name: 'quarter glass', mirror: true, pts: [[.665, 1.49, -.79], [.665, 1.49, -1.47], [.65, 1.79, -1.47], [.65, 1.79, -.79]] },
    { name: 'rear glass', pts: [[-.65, 1.446, -1.775], [.65, 1.446, -1.775], [.63, 1.805, -1.72], [-.63, 1.805, -1.72]] },
  ];
  function addPanes(X, root, panes) {
    const THREE = window.THREE;
    const mat = X.glass;   // the same clean tint cleanGlass() set up
    for (const p of panes) for (const s of p.mirror ? [1, -1] : [1]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.pts.flatMap(([x, y, z]) => [x * s, y, z]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.name = X.E.name + ' ' + p.name; m.renderOrder = 2; root.add(m);
    }
  }

  function prepare(X) {
    const THREE = window.THREE, id = X.E.id;
    // B.R.B.: its window boxes caught only pillars, roof rails and seals (the openings are empty), so all of it goes
    // back to the body and finish() fits flat panes into the openings instead
    if (TRUCKS.includes(id)) cleanGlass(X, { none: id === 'truck-brb', opacity: id === 'truck-vipgt' ? .74 : 0 });
    switch (id) {
      case 'velvet-fang': {
        const parts = X.E.fit.parts, d = parts.find(p => p.id === 'dash'), m = parts.find(p => p.id === 'sideMirror');
        if (d) Object.assign(d.at[0], { p: [0, .72, .37] });
        if (m && m.at.length === 2) m.at[1].r = [0, -m.at[0].r[1], 0];
        break;
      }
      case 'truck-ss55': stripLowerTireShells(X, { well: .2 }); cleanWhitewall(X); break;
      case 'truck-brb': {
        // keep the blue finish and tread, but calm the roof and rubber highlights
        X.B.mat.normalScale.multiplyScalar(.5);
        X.B.mat.clearcoatRoughness = .12;
        const tire = X.parts.tire && X.parts.tire.mat;
        if (tire) { tire.metalness = 0; tire.roughness = .82; tire.roughnessMap = null; tire.normalScale.multiplyScalar(.75); }
        smoothNormals(X.B.geo, 38);
        break;
      }
      case 'truck-pto': fitPtoCab(X); fitPtoBed(X); stripLowerTireShells(X); break;
      case 'truck-vipgt':
        // The body is already a double shell. Its dark inner lining sat a hair under the paint and z-fought with it
        // (the "carbon fibre" pattern), and faceted normals broke the clear-coat into triangles. Draw the shell once,
        // outer faces only, with smoothed normals and a lighter normal map.
        X.lined = false;
        X.B.mat.side = THREE.FrontSide;
        X.B.mat.normalScale.multiplyScalar(.35);
        X.B.mat.clearcoatRoughness = .1;
        smoothNormals(X.B.geo, 38);
        X.B.mat.needsUpdate = true;
        break;
    }
  }
  function finish(X, root) {
    if (X.E.id === 'truck-brb') addPanes(X, root, BRB_PANES);
    if (X.wellGeo) { const m = new THREE.Mesh(X.wellGeo, new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: .95, metalness: 0, side: THREE.DoubleSide })); m.name = 'wheel wells'; root.add(m); }
  }
  return { prepare, finish, smoothNormals };
})();
