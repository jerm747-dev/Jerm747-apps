// 747 GP — Audio manager (the one file the game talks to)
// ------------------------------------------------------------------
//   import { GPAudio } from './sound/gp-audio.js';
//   const audio = await GPAudio.create();      // once, at boot
//   window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
//
//   const eng = audio.engine('car', 1200);      // or audio.engine('sleeper') / ('f1')
//   eng.start();
//   // every frame:
//   eng.drive(speed01, throttle, dtMs);         // built-in sound gearbox
//   //   or, if you compute rpm yourself:  eng.set(rpm, throttle)
//
//   audio.play('click.up'); audio.play('chime.good');
//   audio.pause();  audio.resume();             // ducks engines + plays the sounds
//
// Spatial + low end (sound/spatial.js):
//   eng.place(x, y, z);  audio.listenTo(camera); // engine sits in the world, heard from the camera
//   const em = audio.emitter({ ref: 3 });         // any other sound: src → em.input, em.connect(audio.fxBus)
//   audio.setStage('auto' | 'speakers' | 'headphones' | 'mono');
//   audio.setLowEnd('tight' | 'full' | 'deep');  // bus EQ under every engine (default full)
//   GPAudio.create({ ctx }) reuses a context you already unlocked from a tap.
// ------------------------------------------------------------------
import { buildPreset, engineFor } from './engine-presets.js?v=20261218';
import { renderUISound, UI_SOUND_NAMES } from './ui-sounds.js';
import { SoundGearbox } from './gearbox.js';

export class GPAudio {
  static async create({ ctx, workletUrl, volume = 0.9, engineVolume = 0.8, uiVolume = 0.7, stage, lowEnd } = {}) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    ctx = ctx || new Ctx({ latencyHint: 'interactive' });
    const url = workletUrl || new URL('./engine-worklet.js?v=20261218', import.meta.url);
    if (!globalThis.GPSpatial) await import(new URL('./spatial.js', import.meta.url).href);
    await ctx.audioWorklet.addModule(url);
    const a = new GPAudio(ctx, { stage, lowEnd });
    a.setVolume({ master: volume, engines: engineVolume, ui: uiVolume });
    return a;
  }

  constructor(ctx, { stage = readStage(), lowEnd = readLowEnd() } = {}) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    // gentle bus compressor so 3+ engines never clip
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 4; this.comp.attack.value = 0.005; this.comp.release.value = 0.15;
    this.engineBus = ctx.createGain();
    this.engineDuck = ctx.createGain();   // used by pause/resume
    this.uiBus = ctx.createGain();
    this.fxBus = ctx.createGain();        // world sounds (wind, tyres, hits): ducked with the engines on pause
    // low end under every engine: a shelf for weight, a small dip in the 250-300 Hz "mud" so it stays tight
    this.lowShelf = ctx.createBiquadFilter(); this.lowShelf.type = 'lowshelf'; this.lowShelf.frequency.value = 110;
    this.mudCut = ctx.createBiquadFilter(); this.mudCut.type = 'peaking'; this.mudCut.frequency.value = 280; this.mudCut.Q.value = 1.1;
    this.engineBus.connect(this.lowShelf).connect(this.mudCut).connect(this.engineDuck).connect(this.comp);
    this.fxBus.connect(this.engineDuck);
    this.uiBus.connect(this.comp);
    const S = globalThis.GPSpatial;
    this.stage = S ? S.create(ctx, { mode: stage }) : null;
    this.comp.connect(this.master);
    if (this.stage) this.master.connect(this.stage.input), this.stage.output.connect(ctx.destination);
    else this.master.connect(ctx.destination);
    this.setLowEnd(lowEnd);

    this.buffers = {};
    for (const name of UI_SOUND_NAMES) {
      const [L, R] = renderUISound(name, ctx.sampleRate);
      const b = ctx.createBuffer(2, L.length, ctx.sampleRate);
      b.copyToChannel(L, 0); b.copyToChannel(R, 1);
      this.buffers[name] = b;
    }
    this.voices = new Set();
    this.paused = false;
  }

  // Browsers start audio suspended — call from the first tap/click/keypress
  unlock() { if (this.ctx.state !== 'running') return this.ctx.resume(); return Promise.resolve(); }

  setVolume({ master, engines, ui } = {}) {
    const t = this.ctx.currentTime;
    if (master !== undefined) this.master.gain.setTargetAtTime(master, t, 0.03);
    if (engines !== undefined) this.engineBus.gain.setTargetAtTime(engines, t, 0.03);
    if (ui !== undefined) this.uiBus.gain.setTargetAtTime(ui, t, 0.03);
  }

  // tight | full | deep — weight under the engines (all pages)
  setLowEnd(level = 'full') {
    const L = { tight: [1.5, -1.5], full: [4, -2.5], deep: [7, -3.5] }[level] || [4, -2.5];
    const t = this.ctx.currentTime;
    this.lowShelf.gain.setTargetAtTime(L[0], t, 0.05); this.mudCut.gain.setTargetAtTime(L[1], t, 0.05);
    this.lowEnd = level;
  }

  // auto | speakers | headphones | mono (see spatial.js)
  setStage(mode) { return this.stage ? this.stage.setMode(mode) : null; }
  emitter(opts) { return this.stage ? this.stage.emitter(opts) : null; }
  listenTo(obj) { if (this.stage) this.stage.listenTo(obj); }

  // UI one-shots. opts: { gain, rate, pan }
  play(name, { gain = 1, rate = 1, pan = 0 } = {}) {
    const b = this.buffers[name];
    if (!b) { console.warn('747GP sound: no UI sound', name); return; }
    const src = this.ctx.createBufferSource();
    src.buffer = b; src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = gain;
    let node = src.connect(g);
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(this.uiBus);
    src.start();
    return src;
  }

  // Engine voice by (type, class) or by preset id: engine('car',1200) | engine('sleeper') | engine('moto1800_twin')
  engine(typeOrId, cls, overrides) {
    const id = cls === undefined && typeOrId.includes('_') ? typeOrId : engineFor(typeOrId, cls);
    const family = typeOrId.includes('_') ? (id.startsWith('moto') ? 'moto' : id.startsWith('truck') ? 'truck' : id.startsWith('f1') ? 'f1' : id.startsWith('sleeper') ? 'sleeper' : 'car') : typeOrId;
    const v = new EngineVoice(this, buildPreset(id, overrides), family);
    this.voices.add(v);
    return v;
  }

  pause() {
    if (this.paused) return; this.paused = true;
    const t = this.ctx.currentTime;
    this.engineDuck.gain.cancelScheduledValues(t);
    this.engineDuck.gain.setTargetAtTime(0.0, t, 0.08);
    this.play('pause');
  }

  resume() {
    if (!this.paused) return; this.paused = false;
    const t = this.ctx.currentTime;
    this.engineDuck.gain.cancelScheduledValues(t);
    this.engineDuck.gain.setTargetAtTime(1.0, t + 0.15, 0.12);
    this.play('resume');
  }
}

class EngineVoice {
  constructor(audio, preset, family) {
    this.audio = audio;
    this.preset = preset;
    this.node = new AudioWorkletNode(audio.ctx, 'gp-engine', {
      numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2],
      processorOptions: { preset },
    });
    this.out = audio.ctx.createGain();
    this.out.gain.value = 0;
    this.node.connect(this.out).connect(audio.engineBus);
    this.gearbox = new SoundGearbox(preset, family);
    this._last = { rpm: -1, thr: -1, cut: -1 };
  }

  start(level = 1) { this.out.gain.setTargetAtTime(level, this.audio.ctx.currentTime, 0.05); return this; }
  stop() { this.out.gain.setTargetAtTime(0, this.audio.ctx.currentTime, 0.08); return this; }

  // direct control: rpm (number), throttle 0..1
  set(rpm, throttle = 0, cut = 0) {
    const L = this._last;
    if (Math.abs(rpm - L.rpm) > 3 || Math.abs(throttle - L.thr) > 0.01 || cut !== L.cut) {
      this.node.port.postMessage({ rpm, thr: throttle, cut });
      L.rpm = rpm; L.thr = throttle; L.cut = cut;
    }
  }

  // easy mode: speed as 0..1 of top speed, throttle 0..1 → gearbox handles rpm + shifts
  drive(speed01, throttle, dtMs = 16.7) {
    const g = this.gearbox.update(speed01, throttle, dtMs);
    this.set(g.rpm, g.throttle, g.cut);
    return g;   // { rpm, throttle, gear, cut } — handy for a tach / gear readout
  }

  // put this engine in the world (metres, three.js axes); the stage pans it from the listener
  place(x, y, z, opts) {
    if (!this.panner) {
      const em = this.audio.emitter(Object.assign({ ref: 6, roll: 0.9 }, opts));
      if (!em) return this;
      this.panner = em;
      this.out.disconnect(); this.out.connect(em); em.connect(this.audio.engineBus);
    }
    this.panner.at(x, y, z);
    return this;
  }

  // distance-based volume for AI cars (1 = right next to you)
  setLevel(level) { this.out.gain.setTargetAtTime(level, this.audio.ctx.currentTime, 0.05); }

  destroy() {
    this.stop();
    setTimeout(() => { this.node.port.postMessage({ kill: true }); this.node.disconnect(); this.out.disconnect(); if (this.panner) this.panner.release(); }, 400);
    this.audio.voices.delete(this);
  }
}

// Shared listening preferences, so a choice made in the proving straight carries into every race.
const PREF = 'heavy-gp747audio';
function readPref() { try { return JSON.parse(localStorage.getItem(PREF) || '{}'); } catch { return {}; } }
function readStage() { return readPref().stage || 'auto'; }
function readLowEnd() { return readPref().lowEnd || 'full'; }
export function saveAudioPrefs(p) { try { localStorage.setItem(PREF, JSON.stringify(Object.assign(readPref(), p))); } catch {} }
export { readPref as audioPrefs };
