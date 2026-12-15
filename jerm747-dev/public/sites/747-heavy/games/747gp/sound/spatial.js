// 747 GP — Spatial sound stage (shared: every page that makes game sound)
// ------------------------------------------------------------------
// Sits between the mix and the speakers and does three jobs:
//
//  1. Places sounds in the world. emitter() gives a PannerNode you move
//     to a world position (metres, same axes as three.js), and listenTo()
//     follows the camera, so a wall on your right is in the right
//     speaker and a board you pass sweeps from front to side to behind.
//
//  2. Fits the image to the speakers you actually have.
//       headphones  HRTF panning (front / back / above cues), width 1
//       speakers    equal-power panning, slightly widened (M/S) for
//                   laptop and landscape-phone speaker pairs
//       mono        everything folded to the middle before it hits the
//                   speaker, so nothing phase-cancels; distance, level
//                   and brightness still tell you where things are
//       auto        picks one: a portrait phone gets a narrow image
//                   (its "stereo" pair is top / bottom), a landscape
//                   phone or tablet gets full stereo, a desktop or laptop
//                   gets the wide setting, a 1-channel output gets mono.
//                   Re-checks when the device rotates.
//
//  3. Low end that small speakers can play. Phone and laptop speakers
//     can't move air under ~150 Hz, so a "virtual bass" path makes the
//     harmonics of the low end (your ear fills in the fundamental) and
//     mixes them in, more for phones and mono, none on headphones.
//
//   const stage = GPSpatial.create(ctx, { mode: 'auto' });
//   mix.connect(stage.input); stage.output.connect(ctx.destination);
//   const em = stage.emitter({ ref: 4 }); src.connect(em.input); em.connect(bus);
//   every frame: em.at(x, y, z); stage.listenTo(camera);
//   stage.setMode('headphones');   stage.info → { mode, kind, width, hrtf, vbass }
//
// Classic script (sets window.GPSpatial) that also loads fine through import().
// ------------------------------------------------------------------
(function (root) {
  'use strict';
  const MODES = ['auto', 'speakers', 'headphones', 'mono'];

  function detect(ctx) {
    let touch = false, portrait = false;
    try { touch = matchMedia('(pointer:coarse)').matches; portrait = innerHeight > innerWidth; } catch (_) {}
    if (ctx.destination.maxChannelCount === 1) return { kind: 'mono-out', width: 0, hrtf: false, vbass: 1 };
    if (touch && portrait) return { kind: 'phone-portrait', width: 0.35, hrtf: false, vbass: 1 };
    if (touch) return { kind: 'phone-landscape', width: 1.1, hrtf: false, vbass: 0.85 };
    return { kind: 'desk', width: 1.2, hrtf: false, vbass: 0.45 };
  }
  function profile(ctx, mode) {
    if (mode === 'headphones') return { kind: 'headphones', width: 1, hrtf: true, vbass: 0 };
    if (mode === 'speakers') return { kind: 'speakers', width: 1.25, hrtf: false, vbass: 0.6 };
    if (mode === 'mono') return { kind: 'mono', width: 0, hrtf: false, vbass: 1 };
    return detect(ctx);
  }

  // soft "harmonic maker" curve: odd + even harmonics, no hard edges
  function harmonicCurve() {
    const n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(2.4 * x) * 0.8 + 0.35 * (Math.abs(x) - 0.5); }
    return c;
  }

  function setParam(p, v, t) { if (p.setTargetAtTime) p.setTargetAtTime(v, t, 0.03); else p.value = v; }
  function place(node, x, y, z) {
    if (node.positionX) { node.positionX.value = x; node.positionY.value = y; node.positionZ.value = z; }
    else node.setPosition(x, y, z);
  }

  function create(ctx, opts) {
    opts = opts || {};
    const input = ctx.createGain(); input.channelCount = 2; input.channelCountMode = 'explicit';
    const output = ctx.createGain();

    // --- width / mono fold: L' = aL + bR, R' = bL + aR with a = (1+w)/2, b = (1-w)/2 ---
    const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
    const LL = ctx.createGain(), LR = ctx.createGain(), RL = ctx.createGain(), RR = ctx.createGain();
    input.connect(split);
    split.connect(LL, 0); split.connect(LR, 0); split.connect(RL, 1); split.connect(RR, 1);
    LL.connect(merge, 0, 0); RL.connect(merge, 0, 0);   // into L
    LR.connect(merge, 0, 1); RR.connect(merge, 0, 1);   // into R

    // --- virtual bass: low band → harmonics → keep 2nd-4th harmonic region, mixed to the middle ---
    const vbIn = ctx.createGain(); vbIn.channelCount = 1; vbIn.channelCountMode = 'explicit'; vbIn.gain.value = 0.5;
    const vbLp = ctx.createBiquadFilter(); vbLp.type = 'lowpass'; vbLp.frequency.value = 120; vbLp.Q.value = 0.7;
    const vbDrive = ctx.createGain(); vbDrive.gain.value = 3;
    const vbShape = ctx.createWaveShaper(); vbShape.curve = harmonicCurve(); vbShape.oversample = '2x';
    const vbHp = ctx.createBiquadFilter(); vbHp.type = 'highpass'; vbHp.frequency.value = 150; vbHp.Q.value = 0.7;
    const vbLp2 = ctx.createBiquadFilter(); vbLp2.type = 'lowpass'; vbLp2.frequency.value = 520; vbLp2.Q.value = 0.6;
    const vbOut = ctx.createGain(); vbOut.gain.value = 0;
    input.connect(vbIn); vbIn.connect(vbLp); vbLp.connect(vbDrive); vbDrive.connect(vbShape); vbShape.connect(vbHp); vbHp.connect(vbLp2); vbLp2.connect(vbOut);
    vbOut.connect(merge, 0, 0); vbOut.connect(merge, 0, 1);

    // --- safety limiter so the bass path never pushes a small speaker into clipping ---
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 2; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.1;
    merge.connect(lim); lim.connect(output);

    const emitters = new Set();
    let mode = MODES.includes(opts.mode) ? opts.mode : 'auto', info = null;

    function apply() {
      const t = ctx.currentTime, p = profile(ctx, mode), w = p.width;
      const k = 1 + 0.41 * Math.max(0, 1 - w);   // equal-power make-up as the image narrows to mono
      setParam(LL.gain, k * (1 + w) / 2, t); setParam(RR.gain, k * (1 + w) / 2, t);
      setParam(LR.gain, k * (1 - w) / 2, t); setParam(RL.gain, k * (1 - w) / 2, t);
      setParam(vbOut.gain, 0.32 * p.vbass, t);
      const pm = p.hrtf ? 'HRTF' : 'equalpower';
      for (const e of emitters) if (e.panningModel !== pm) e.panningModel = pm;
      info = Object.assign({ mode }, p);
      stage.info = info;
    }

    // Emitter: a PannerNode with an `input` alias and an `at(x,y,z)` mover.
    // ref = distance (m) at full level; roll = how fast it falls off past that.
    function emitter(o) {
      o = o || {};
      const p = ctx.createPanner();
      p.panningModel = info && info.hrtf ? 'HRTF' : 'equalpower';
      p.distanceModel = o.model || 'inverse';
      p.refDistance = o.ref || 3; p.rolloffFactor = o.roll === undefined ? 1 : o.roll; p.maxDistance = o.max || 10000;
      p.coneInnerAngle = 360; p.coneOuterAngle = 360;
      p.input = p;
      p.at = (x, y, z) => { place(p, x, y, z); return p; };
      p.release = () => { emitters.delete(p); try { p.disconnect(); } catch (_) {} };
      emitters.add(p);
      return p;
    }

    // Listener from any three.js Object3D (reads its world matrix: no three import needed),
    // or plain numbers: listen(px,py,pz, fx,fy,fz, ux,uy,uz).
    const L = ctx.listener;
    function listen(px, py, pz, fx, fy, fz, ux, uy, uz) {
      if (L.positionX) {
        L.positionX.value = px; L.positionY.value = py; L.positionZ.value = pz;
        L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz;
        L.upX.value = ux; L.upY.value = uy; L.upZ.value = uz;
      } else { L.setPosition(px, py, pz); L.setOrientation(fx, fy, fz, ux, uy, uz); }
    }
    function listenTo(obj) {
      if (!obj || !obj.matrixWorld) return;
      const e = obj.matrixWorld.elements;
      const fl = Math.hypot(e[8], e[9], e[10]) || 1, ul = Math.hypot(e[4], e[5], e[6]) || 1;
      listen(e[12], e[13], e[14], -e[8] / fl, -e[9] / fl, -e[10] / fl, e[4] / ul, e[5] / ul, e[6] / ul);
    }

    function setMode(m) { mode = MODES.includes(m) ? m : 'auto'; apply(); return info; }
    const onTurn = () => { if (mode === 'auto') apply(); };
    try { addEventListener('resize', onTurn); addEventListener('orientationchange', onTurn); } catch (_) {}

    const stage = { input, output, emitter, listen, listenTo, setMode, get mode() { return mode; }, info: null, MODES };
    apply();
    return stage;
  }

  root.GPSpatial = { create, MODES };
})(typeof window !== 'undefined' ? window : globalThis);
