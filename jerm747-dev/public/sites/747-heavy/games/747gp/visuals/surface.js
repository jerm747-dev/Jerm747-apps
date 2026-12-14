/* 747 GP track surface (1.4.0)
   Everything here is generated in the browser when a track loads, so it costs no download.
   - asphaltRelief(): turns any road/dirt colour canvas into a normal map (aggregate grain,
     long low bumps, raised paint lines), so the surface catches the sun like real asphalt.
   - buildWear(): one batched decal mesh per track with skid marks in the brake zones, rubber
     on the racing line, marbles off line, cracks, sealed cracks, repair patches, oil, old paint
     and fan graffiti. Placement is seeded by the track id, so a track always wears the same way.
   - kerbMaterial(): the red/white kerbs as painted, slightly glossy concrete with a normal map
     taken from the kerb art, plus dark contact edges (vertex colours) where they meet the ground.
   Mobile budget: one extra draw call (the decal mesh), a 1024² decal atlas + 512² normal atlas,
   and a 512×1024 road normal map. */
(() => {
  'use strict';
  // THREE is picked at boot (WebGPU build or classic r128), after this file loads: look it up per call.
  const T3 = () => window.THREE;
  const NEW3 = () => +T3().REVISION >= 155;
  const linear = t => { const THREE = T3(); if (NEW3()) t.colorSpace = THREE.NoColorSpace; else t.encoding = THREE.LinearEncoding; return t; };
  const srgb = t => { const THREE = T3(); if (NEW3()) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; return t; };

  function rng(str) {
    let h = 2166136261;
    for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

  // Tileable value noise on a gx×gy lattice, sampled at (x,y) in [0,1).
  function lattice(gx, gy, r) {
    const v = new Float32Array(gx * gy);
    for (let i = 0; i < v.length; i++) v[i] = r();
    return (x, y) => {
      const fx = x * gx, fy = y * gy, ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const x0 = ((ix % gx) + gx) % gx, x1 = (x0 + 1) % gx, y0 = ((iy % gy) + gy) % gy, y1 = (y0 + 1) % gy;
      const a = v[y0 * gx + x0], b = v[y0 * gx + x1], c = v[y1 * gx + x0], d = v[y1 * gx + x1];
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
  }

  // Height field (0..1, row-major, canvas orientation) -> tangent-space normal map canvas.
  // Wraps at the borders so tiling textures stay seamless. Canvas textures upload with flipY,
  // so canvas "down" is -v: the y slope changes sign.
  function normalCanvas(hgt, w, h, strength, wrap = true) {
    const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const at = (x, y) => {
      if (wrap) { x = (x + w) % w; y = (y + h) % h; } else { x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1); }
      return hgt[y * w + x];
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = -(at(x + 1, y) - at(x - 1, y)) * strength;
      const ny = (at(x, y + 1) - at(x, y - 1)) * strength;
      const k = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * w + x) * 4;
      d[i] = (nx * k * .5 + .5) * 255; d[i + 1] = (ny * k * .5 + .5) * 255; d[i + 2] = (k * .5 + .5) * 255; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  function lumOf(src, w, h) {
    const c = canvas(w, h), g = c.getContext('2d');
    g.drawImage(src, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    for (let i = 0; i < L.length; i++) L[i] = (d[i * 4] * .2126 + d[i * 4 + 1] * .7152 + d[i * 4 + 2] * .0722) / 255;
    return L;
  }
  // separable wrapped box blur
  function blur(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let s = 0; for (let k = -r; k <= r; k++) s += src[y * w + ((k + w) % w)];
      for (let x = 0; x < w; x++) { tmp[y * w + x] = s / n; s += src[y * w + (x + r + 1) % w] - src[y * w + (x - r + w) % w]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0; for (let k = -r; k <= r; k++) s += tmp[((k + h) % h) * w + x];
      for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[((y + r + 1) % h) * w + x] - tmp[((y - r + h) % h) * w + x]; }
    }
    return out;
  }

  // ---------------- road relief ----------------
  // src: the finished road colour canvas (lines included). widthM/lengthM: metres it covers.
  function asphaltRelief(src, opt = {}) {
    const w = opt.w || 512, h = opt.h || 1024, r = rng(opt.seed || 'asphalt');
    const L = lumOf(src, w, h), low = blur(L, w, h, 3), wide = blur(L, w, h, 9);
    const wm = opt.widthM || 12, lm = opt.lengthM || 24;
    // low bumps about every 1.5 m across / 3 m along, plus a finer 40 cm ripple
    const big = lattice(Math.max(2, Math.round(wm / 1.5)), Math.max(2, Math.round(lm / 3)), r);
    const mid = lattice(Math.max(3, Math.round(wm / .4)), Math.max(3, Math.round(lm / .4)), r);
    const grain = opt.grain ?? 1, bumps = opt.bumps ?? 1.4, paint = opt.paint ?? 1;
    const H = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, u = x / w, v = y / h;
      let z = (L[i] - low[i]) * 1.6 * grain;                 // stones up, voids down
      z += (big(u, v) - .5) * .9 * bumps + (mid(u, v) - .5) * .18 * bumps;
      if (paint) z += clamp((wide[i] - .62) * 6, 0, 1) * .55 * paint;   // thermoplastic lines stand proud
      H[i] = z;
    }
    return normalCanvas(H, w, h, opt.strength || 2.8);
  }
  function reliefTexture(src, opt) {
    const THREE = T3();
    const t = new THREE.CanvasTexture(asphaltRelief(src, opt));
    linear(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = opt && opt.aniso || 4;
    return t;
  }

  // ---------------- decal atlas ----------------
  // 1024² colour, height drawn in parallel at 512² (mid grey = flat).
  // x 0..511: eight 64-px strips running the full height (long marks laid along the track).
  // x 512..1023: 2×4 cells of 256² (marks placed as small quads).
  const STRIP = { skid0: 0, skid1: 1, skid2: 2, skid3: 3, rubber: 4, tar: 5, crack: 6, marbles: 7 };
  const CELL = { web: [0, 0], transverse: [1, 0], patch: [0, 1], oldpatch: [1, 1], oil: [0, 2], paint: [1, 2], tag: [0, 3], spin: [1, 3] };
  let ATLAS = null;
  function atlas() {
    const THREE = T3();
    if (ATLAS) return ATLAS;
    const r = rng('747gp-wear-atlas');
    const C = canvas(1024, 1024), g = C.getContext('2d');
    const HC = canvas(512, 512), hg = HC.getContext('2d');
    hg.fillStyle = 'rgb(128,128,128)'; hg.fillRect(0, 0, 512, 512); hg.scale(.5, .5);
    const both = fn => { fn(g, false); fn(hg, true); };
    const hcol = v => `rgb(${v},${v},${v})`;
    // jagged path helper (returns points)
    const jag = (x0, y0, x1, y1, steps, amp) => {
      const p = [[x0, y0]];
      for (let i = 1; i < steps; i++) { const t = i / steps; p.push([x0 + (x1 - x0) * t + (r() - .5) * amp, y0 + (y1 - y0) * t + (r() - .5) * amp]); }
      p.push([x1, y1]); return p;
    };
    const path = (c, p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); };
    const wearOut = (x, y, w, h, n, size) => {      // tyres scrub paint away
      g.save(); g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${.2 + r() * .6})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * size, 1 + r() * size * 3); }
      g.restore();
    };

    // --- skid marks: locked tyre rubber, fading in, heaviest where the lock was held
    for (let k = 0; k < 4; k++) {
      const x0 = k * 64, wd = 34 + k * 4, cx = x0 + 32;
      const flat = k === 3;
      for (let y = 8; y < 1016; y += 2) {
        const t = (y - 8) / 1008, ramp = Math.min(1, t / (.18 + r() * .04)) * (1 - Math.max(0, (t - .9) * 10) * .7);
        const a = clamp(ramp * (.5 + .35 * Math.sin(t * 9 + k) * .5 + r() * .15), 0, .85) * (flat && (y % 180 < 40) ? 1.15 : 1);
        const wob = Math.sin(t * 6.3 + k * 2) * 3;
        const grd = g.createLinearGradient(cx - wd / 2 + wob, 0, cx + wd / 2 + wob, 0);
        grd.addColorStop(0, 'rgba(14,12,11,0)'); grd.addColorStop(.18, `rgba(14,12,11,${a})`);
        grd.addColorStop(.82, `rgba(14,12,11,${a})`); grd.addColorStop(1, 'rgba(14,12,11,0)');
        g.fillStyle = grd; g.fillRect(cx - wd / 2 + wob, y, wd, 2);
      }
      // tread grooves: thinner rubber in 3-4 lines
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.45)';
      for (let j = 0; j < 3 + (k & 1); j++) g.fillRect(cx - wd / 2 + 7 + j * (wd - 14) / (2 + (k & 1)), 0, 2, 1024);
      g.restore();
    }
    // --- rubber line: soft, wide, streaky
    for (let y = 0; y < 1024; y += 4) {
      const a = .16 + r() * .08, grd = g.createLinearGradient(256, 0, 320, 0);
      grd.addColorStop(0, 'rgba(18,16,15,0)'); grd.addColorStop(.5, `rgba(18,16,15,${a})`); grd.addColorStop(1, 'rgba(18,16,15,0)');
      g.fillStyle = grd; g.fillRect(256, y, 64, 4);
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(10,9,8,${.05 + r() * .08})`; g.fillRect(262 + r() * 52, r() * 1024, 1 + r() * 2, 60 + r() * 300); }
    // --- tar snake: glossy sealant over a wandering crack (raised)
    {
      const p = jag(352, 6, 352, 1018, 40, 18);
      both((c, hgt) => { path(c, p); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 15; c.strokeStyle = hgt ? hcol(168) : 'rgba(8,8,9,.88)'; c.stroke(); });
      path(g, p); g.lineWidth = 4; g.strokeStyle = 'rgba(70,70,74,.35)'; g.stroke();     // sheen along the bead
    }
    // --- open longitudinal crack with branches (carved)
    {
      const p = jag(416, 4, 416, 1020, 70, 14);
      both((c, hgt) => {
        c.lineCap = c.lineJoin = 'round';
        path(c, p); c.lineWidth = hgt ? 5 : 3.2; c.strokeStyle = hgt ? hcol(30) : 'rgba(6,6,6,.92)'; c.stroke();
        for (let b = 0; b < 9; b++) {
          const s = p[2 + (r() * (p.length - 4) | 0)], q = jag(s[0], s[1], s[0] + (r() - .5) * 50, s[1] + (r() - .3) * 80, 6, 6);
          path(c, q); c.lineWidth = hgt ? 3 : 1.6; c.strokeStyle = hgt ? hcol(60) : 'rgba(8,8,8,.75)'; c.stroke();
        }
      });
      path(g, p); g.lineWidth = 7; g.strokeStyle = 'rgba(160,158,150,.10)'; g.stroke();  // dusty broken edge
    }
    // --- marbles: rubber pellets thrown off line
    for (let i = 0; i < 9000; i++) {
      const x = 452 + r() * 56, y = 4 + r() * 1016, s = .35 + r() * r() * 1.1, e = Math.abs(x - 480) / 28;
      if (r() > (.45 + .35 * Math.sin(y / 70)) * (1 - e * e)) continue;
      both((c, hgt) => { c.fillStyle = hgt ? hcol(185) : `rgba(16,14,12,${.45 + r() * .4})`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); });
    }

    const cell = (cx, cy) => [512 + cx * 256, cy * 256];
    // --- alligator / crack web
    {
      const [x0, y0] = cell(...CELL.web), N = 6, pts = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pts.push([x0 + 24 + i * 208 / N + (r() - .5) * 26, y0 + 24 + j * 208 / N + (r() - .5) * 26]);
      both((c, hgt) => {
        c.lineCap = c.lineJoin = 'round';
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
          const a = pts[j * (N + 1) + i], dx = a[0] - (x0 + 128), dy = a[1] - (y0 + 128);
          if (dx * dx + dy * dy > 98 * 98) continue;
          for (const [ni, nj] of [[i + 1, j], [i, j + 1]]) {
            if (ni > N || nj > N || r() < .2) continue;
            const b = pts[nj * (N + 1) + ni];
            path(c, jag(a[0], a[1], b[0], b[1], 5, 7));
            c.lineWidth = hgt ? 4 : 2.4; c.strokeStyle = hgt ? hcol(40) : 'rgba(8,8,8,.85)'; c.stroke();
          }
        }
      });
      g.save(); g.beginPath(); g.rect(x0, y0, 256, 256); g.clip();   // destination-in clears everything outside the shape
      g.globalCompositeOperation = 'destination-in';
      const m = g.createRadialGradient(x0 + 128, y0 + 128, 50, x0 + 128, y0 + 128, 122);
      m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(x0, y0, 256, 256); g.restore();
    }
    // --- transverse crack, half of it sealed
    {
      const [x0, y0] = cell(...CELL.transverse), p = jag(x0 + 6, y0 + 128, x0 + 250, y0 + 128, 24, 16);
      both((c, hgt) => {
        c.lineCap = c.lineJoin = 'round';
        path(c, p.slice(0, 14)); c.lineWidth = 14; c.strokeStyle = hgt ? hcol(165) : 'rgba(9,9,10,.86)'; c.stroke();
        path(c, p.slice(12)); c.lineWidth = hgt ? 5 : 3; c.strokeStyle = hgt ? hcol(30) : 'rgba(6,6,6,.9)'; c.stroke();
      });
    }
    // --- repair patches
    const patch = (cx, cy, base, seal, cracks) => {
      const [x0, y0] = cell(cx, cy), poly = [];
      const box = [[x0 + 14, y0 + 18], [x0 + 242, y0 + 12], [x0 + 246, y0 + 240], [x0 + 10, y0 + 244]];
      for (let i = 0; i < 4; i++) { const a = box[i], b = box[(i + 1) % 4]; for (let k = 0; k < 6; k++) { const t = k / 6; poly.push([a[0] + (b[0] - a[0]) * t + (r() - .5) * 5, a[1] + (b[1] - a[1]) * t + (r() - .5) * 5]); } }
      g.save(); path(g, poly); g.closePath(); g.clip();
      g.fillStyle = base; g.fillRect(x0, y0, 256, 256);
      for (let i = 0; i < 2600; i++) { const v = r() < .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${.04 + r() * .08})`; g.fillRect(x0 + r() * 256, y0 + r() * 256, 1 + r() * 2, 1 + r() * 2); }
      g.restore();
      both((c, hgt) => {
        if (hgt) { path(c, poly); c.closePath(); c.fillStyle = hcol(146); c.fill(); }
        path(c, poly); c.closePath(); c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = hgt ? hcol(175) : seal; c.stroke();
        if (cracks) for (let k = 0; k < 3; k++) {
          const q = jag(x0 + 30 + r() * 190, y0 + 30, x0 + 30 + r() * 190, y0 + 226, 12, 18);
          path(c, q); c.lineWidth = hgt ? 4 : 2; c.strokeStyle = hgt ? hcol(50) : 'rgba(10,10,10,.75)'; c.stroke();
        }
      });
    };
    patch(...CELL.patch, 'rgba(38,39,42,.96)', 'rgba(10,10,11,.9)', false);
    patch(...CELL.oldpatch, 'rgba(78,78,76,.7)', 'rgba(24,24,24,.7)', true);
    // --- oil / coolant stain
    {
      const [x0, y0] = cell(...CELL.oil);
      for (let i = 0; i < 26; i++) {
        const x = x0 + 128 + (r() - .5) * 120 * (i / 26), y = y0 + 128 + (r() - .5) * 150 * (i / 26), rx = 18 + r() * 52, ry = 14 + r() * 40;
        const grd = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
        grd.addColorStop(0, `rgba(20,16,12,${.10 + r() * .14})`); grd.addColorStop(.7, `rgba(20,16,12,${.08 + r() * .08})`); grd.addColorStop(1, 'rgba(20,16,12,0)');
        g.fillStyle = grd; g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 7); g.fill();
      }
      for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(14,10,8,${.3 + r() * .3})`; g.beginPath(); g.arc(x0 + 40 + r() * 176, y0 + 40 + r() * 176, 2 + r() * 6, 0, 7); g.fill(); }
    }
    // --- old paint: a faded marshal number / arrow, scrubbed by tyres
    {
      const [x0, y0] = cell(...CELL.paint);
      both((c, hgt) => {
        c.save(); c.translate(x0 + 128, y0 + 128); c.rotate(Math.PI);    // reads correctly when driving over it
        c.fillStyle = hgt ? hcol(150) : 'rgba(236,234,226,.78)';
        c.strokeStyle = c.fillStyle; c.lineWidth = 12;
        c.beginPath(); c.arc(0, -18, 72, 0, 7); c.stroke();
        c.font = '900 92px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('47', 0, -14);
        c.beginPath(); c.moveTo(-22, 74); c.lineTo(22, 74); c.lineTo(0, 112); c.closePath(); c.fill();
        c.restore();
      });
      wearOut(x0, y0, 256, 256, 2600, 3);
    }
    // --- fan graffiti: spray tag on the run-up to a corner
    {
      const [x0, y0] = cell(...CELL.tag), cols = ['255,140,26', '40,200,235', '250,226,60', '238,60,150', '245,245,245'];
      g.save(); g.translate(x0 + 128, y0 + 128); g.rotate(Math.PI); g.lineCap = g.lineJoin = 'round';
      for (let s = 0; s < 3; s++) {
        const col = cols[s % cols.length]; g.strokeStyle = `rgba(${col},.32)`; g.lineWidth = 3 + r() * 4; g.shadowColor = `rgba(${col},.35)`; g.shadowBlur = 7;
        g.beginPath(); let x = (r() - .5) * 180, y = (r() - .5) * 120; g.moveTo(x, y);
        for (let k = 0; k < 4; k++) g.bezierCurveTo(x + (r() - .5) * 160, y + (r() - .5) * 120, x + (r() - .5) * 160, y + (r() - .5) * 120, x = (r() - .5) * 190, y = (r() - .5) * 140);
        g.stroke();
      }
      g.shadowBlur = 5; g.shadowColor = 'rgba(250,240,200,.4)'; g.fillStyle = 'rgba(246,240,214,.62)';
      g.font = 'italic 900 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GO 747', 0, 6);
      g.restore();
      wearOut(x0, y0, 256, 256, 5200, 3);
    }
    // --- spin: two curved scuffs
    {
      const [x0, y0] = cell(...CELL.spin);
      for (const [rad, off] of [[150, 0], [118, 10]]) for (let k = 0; k < 18; k++) {
        g.strokeStyle = `rgba(14,12,11,${.05 + .045 * Math.sin(k / 18 * Math.PI)})`; g.lineWidth = 26 - k;
        g.beginPath(); g.arc(x0 + 10 + off, y0 + 250, rad, -Math.PI / 2 + .05 + k * .004, -.08 - k * .01); g.stroke();
      }
    }

    const map = srgb(new THREE.CanvasTexture(C)); map.anisotropy = 4;
    const hd = hg.getImageData(0, 0, 512, 512).data, H = new Float32Array(512 * 512);
    for (let i = 0; i < H.length; i++) H[i] = hd[i * 4] / 255;
    const normalMap = linear(new THREE.CanvasTexture(normalCanvas(H, 512, 512, 3.2, false)));
    ATLAS = { map, normalMap };
    return ATLAS;
  }

  // ---------------- decal placement ----------------
  // ctx: {T,S,DS,RW,hOff,RL,seed,density}. T[i] needs x,y,z,nx,nz,curv; RL (optional) off/brk/zone.
  function buildWear(ctx) {
    const THREE = T3();
    const { T, S, DS, RW, hOff } = ctx, RL = ctx.RL && ctx.RL.off ? ctx.RL : null;
    const r = rng('wear:' + ctx.seed), dens = ctx.density ?? 1;
    const L = S * DS, half = RW / 2, decals = [];
    const at = s => ((Math.round(s / DS) % S) + S) % S;
    const line = i => RL ? RL.off[at(i * DS)] : 0;
    const fit = (lat, w) => clamp(lat, -half + w / 2 + .15, half - w / 2 - .15);
    const add = d => { if (decals.length < 900) decals.push(d); };
    // strip: s0 metres from the line, len, lateral at start/end, width, strip index
    const strip = (s0, len, l0, l1, w, k, opt = {}) => {
      const y0 = r() * (1 - Math.min(1, len / 22)) * .6;              // pick a span of the strip so repeats differ
      add({ s0, len, l0: fit(l0, w), l1: fit(l1, w), w, u0: k * 64 / 1024, u1: (k + 1) * 64 / 1024, v0: y0, v1: Math.min(1, y0 + Math.max(.25, len / 22)), flip: r() < .5, ...opt });
    };
    const quad = (s0, len, lat, w, cellName, skew = 0) => {
      const [cx, cy] = CELL[cellName], u0 = (512 + cx * 256) / 1024, v0 = (cy * 256) / 1024;
      add({ s0, len, l0: fit(lat, w) - skew, l1: fit(lat, w) + skew, w, u0, u1: u0 + .25, v0, v1: v0 + .25, flip: r() < .5 });
    };

    // 1. brake zones: lock-ups and flat-spot pairs ending at turn-in
    if (RL && RL.brk) {
      let i = 0; while (i < S && RL.brk[i]) i++;
      for (let n = 0, run = -1; n <= S; n++) {
        const k = (i + n) % S, on = n < S && RL.brk[k];
        if (on && run < 0) run = n;
        if (!on && run >= 0) {
          const a = (i + run) * DS, b = (i + n) * DS, zone = b - a;
          if (zone > 12) {
            const pairs = Math.round((2 + Math.min(6, zone / 18)) * dens * (.7 + r() * .6));
            for (let p = 0; p < pairs; p++) {
              const len = 6 + r() * Math.min(26, zone * .8), s0 = a + zone * (.15 + r() * .85) - len * .6;
              const lat = line(s0 / DS) + (r() - .5) * 1.8, drift = (r() - .5) * 1.4, gauge = 1.5 + r() * .35;
              const kind = r() * 4 | 0, w = .2 + r() * .1;
              strip(s0, len, lat - gauge / 2, lat - gauge / 2 + drift, w, kind);
              if (r() < .8) strip(s0 + (r() - .5), len * (.75 + r() * .3), lat + gauge / 2, lat + gauge / 2 + drift, w, (kind + 1) % 4);
            }
          }
          run = -1;
        }
      }
    }
    // 2. corners: rubbered-in line, marbles off line, the odd spin
    for (let i = 0; i < S;) {
      if (!(T[i].curv > 1 / 160)) { i++; continue; }
      let j = i; while (j < S && T[j].curv > 1 / 160) j++;
      const s0 = i * DS - 10, len = (j - i) * DS + 25;
      for (let s = s0; s < s0 + len; s += 18) {
        const seg = 18 + r() * 8, l = line(s / DS), l2 = line((s + seg) / DS);
        strip(s, seg, l - .8, l2 - .8, 1.3, STRIP.rubber, { v0: 0, v1: 1 });
        strip(s, seg, l + .8, l2 + .8, 1.3, STRIP.rubber, { v0: 0, v1: 1 });
        if (r() < .7 * dens) {
          const side = l > 0 ? -1 : 1, m = l + side * (2.6 + r() * 1.6);
          strip(s, seg, m, line((s + seg) / DS) + side * (2.6 + r() * 1.6), 1.2 + r() * .8, STRIP.marbles);
        }
      }
      if (r() < .35 * dens) quad((j - 3) * DS, 5 + r() * 3, line(j) + (r() - .5) * 4, 5 + r() * 2, 'spin');
      i = j + 1;
    }
    // 3. age: cracks, sealed cracks, patches, oil
    for (let s = r() * 30; s < L; s += (22 + r() * 55) / dens) {
      const pick = r(), lat = (r() - .5) * RW * .85;
      if (pick < .28) strip(s, 3 + r() * 10, lat, lat + (r() - .5) * 2, .28, STRIP.crack);
      else if (pick < .5) strip(s, 3 + r() * 12, lat, lat + (r() - .5) * 3, .34, STRIP.tar);
      else if (pick < .64) quad(s, 2 + r() * 2.5, lat, 2 + r() * 2.5, 'web');
      else if (pick < .76) quad(s, .8 + r() * .4, (r() - .5) * 2, 3.5 + r() * (RW * .45), 'transverse');
      else if (pick < .86) quad(s, 2 + r() * 5, lat, 1.6 + r() * 2.8, r() < .5 ? 'patch' : 'oldpatch', (r() - .5) * .3);
      else if (pick < .94) quad(s, 1.2 + r() * 1.6, lat, 1 + r() * 1.4, 'oil');
    }
    // 4. the grid: oil drips where cars sit, before the line
    for (let k = 1; k <= 10; k++) quad(L - k * 8 - 2 + (r() - .5), 1.4 + r(), (k & 1 ? -1 : 1) * RW * .22 + (r() - .5) * .6, 1.2 + r() * .6, 'oil');
    // 5. old paint and fan graffiti near the edges
    for (let s = 120 + r() * 200; s < L - 60; s += (260 + r() * 360) / dens) {
      const edge = r() < .5 ? -1 : 1;
      quad(s, 2 + r() * .8, edge * (half - 1.8), 2 + r() * .8, r() < .6 ? 'tag' : 'paint');
    }

    // ---- mesh: every decal is a strip of quads that follows the track and its banking
    const pos = [], uv = [], idx = [];
    const pt = s => {
      const f = ((s / DS) % S + S) % S, i = Math.floor(f), j = (i + 1) % S, t = f - i, a = T[i], b = T[j];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, nx: a.nx + (b.nx - a.nx) * t, nz: a.nz + (b.nz - a.nz) * t, _a: a, _b: b, t };
    };
    const lift = .028;
    for (const d of decals) {
      const steps = Math.max(1, Math.ceil(d.len / 1.5)), base = pos.length / 3;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, p = pt(d.s0 + d.len * t), lat = d.l0 + (d.l1 - d.l0) * t;
        const v = d.v0 + (d.v1 - d.v0) * t;
        for (const side of [-1, 1]) {
          const o = lat + side * d.w / 2;
          const ya = hOff(p._a, o), yb = hOff(p._b, o);
          pos.push(p.x + p.nx * o, ya + (yb - ya) * p.t + lift, p.z + p.nz * o);
          uv.push((side < 0) !== d.flip ? d.u0 : d.u1, 1 - v);
        }
        if (k < steps) { const a = base + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
    }
    if (!idx.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const A = atlas();
    const mat = new THREE.MeshStandardMaterial({
      map: A.map, normalMap: A.normalMap, roughness: .8, metalness: 0, envMapIntensity: ctx.envIntensity ?? .3,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 1; mesh.name = 'track-wear'; mesh.userData.decals = decals.length;
    return mesh;
  }

  // ---------------- kerbs ----------------
  // Normal map from the kerb art (its cracks and tyre scuffs become real grooves) plus a bevel
  // where red meets white, so the stripes read as separate painted blocks.
  function kerbNormal(img, opt = {}) {
    const THREE = T3();
    const w = 256, h = 512, L = lumOf(img, w, h), low = blur(L, w, h, 2), H = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, edge = Math.min(Math.abs(y - h / 2), y, h - y);
      H[i] = (L[i] - low[i]) * 1.8 + Math.min(1, edge / 10) * .5;
    }
    const t = linear(new THREE.CanvasTexture(normalCanvas(H, w, h, opt.strength || 1.8)));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = opt.aniso || 4;
    return t;
  }
  function kerbMaterial(base, opt = {}) {
    const THREE = T3();
    return new THREE.MeshStandardMaterial({
      map: base, roughness: .68, metalness: 0, envMapIntensity: opt.envIntensity ?? .12,
      vertexColors: !!opt.vertexColors, side: THREE.DoubleSide, ...(opt.extra || {})
    });
  }
  // call when the kerb art arrives
  function dressKerb(mat, tex) {
    mat.map = tex;
    try { mat.normalMap = kerbNormal(tex.image); mat.normalScale.set(1, 1); } catch (e) { console.warn('kerb normal skipped', e); }
    mat.needsUpdate = true;
  }

  window.GPSurface = { rng, asphaltRelief, reliefTexture, atlas, buildWear, kerbNormal, kerbMaterial, dressKerb, normalCanvas };
})();
