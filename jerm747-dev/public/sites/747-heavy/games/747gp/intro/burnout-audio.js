// Short mono stems rendered from car1200_v8 and GPFeedback's asphalt skid.
// Play through the selected GPSpatial output, preserving mono and separate FX levels.
window.burnoutSound = function(button, replay) {
  const read = key => { try { return localStorage.getItem('heavy-gp747'+key); } catch { return null; } };
  const level = (key, fallback) => {
    const n = parseFloat(read(key));
    return n >= 0 && n <= 1 ? n : fallback;
  };
  const master = level('vol',.7);
  const volumes = [level('eng',.8), level('fx',.8)];
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || !master || !volumes.some(Boolean)) return;
  let ctx, buffers, bus, disposed = false, requested = false;
  const started = performance.now();
  function init(){
    if (ctx) return;
    ctx = new Context();
    let mode;
    try { mode = JSON.parse(read('audio'))?.stage; } catch {}
    const stage = window.GPSpatial?.create(ctx,{mode});
    if (stage) stage.output.connect(ctx.destination);
    bus = ctx.createGain();
    bus.gain.value = master;
    bus.connect(stage?.input || ctx.destination);
    buffers = Promise.all(['rev','skid'].map(async name => {
      const res = await fetch('intro/'+name+'.mp3');
      if (!res.ok) throw Error(name);
      return ctx.decodeAudioData(await res.arrayBuffer());
    }));
  }
  async function play(manual) {
    try {
      init();
      const resume = manual ? ctx.resume() : Promise.resolve();
      const [clips] = await Promise.all([buffers, resume]);
      if (disposed || (!manual && requested)) return;
      const offset = manual ? 0 : (performance.now()-started)/1000;
      if (ctx.state !== 'running' || offset > .28) {
        button.hidden = manual;
        return;
      }
      button.hidden = true;
      if (manual) replay();
      const pan = ctx.createStereoPanner();
      pan.connect(bus);
      const now = ctx.currentTime;
      pan.pan.setValueAtTime(-.28 + .28*offset/.55, now);
      pan.pan.linearRampToValueAtTime(0, now+.55-offset);
      pan.pan.linearRampToValueAtTime(.94, now+1.09-offset);
      clips.forEach((buffer,i) => {
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        src.buffer = buffer;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(volumes[i],now+.018);
        src.connect(gain).connect(pan);
        src.start(now,offset);
      });
    } catch { button.hidden = true; }
  }
  button.onclick = e => {
    e.stopPropagation();
    requested = true;
    button.hidden = true;
    play(true);
  };
  if (read('sound') === '1') play(false);
  else button.hidden = false;
  return () => {
    disposed = true;
    button.hidden = true;
    if (!ctx) return;
    bus?.gain.setTargetAtTime(0,ctx.currentTime,.008);
    setTimeout(()=>ctx.close().catch(()=>{}),60);
  };
};
