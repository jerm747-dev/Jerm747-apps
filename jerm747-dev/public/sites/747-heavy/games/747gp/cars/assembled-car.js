// GPAssembledCar: builds a car that jerm747-dev/tools/747gp/assemble-car.mjs packed from a Meshy Studio body and parts
// (cars/<id>.js sets window.__GPCAR[id]). Same pieces as the Model E: a jet-black body with opening doors and see-through
// glass, the Meshy wheels, mirrors, seats, dash and steering wheel from the fit sheet, plus working lamps
// (daytime running lights, headlights at dusk, tail lamps that flare under braking) and a live dash screen.
// H = page helpers: { parseGLB, parseStaticGLB, b64buf, loadScript, jetBlack, DS2, v, drawScreen(ctx,w,h), state(), lights() }
window.GPAssembledCar = (function () {
  const DEG = Math.PI / 180, REPAIRS_V = 3;

  async function load(id, H) {
    const THREE = window.THREE;
    await H.loadScript('cars/' + id + '.js' + (H.v ? '?v=' + H.v : ''));
    const E = window.__GPCAR && window.__GPCAR[id];
    if (!E) throw new Error('car ' + id + ' did not load');
    delete window.__GPCAR[id];
    const B = await H.parseGLB(H.b64buf(E.body.b));
    const sub = name => {
      const [s, c] = E.body.groups[name] || [0, 0], g = new THREE.BufferGeometry();
      for (const at in B.geo.attributes) g.setAttribute(at, B.geo.attributes[at]);
      g.setIndex(new THREE.BufferAttribute(B.geo.index.array.slice(s, s + c), 1)); g.computeBoundingSphere(); return g;
    };
    // paint.keep (the navy S.S. 55, the blue B.R.B.): keep the Meshy paint colour under a clearcoat instead of the jet-black treatment
    const keep = !!(E.fit.paint && E.fit.paint.keep);
    if (keep) { B.mat.clearcoat = 1; B.mat.clearcoatRoughness = 0.05; B.mat.envMapIntensity = 1.1; B.mat.needsUpdate = true; } else H.jetBlack(B.mat);
    B.mat.transparent = false; B.mat.depthWrite = true;
    const lined = !!(E.fit.cabin && E.fit.cabin.lined); B.mat.side = lined ? THREE.FrontSide : H.DS2;
    const glass = new THREE.MeshPhysicalMaterial({ map: B.mat.map, color: 0x5a6570, metalness: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02,
      transparent: true, opacity: 0.38, depthWrite: false, side: H.DS2, envMapIntensity: 1.6 });
    const tex64 = async (b64, srgb) => { const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
      const t = new THREE.Texture(img); t.flipY = false; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
    const glow = E.body.glow ? await tex64(E.body.glow, true) : null;
    if (E.body.glassAlpha) { // the albedo decides what is see-through, so window edges follow the painted glass, not the triangles
      glass.alphaMap = await tex64(E.body.glassAlpha, false); glass.opacity = 1; glass.color.set(0x343a41); glass.needsUpdate = true;
    }
    const parts = {};
    for (const [pid, p] of Object.entries(E.parts)) { const m = await H.parseStaticGLB(H.b64buf(p.b), p.maps); m.min = p.min; m.max = p.max; parts[pid] = m; }
    const X = { E, B, sub, glass, glow, parts, lined };
    // per-car clean-up (cars/car-repairs.js): window glass, body normals, wheel wells, whitewalls, cab and bed fits
    if (!window.GPCarRepairs) await H.loadScript('cars/car-repairs.js?v=' + REPAIRS_V).catch(e => console.warn('car repairs', e));
    if (window.GPCarRepairs) GPCarRepairs.prepare(X);
    return X;
  }

  // a part centred on its box and scaled so its longest side (or sizeAxis) = size metres. Returns the outer group;
  // .userData.spin is the inner group that turns about the part's own axis (steering wheels).
  function placePart(THREE, M, at, size, sizeAxis) {
    const ax = { x: 0, y: 1, z: 2 }, d = [0, 1, 2].map(k => M.max[k] - M.min[k]), c = [0, 1, 2].map(k => (M.max[k] + M.min[k]) / 2);
    const sc = size / (sizeAxis ? d[ax[sizeAxis]] : Math.max(...d));
    const mesh = new THREE.Mesh(M.geo, M.mat); mesh.position.set(-c[0], -c[1], -c[2]);
    const inner = new THREE.Group(); inner.add(mesh); inner.scale.set(at.flipX ? -sc : sc, sc, sc);
    const g = new THREE.Group(); g.add(inner); g.position.set(...at.p); g.rotation.set(...(at.r || [0, 0, 0]).map(v => v * DEG), 'YXZ');
    g.userData.spin = inner; return g;
  }
  // wheel parts: centred, then scaled to a diameter and a width. axis = the part's own spin axis.
  function fitWheel(THREE, M, dia, width, axis) {
    const d = [0, 1, 2].map(k => M.max[k] - M.min[k]), c = [0, 1, 2].map(k => (M.max[k] + M.min[k]) / 2);
    const mesh = new THREE.Mesh(M.geo, M.mat); mesh.position.set(-c[0], -c[1], -c[2]);
    const g = new THREE.Group(); g.add(mesh); const o = new THREE.Group(); o.add(g);
    if (axis === 'x') { g.scale.set(width / d[0], dia / d[1], dia / d[2]); }
    else if (axis === 'y') { g.scale.set(dia / d[0], width / d[1], dia / d[2]); o.rotation.z = Math.PI / 2; }
    else { g.scale.set(dia / d[0], dia / d[1], width / d[2]); o.rotation.y = Math.PI / 2; }
    return o;
  }
  function flare(THREE, color, size) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.set(size, size, 1); s.renderOrder = 3; return s;
  }

  function build(X, H) {
    const THREE = window.THREE, E = X.E, F = E.fit, G = E.body.groups, root = new THREE.Group(), spins = [], fronts = [], doors = {};
    root.name = E.name;
    // Inside faces: the body renders front faces in paint and back faces in dark trim, so from the cockpit the roof,
    // pillars and door cards read as interior instead of the outer paint and stripes seen from behind.
    const lining = new THREE.MeshStandardMaterial({ color: 0x121317, roughness: 0.85, side: THREE.BackSide });
    const shell = (geo, parent) => { const m = new THREE.Mesh(geo, X.B.mat); parent.add(m); if (X.lined) { const b = new THREE.Mesh(geo, lining); b.name = 'lining'; parent.add(b); } return m; };
    shell(X.sub('body'), root);
    let glassLining = null;
    if (X.lined && X.glassLined !== false) { // inside of the glazing: dark where the albedo is paint or trim, see-through where it is glass
      X.glass.side = THREE.FrontSide;
      glassLining = new THREE.MeshStandardMaterial({ color: 0x121317, roughness: 0.85, side: THREE.BackSide, alphaMap: X.glass.alphaMap, alphaTest: 0.6 });
    }
    const glassMesh = name => { const g = X.sub(name), m = new THREE.Mesh(g, X.glass); m.renderOrder = 2;
      if (glassLining) { const b = new THREE.Mesh(g, glassLining); b.renderOrder = 2; m.add(b); } return m; };
    for (const g of Object.keys(G)) if (/^(windshield|quarter[LR]?|rearGlass)$/.test(g)) root.add(glassMesh(g));
    // ---- lamps: the head and tail regions get the glow map as emissive, so only the lenses light up ----
    const L = F.lamps, lamp = { head: null, tail: null, flares: [] };
    if (L && X.glow) {
      const mk = col => { const m = X.B.mat.clone(); if (!(F.paint && F.paint.keep)) H.jetBlack(m); m.emissiveMap = X.glow; m.emissive = new THREE.Color(col); m.emissiveIntensity = 0; m.needsUpdate = true; return m; };
      lamp.head = mk(0xffffff); lamp.tail = mk(0xff2a1a);
      for (const g of L.head || []) if (G[g]) root.add(new THREE.Mesh(X.sub(g), lamp.head));
      for (const g of L.tail || []) if (G[g]) root.add(new THREE.Mesh(X.sub(g), lamp.tail));
      const bx = E.body.box;
      for (const g of L.head || []) if (bx[g]) { const b = bx[g], f = flare(THREE, 0xeaf4ff, 0.7); f.position.set((b.min[0] + b.max[0]) / 2 * 0.92, (b.min[1] + b.max[1]) / 2, b.max[2] - 0.12); f.userData.kind = 'head'; root.add(f); lamp.flares.push(f); }
      for (const g of L.tail || []) if (bx[g]) { const b = bx[g], f = flare(THREE, 0xff2a1a, 0.55); f.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.min[2] + 0.1); f.userData.kind = 'tail'; root.add(f); lamp.flares.push(f); }
    }
    // code-built lamps (the Talon's rain light): a small emissive block that flares with the tail lamps
    for (const k of (L && L.blocks) || []) {
      const m = new THREE.MeshStandardMaterial({ color: 0x2a0503, emissive: new THREE.Color(k.color || 0xff2010), emissiveIntensity: 0, roughness: 0.4 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(...k.size), m); b.position.set(...k.p); root.add(b);
      (lamp.blocks ||= []).push({ m, kind: k.kind || 'tail' });
      const f = flare(THREE, k.color || 0xff2010, k.flare || 0.5); f.position.set(k.p[0], k.p[1], k.p[2] - k.size[2]); f.userData.kind = k.kind || 'tail'; root.add(f); lamp.flares.push(f);
    }
    // ---- doors: skin + window on a hinge ----
    if (F.door && E.body.hinge) for (const s of ['L', 'R']) {
      const h = E.body.hinge[s]; if (!h || !G['door' + s]) continue;
      const hinge = new THREE.Group(); hinge.position.set(...h); hinge.rotation.order = 'YXZ';
      const off = new THREE.Group(); off.position.set(-h[0], -h[1], -h[2]); hinge.add(off);
      shell(X.sub('door' + s), off);
      if (G['glass' + s]) off.add(glassMesh('glass' + s));
      root.add(hinge); doors[s] = hinge;
    }
    // ---- cabin: dark tub so the glass shows an interior, and a live dash screen ----
    const cab = F.cabin || {}, trim = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.8, side: H.DS2 });
    if (cab.floor != null && cab.tub !== false) {
      const t = cab.tubSize || [1.5, 1.9]; const fl = new THREE.Mesh(new THREE.PlaneGeometry(t[0], t[1]), trim); fl.rotation.x = -Math.PI / 2; fl.position.set(0, cab.floor, cab.tubZ || -0.1); root.add(fl);
    }
    if (cab.headliner) { // dark roof lining so the inside of the roof doesn't show the outer paint
      const h = cab.headliner, hl = new THREE.Mesh(new THREE.PlaneGeometry(2 * h.x, h.z[1] - h.z[0]), trim); hl.rotation.x = Math.PI / 2; hl.position.set(0, h.y, (h.z[0] + h.z[1]) / 2); root.add(hl);
    }
    let screen = null;
    if (cab.screen) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 192; const tex = new THREE.CanvasTexture(c); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(cab.screen.w, cab.screen.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      face.name = 'Live instruments'; face.position.set(...cab.screen.p); face.rotation.set(...cab.screen.r.map(v => v * DEG), 'YXZ'); root.add(face);
      screen = { ctx: c.getContext('2d'), tex, t: 1, key: '' };
    }
    // ---- parts from the fit sheet ----
    let wheel = null;
    for (const p of F.parts) {
      if (p.attach === 'wheel' || p.attach === 'corner') continue; const M = X.parts[p.id]; if (!M) continue;
      for (const at of p.at || []) {
        const g = placePart(THREE, M, at, p.size, p.sizeAxis), a = at.attach || 'body';
        if (p.steer) wheel = { g: g.userData.spin, axis: p.steer };
        if ((a === 'doorL' || a === 'doorR') && doors[a.slice(4)]) doors[a.slice(4)].children[0].add(g); else root.add(g);
      }
    }
    // ---- wheels: tyre + rim spin; brake (and any corner part) steers with the hub ----
    const W = F.wheel || {};
    const forEnd = (p, front) => !p.end || p.end === (front ? 'front' : 'rear');
    for (const w of E.wheels) {
      const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z); root.add(pivot);
      const spin = new THREE.Group(); spin.userData.r = w.r; pivot.add(spin);
      for (const p of F.parts) {
        if (p.attach !== 'wheel' || !forEnd(p, w.front)) continue; const M = X.parts[p.id]; if (!M) continue;
        const role = p.role || p.id, dia = role === 'tire' ? 2 * w.r : 2 * w.r * (W[role] || 1), wid = role === 'tire' ? w.w : w.w * (W[role + 'Depth'] || 1);
        const o = fitWheel(THREE, M, dia, wid, p.axis); if (w.side < 0) o.rotation.y += Math.PI;
        if (role === 'brake') o.position.x = -w.side * w.w * 0.12;
        (p.spin ? spin : pivot).add(o);
      }
      for (const p of F.parts) { // suspension corners: fixed to the hub, mirrored for the right side, steer with the fronts
        if (p.attach !== 'corner' || !forEnd(p, w.front)) continue; const M = X.parts[p.id]; if (!M) continue;
        for (const at of p.at || []) { const a = { ...at, p: [w.side * at.p[0], at.p[1], at.p[2]], flipX: w.side < 0 }; pivot.add(placePart(THREE, M, a, p.size, p.sizeAxis)); }
      }
      spins.push(spin); if (w.front) fronts.push(pivot);
    }
    const cabin = {
      wheel, update(dt, visible) {
        const st = H.state();
        if (wheel) wheel.g.rotation[wheel.axis] = -st.steer * 2.15 * (F.cabin && F.cabin.steerSign || 1);
        // lamps
        const lit = H.lights ? H.lights() : { beams: false };
        if (L) {
          const brake = Math.max(st.brake || 0, st.ebrake ? 1 : 0);
          const head = lit.beams ? (L.beam || 2.4) : (L.drl || 0.9), tail = (lit.beams ? (L.run || 0.5) * 1.6 : (L.run || 0.5)) + brake * (L.brake || 2.6);
          if (lamp.head) lamp.head.emissiveIntensity = head;
          if (lamp.tail) lamp.tail.emissiveIntensity = tail;
          for (const b of lamp.blocks || []) b.m.emissiveIntensity = b.kind === 'tail' ? tail * 1.3 : head;
          for (const f of lamp.flares) f.material.opacity = f.userData.kind === 'head' ? (lit.beams ? 0.85 : 0.28) : Math.min(1, 0.12 + brake * 0.85);
        }
        if (!screen || !H.drawScreen) return;
        screen.t += dt; if (screen.key && (!visible || screen.t < 1 / 15)) return; screen.t = 0;
        const key = H.drawScreen(screen.ctx, 512, 192, screen.key); if (key !== screen.key) { screen.key = key; screen.tex.needsUpdate = true; }
      }
    };
    if (window.GPCarRepairs) GPCarRepairs.finish(X, root);
    let n = 0; root.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); X.tris = Math.round(n);
    return { root, spins, fronts, doors, cabin };
  }
  return { load, build };
})();
