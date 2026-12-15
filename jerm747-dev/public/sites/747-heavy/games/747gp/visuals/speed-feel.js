/* 747 GP sense of speed (shared by the proving straight and, next, the races).
 *
 * One number drives everything: k, a smoothed 0..1 "how close to the limit" that stays near zero at
 * cruising speed and climbs hard in the last stretch to top speed. From it:
 *   - wind streaks: thin air lines that rush past the camera, like a wind tunnel (48 quads, one draw call)
 *   - edge blur: boosts the existing screen-edge motion blur in visuals/render.js (GPVisuals.motionBoost)
 *   - camera buzz: a fine, fast shake that grows near top speed
 *   - loose chase: the chase camera drifts and rolls a little, but always re-aims at the car
 *   - FOV: a few extra degrees on top of each page's own speed FOV
 *
 * Intensity OFF / LOW / HIGH is stored in localStorage (heavy-gp747speedfx) so every page shares it.
 * prefers-reduced-motion starts at OFF.
 *
 * Use:
 *   const SFX = GPSpeedFeel.create(THREE, scene);
 *   each frame:  SFX.update(dt, speedFraction, {paused, speed})   // speed in m/s, for streak travel
 *   in the FOV target:  + SFX.fov(isHoodCam)
 *   after the page's camera.lookAt(target):  SFX.apply(camera, target, {hood})
 */
(() => {
  'use strict';
  const KEY = 'heavy-gp747speedfx';
  const LEVELS = {
    off:  { streaks: 0,   count: 0,  blur: 0,   buzz: 0,   sway: 0,   fov: 0 },
    low:  { streaks: .45, count: 26, blur: .6,  buzz: .45, sway: .5,  fov: 3 },
    high: { streaks: 1,   count: 48, blur: 1.4, buzz: 1,   sway: 1,   fov: 6 }
  };
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function readLevel() {
    try { const v = localStorage.getItem(KEY); if (LEVELS[v]) return v; } catch (_) {}
    return reduced ? 'off' : 'high';
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function create(T, scene, opts = {}) {
    const N = 48;
    let level = readLevel();
    let k = 0, time = 0;
    const lo = opts.from ?? .3, hi = opts.to ?? .92;   // speed fraction where the effects start / reach full

    // ---- wind streaks: quads in camera space, radial around the view axis, clear of the middle ----
    const pos = new Float32Array(N * 4 * 3), col = new Float32Array(N * 4 * 3), idx = [];
    for (let i = 0; i < N; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending,
      depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide });
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.visible = false;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    const S = [];
    function spawn(s, anywhere) {
      // keep them off the road ahead and the car: mostly sides and above, a few low at the edges
      let a = Math.random() * Math.PI * 2;
      if (Math.sin(a) < -.35) a = -a;            // fold most of the lower wedge up to the sides
      s.a = a; s.r = 2 + Math.random() * 3.6;
      s.z = anywhere ? -2 - Math.random() * 46 : -30 - Math.random() * 18;
      s.w = .010 + Math.random() * .016; s.b = .45 + Math.random() * .55; s.v = .85 + Math.random() * .35;
    }
    for (let i = 0; i < N; i++) { const s = {}; spawn(s, true); S.push(s); }

    function writeStreaks(speed, dt, amount, count) {
      const len = Math.min(6, .5 + speed * .04);
      for (let i = 0; i < N; i++) {
        const s = S[i];
        s.z += speed * s.v * dt;
        if (s.z > 1.5) spawn(s, false);
        const o = i * 12, on = i < count ? 1 : 0;
        const cx = Math.cos(s.a) * s.r, cy = Math.sin(s.a) * s.r, tx = -Math.sin(s.a) * s.w, ty = Math.cos(s.a) * s.w;
        const head = s.z, tail = s.z - len * s.v;
        pos[o] = cx + tx; pos[o + 1] = cy + ty; pos[o + 2] = head;
        pos[o + 3] = cx - tx; pos[o + 4] = cy - ty; pos[o + 5] = head;
        pos[o + 6] = cx + tx; pos[o + 7] = cy + ty; pos[o + 8] = tail;
        pos[o + 9] = cx - tx; pos[o + 10] = cy - ty; pos[o + 11] = tail;
        // fade in from far away and out as they pass the lens, bright head, dark tail (additive = transparent)
        const f = on * amount * s.b * smooth(-48, -26, head) * (1 - smooth(-7, 0, head));
        const c = f * .36;
        col[o] = col[o + 3] = c * .92; col[o + 1] = col[o + 4] = c * .97; col[o + 2] = col[o + 5] = c;
        col[o + 6] = col[o + 7] = col[o + 8] = col[o + 9] = col[o + 10] = col[o + 11] = 0;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    }

    // smooth pseudo-noise from a few sines (cheap, no per-frame random jitter)
    const ph = Array.from({ length: 8 }, () => Math.random() * 100);
    const n = (t, f, p) => Math.sin(t * f + ph[p]) * .6 + Math.sin(t * f * 1.73 + ph[p + 1]) * .4;
    const right = new T.Vector3(), up = new T.Vector3();

    const api = {
      get level() { return level; },
      get k() { return k; },
      LEVELS: Object.keys(LEVELS),
      setLevel(v) { if (!LEVELS[v]) return; level = v; try { localStorage.setItem(KEY, v); } catch (_) {} },
      update(dt, frac, st = {}) {
        const L = LEVELS[level];
        const want = st.paused ? k : smooth(lo, hi, Math.max(0, frac || 0));
        k += (want - k) * Math.min(1, dt * 3);
        if (!st.paused) time += dt;
        const vis = L.streaks > 0 && k > .01;
        mesh.visible = vis;
        if (vis && !st.paused) writeStreaks(st.speed || 0, dt, L.streaks * k, L.count);
        if (window.GPVisuals) GPVisuals.motionBoost = 1 + L.blur * k;
      },
      fov(hood) { return LEVELS[level].fov * k * (hood ? .6 : 1); },
      // Call after the page aimed its camera. Moves it a little, then aims it back at the same target.
      apply(camera, target, o = {}) {
        const L = LEVELS[level];
        if (L.buzz + L.sway > 0 && k > .005) {
          camera.updateMatrixWorld();
          right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
          const kb = k * k;                       // buzz really arrives in the last stretch
          const hood = !!o.hood;
          const buzz = L.buzz * kb * (hood ? .007 : .03);
          const sway = hood ? 0 : L.sway * k * .2;
          const dx = n(time, 23, 0) * buzz + n(time, 1.3, 2) * sway;
          const dy = n(time, 29, 1) * buzz * .8 + n(time, 1.9, 3) * sway * .35;
          camera.position.addScaledVector(right, dx).addScaledVector(up, dy);
          camera.lookAt(target);                  // stays locked on
          const roll = n(time, 31, 4) * L.buzz * kb * (hood ? .004 : .006) + n(time, .9, 6) * L.sway * k * (hood ? .004 : .016);
          camera.rotateZ(roll);
        }
        // streaks ride with the camera
        camera.updateMatrixWorld();
        mesh.matrix.copy(camera.matrixWorld);
        mesh.matrixWorldNeedsUpdate = true;
      }
    };
    return api;
  }

  window.GPSpeedFeel = { create, KEY };
})();
