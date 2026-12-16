/* 747 GP sky: one sun, one sky model, and everything that should agree with them.
 *
 *   const sky = GPSky.create(THREE, renderer, scene, {sun, hemi, preset:'midday'});
 *   each frame: sky.update(camera);
 *
 * What it owns: the sky dome, the sun disc and glare, the fog colour, the reflection map
 * (scene.environment, baked from the same sky so paint reflects the real horizon and sun),
 * the sun and hemisphere light colours/intensities, and filmic tone mapping + exposure.
 *
 * What it leaves alone (shadow work lives elsewhere): renderer.shadowMap, castShadow /
 * receiveShadow, and sun.target. It sets sun.position = sunDir * 600 only when the sun moves.
 * Shadow code should aim from sky.sunDir (unit vector toward the sun) and can listen with
 * sky.onChange(fn) for time-of-day changes. GPVisuals.sun is filled in for the post pass
 * (screen position of the sun, for light shafts).
 *
 * Works with three r128 (classic WebGL) and the r170 WebGPU build: only basic materials,
 * vertex colours, sprites and PMREMGenerator.fromScene are used.
 */
(() => {
  'use strict';
  const PRESETS = {
    // elevation / azimuth in degrees (azimuth 0 = +Z, 90 = +X), haze 0..1
    morning: { el: 21, az: -38, haze: 0.40, exposure: 1.10 },
    midday:  { el: 56, az: -30, haze: 0.25, exposure: 1.00 },
    golden:  { el: 8,  az: -24, haze: 0.60, exposure: 1.15 },
  };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  // sRGB hex -> linear [r,g,b]
  const lin = hex => [16, 8, 0].map(s => { const c = ((hex >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

  const C = {
    zenDay: lin(0x2a68cc), zenLow: lin(0x3a62a8),
    horDay: lin(0xb2cfee), horLow: lin(0xf3c995),
    sunDay: lin(0xfff4e2), sunLow: lin(0xffb46a),
    hazeDay: lin(0xc4d6e8), hazeLow: lin(0xe6c9a6),
  };

  // three's ACESFilmicToneMapping (r128..r170 fit) + sRGB encode, used to colour fog to match the tone-mapped dome
  function aces(rgb, exposure) {
    const v = rgb.map(c => c * exposure / 0.6);
    const a = [0.59719 * v[0] + 0.35458 * v[1] + 0.04823 * v[2], 0.07600 * v[0] + 0.90834 * v[1] + 0.01566 * v[2], 0.02840 * v[0] + 0.13383 * v[1] + 0.83777 * v[2]];
    const f = x => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.4329510) + 0.238081);
    const b = a.map(f);
    const o = [1.60475 * b[0] - 0.53108 * b[1] - 0.07367 * b[2], -0.10208 * b[0] + 1.10813 * b[1] - 0.00605 * b[2], -0.00327 * b[0] - 0.07276 * b[1] + 1.07602 * b[2]];
    return o.map(c => { c = clamp(c, 0, 1); return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; });
  }

  function create(T, renderer, scene, opts = {}) {
    const NEW3 = +T.REVISION >= 155, LIGHT_K = NEW3 ? Math.PI : 1;
    const look = window.GPVisuals || null;
    const sunDir = new T.Vector3(0, 1, 0);
    const listeners = new Set();
    const state = { el: 40, az: -35, haze: 0.4, exposure: 1, low: 0 };
    const radius = opts.radius || 2900;
    const asphalt = lin(0x40444a);
    let ground = lin(opts.ground ?? 0x477033);

    // ---- sky radiance in linear HDR (shared by the dome and the reflection bake) ----
    let zen, hor, sunCol, hazeCol;
    function radiance(dx, dy, dz, forEnv) {
      const mu = dx * sunDir.x + dy * sunDir.y + dz * sunDir.z;
      const side = (mu + 1) / 2;
      if (dy < 0) {
        if (forEnv) { // the ground as a car sees it: dark, a touch of sun bounce, a soft horizon
          const t = ramp(0, -0.12, dy), g = 0.10 + 0.25 * Math.max(sunDir.y, 0);
          const h = mix3(hor, hazeCol, 0.5).map(c => c * 0.55);
          // Shallow reflections catch the verge. Down-facing surfaces see pavement.
          const verge = mix3(ground, asphalt, ramp(.22, .65, -dy));
          const bounce = verge.map((c,i) => c * g * 4 * (.65 + .35 * sunCol[i]));
          return mix3(h, bounce, t);
        }
        const t = ramp(0, -0.25, dy);
        return mix3(hazeCol.map(c => c * (0.9 + 0.2 * side)), hazeCol.map(c => c * 0.6), t);
      }
      // Keep the blue overhead reflection visible above the bright haze band.
      const h = Math.pow(dy, forEnv ? .23 : .36);
      let c = mix3(hor, zen, h);
      c = c.map(v => v * (0.82 + 0.36 * side * (1 - h * 0.6)));
      // haze band hugging the horizon
      const band = (1 - ramp(0, 0.16, dy)) * state.haze;
      c = mix3(c, hazeCol.map(v => v * (0.95 + 0.25 * side)), band * 0.5);
      // Mie forward scatter: broad aureole + tight halo
      const m = Math.max(mu, 0);
      const mie = 0.22 * Math.pow(m, 6) * (0.6 + state.haze) + 0.9 * Math.pow(m, 90) + 0.10 * Math.pow(m, 2) * state.low;
      return [c[0] + sunCol[0] * mie, c[1] + sunCol[1] * mie, c[2] + sunCol[2] * mie];
    }

    // ---- dome ----
    const domeGeo = new T.SphereGeometry(radius, 64, 40);
    const domeCol = new Float32Array(domeGeo.attributes.position.count * 3);
    domeGeo.setAttribute('color', new T.BufferAttribute(domeCol, 3));
    const dome = new T.Mesh(domeGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -10; dome.frustumCulled = false; dome.name = 'gp-sky-dome';
    scene.add(dome);

    // ---- sun disc + glare (sprite, depth tested so stands and trees hide it) ----
    function glowTex(size, draw) {
      const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
      const t = new T.CanvasTexture(c); if (NEW3) t.colorSpace = T.SRGBColorSpace; else t.encoding = T.sRGBEncoding; return t;
    }
    const sunTex = glowTex(256, (g, s) => {
      const r = s / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
      grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.035, 'rgba(255,253,245,1)'); grd.addColorStop(0.05, 'rgba(255,240,215,.55)');
      grd.addColorStop(0.16, 'rgba(255,225,180,.16)'); grd.addColorStop(0.45, 'rgba(255,210,160,.04)'); grd.addColorStop(1, 'rgba(255,200,150,0)');
      g.fillStyle = grd; g.fillRect(0, 0, s, s);
    });
    const spriteMat = (map, o) => new T.SpriteMaterial(Object.assign({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending }, o));
    const sunSprite = new T.Sprite(spriteMat(sunTex));
    sunSprite.renderOrder = -9; sunSprite.frustumCulled = false; sunSprite.name = 'gp-sun';
    scene.add(sunSprite);
    // lens ghosts along the sun-to-centre axis; drawn last, faded by how central the sun is
    const ghostTex = glowTex(64, (g, s) => {
      const r = s / 2, grd = g.createRadialGradient(r, r, r * 0.55, r, r, r);
      grd.addColorStop(0, 'rgba(255,255,255,.35)'); grd.addColorStop(0.8, 'rgba(255,255,255,.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, s, s);
    });
    const GHOST_LAYER = 5;
    const GHOSTS = [[0.55, 0.05, 0xffd9a0, 0.10], [0.1, 0.03, 0x9fd0ff, 0.07], [-0.35, 0.09, 0xb8ffc8, 0.05], [-0.75, 0.05, 0xffb0e0, 0.07], [-1.15, 0.14, 0xa0c8ff, 0.04]];
    const ghosts = GHOSTS.map(([k, size, col, op]) => {
      const s = new T.Sprite(spriteMat(ghostTex, { color: col, depthTest: false, opacity: 0 }));
      s.userData = { k, size, op }; s.renderOrder = 1000; s.layers.set(GHOST_LAYER); s.frustumCulled = false; scene.add(s); return s;
    });

    // ---- reflection bake: the same sky, dark ground, a hot sun ----
    let envRT = null, pmrem = null;
    function bakeEnv() {
      if (opts.environment === false) return;
      const env = new T.Scene(), geo = new T.SphereGeometry(50, 64, 32), p = geo.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / 50, y = p.getY(i) / 50, z = p.getZ(i) / 50, c = radiance(x, y, z, true);
        col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      }
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      env.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, toneMapped: false })));
      // the sun as a small, very bright ball: a crisp specular highlight on clearcoat and glass
      const k = 14 + 26 * (1 - state.low);
      const ball = new T.Mesh(new T.SphereGeometry(1.6, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(sunCol[0] * k, sunCol[1] * k, sunCol[2] * k), toneMapped: false }));
      ball.position.copy(sunDir).multiplyScalar(44); env.add(ball);
      try {
        pmrem = pmrem || new T.PMREMGenerator(renderer);
        const rt = pmrem.fromScene(env, 0.015);
        if (envRT) envRT.dispose();
        envRT = rt; scene.environment = rt.texture;
      } catch (e) { console.warn('747 GP sky: reflection bake skipped', e); }
      geo.dispose(); ball.geometry.dispose();
    }

    function paintDome() {
      const p = domeGeo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / radius, y = p.getY(i) / radius, z = p.getZ(i) / radius, c = radiance(x, y, z, false);
        domeCol[i * 3] = c[0]; domeCol[i * 3 + 1] = c[1]; domeCol[i * 3 + 2] = c[2];
      }
      domeGeo.attributes.color.needsUpdate = true;
    }

    // fog colour = the tone-mapped horizon, averaged around the compass
    function fogColour() {
      let r = 0, g = 0, b = 0; const n = 16;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = radiance(Math.sin(a) * 0.999, 0.02, Math.cos(a) * 0.999, false); r += c[0]; g += c[1]; b += c[2]; }
      return aces([r / n, g / n, b / n], state.exposure);
    }

    // setSun('golden') | setSun({el, az, haze, exposure, tint}) | setSun({dir: Vector3}).
    // tint: the track's own sky colour (hex), blended into the horizon and zenith.
    // {bake:false} skips the reflection re-bake (for small steps of a moving sun; bake again when it has moved a few degrees).
    let lastBakeEl = null;
    function setSun(changes, how = {}) {
      changes = typeof changes === 'string' ? PRESETS[changes] || PRESETS.midday : Object.assign({}, changes);
      if (changes.dir) {
        const d = changes.dir, len = Math.hypot(d.x, d.y, d.z) || 1;
        changes.el = Math.asin(clamp(d.y / len, -1, 1)) * 180 / Math.PI;
        changes.az = Math.atan2(d.x, d.z) * 180 / Math.PI;
        delete changes.dir;
      }
      Object.assign(state, changes);
      const el = state.el * Math.PI / 180, az = state.az * Math.PI / 180;
      sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
      state.low = 1 - ramp(3, 30, state.el);
      zen = mix3(C.zenDay, C.zenLow, state.low).map(c => c * (0.95 - 0.2 * state.low));
      hor = mix3(C.horDay, C.horLow, state.low * 0.9).map(c => c * 1.05);
      sunCol = mix3(C.sunDay, C.sunLow, state.low);
      hazeCol = mix3(C.hazeDay, C.hazeLow, state.low).map(c => c * 1.05);
      if (state.tint != null) {
        const t = lin(state.tint), m = Math.max(...t) || 1, n = t.map(c => c / m);
        hor = mix3(hor, n.map(c => c * 1.0), 0.3 * (1 - state.low));
        zen = mix3(zen, n.map(c => c * 0.55), 0.25 * (1 - state.low));
        hazeCol = mix3(hazeCol, n.map(c => c * 0.95), 0.3 * (1 - state.low));
      }
      if (state.grass) ground = state.grass.map(c => Math.pow(clamp(c, 0, 1), 2.2));
      paintDome();
      const fc = fogColour();
      if (scene.fog) { if (NEW3 && scene.fog.color.setRGB.length > 3) scene.fog.color.setRGB(fc[0], fc[1], fc[2], T.SRGBColorSpace); else scene.fog.color.setRGB(fc[0], fc[1], fc[2]); }
      if (scene.background && scene.background.isColor) scene.background.copy(scene.fog ? scene.fog.color : new T.Color(fc[0], fc[1], fc[2]));
      // lights: low sun = warmer, weaker key, bluer fill (that's where the contrast comes from)
      const key = opts.sun;
      if (key) {
        key.color.setRGB(sunCol[0], sunCol[1], sunCol[2]);
        key.intensity = (opts.sunIntensity ?? 2.1) * mix(1, 0.72, state.low) * LIGHT_K;
        // keep the light's aim relative to its target, so shadow code that parks the target on the car keeps working
        key.position.copy(sunDir).multiplyScalar(600);
        if (key.target) key.position.add(key.target.position);
      }
      const fill = opts.hemi;
      if (fill) {
        const sky = mix3(zen, hor, 0.45), gr = ground.map(c => c * (0.6 + 1.6 * Math.max(sunDir.y, 0)));
        const m = Math.max(sky[0], sky[1], sky[2]);
        fill.color.setRGB(sky[0] / m, sky[1] / m, sky[2] / m);
        const gm = Math.max(.001, gr[0], gr[1], gr[2]);
        fill.groundColor.setRGB(gr[0] / gm * 0.55, gr[1] / gm * 0.55, gr[2] / gm * 0.55);
        fill.intensity = (opts.hemiIntensity ?? 0.5) * mix(1, 0.8, state.low) * LIGHT_K;
      }
      if (opts.toneMapping !== false) {
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = state.exposure * (opts.exposure ?? 1);
      }
      if (how.bake !== false || lastBakeEl === null) { bakeEnv(); lastBakeEl = state.el; }
      for (const fn of listeners) fn(api);
    }

    const tmp = new T.Vector3(), ndc = new T.Vector3(), fwd = new T.Vector3();
    function update(camera) {
      camera.layers.enable(GHOST_LAYER);   // ghosts live on their own layer so cube-camera reflections skip them
      dome.position.copy(camera.position);
      const far = Math.min(radius * 0.92, camera.far * 0.9);
      sunSprite.position.copy(camera.position).addScaledVector(sunDir, far);
      const glare = far * Math.tan(9 * Math.PI / 180) * mix(1, 1.6, state.low);
      sunSprite.scale.set(glare, glare, 1);
      sunSprite.material.opacity = mix(1, 0.85, state.low);
      // screen position of the sun for ghosts and the shaft pass
      ndc.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera);
      camera.getWorldDirection(fwd);
      const facing = fwd.dot(sunDir);
      const onScreen = facing > 0 ? 1 - ramp(0.85, 1.35, Math.max(Math.abs(ndc.x), Math.abs(ndc.y))) : 0;
      const centre = onScreen * (1 - ramp(0.2, 1.2, Math.hypot(ndc.x, ndc.y)));
      for (const g of ghosts) {
        const u = g.userData;
        tmp.set(ndc.x * u.k, ndc.y * u.k, 0.5).unproject(camera);
        tmp.sub(camera.position).normalize().multiplyScalar(2).add(camera.position);
        g.position.copy(tmp);
        const s = 2 * Math.tan(camera.fov * Math.PI / 360) * 2 * u.size; g.scale.set(s, s, 1);
        g.material.opacity = u.op * centre * (opts.flare ?? 1);
        g.visible = g.material.opacity > 0.003;
      }
      if (look && opts.shafts !== false) {
        look.sun = look.sun || {};
        look.sun.x = ndc.x * 0.5 + 0.5; look.sun.y = ndc.y * 0.5 + 0.5;
        look.sun.amount = onScreen * mix(0.6, 1, state.low) * (opts.shafts || 1);
        look.sun.tint = aces(sunCol, 1);
      }
    }

    const api = {
      sunDir, state, presets: PRESETS, dome, sunSprite,
      get lastBakeEl() { return lastBakeEl; },
      setSun, update,
      onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      // for shadow code that keeps the light near the car: put the light dist metres up-sun of center
      placeLight(light, center, dist = 120) {
        light.position.copy(center).addScaledVector(sunDir, dist);
        if (light.target) { light.target.position.copy(center); light.target.updateMatrixWorld(); }
      },
      dispose() {
        scene.remove(dome, sunSprite, ...ghosts);
        domeGeo.dispose(); sunTex.dispose(); ghostTex.dispose();
        if (envRT) envRT.dispose(); if (pmrem) pmrem.dispose();
      },
    };
    setSun(opts.preset ? Object.assign({}, PRESETS[opts.preset] || PRESETS.midday, opts.sunAt || {}) : Object.assign({}, PRESETS.midday, opts.sunAt || {}));
    return api;
  }

  window.GPSky = { create, presets: PRESETS };
})();
