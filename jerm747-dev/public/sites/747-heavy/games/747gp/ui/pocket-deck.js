// 747 Pocket Player deck for the Proving Straight (2026-12-14).
// A handheld shell drawn around the game: a thin glass bezel holds the 3D view, a thumb pad steers on the left and two
// equal gas / brake sliders sit side by side on the right, so one thumb can slide or rock across from gas to brake.
// Built after the jerm747.games Pocket Player and its 747 GP finish (gunmetal shell, chequered flag, "747 Pocket PLAYER").
// opts.title, opts.sysLeft / opts.sysRight ([[id,label],...]) relabel it for other pages (race.html uses it too).
// opts.ebrake adds a hold-to-slam E-BRAKE rocker above the pedals; input().ebrake reports it.
// opts.onShift(d) adds a – / + gear rocker right under the E-BRAKE (d = -1 / +1); showShifter(v) hides it for automatics.
// 2026-12-15: the steering well is much wider (it fills the left wing) and its thumb travel grows with it.
// The page reads input() every frame and calls render() with the car's pedal levels; nothing here touches the sim.
(function(){
'use strict';
const CSS=`
.pp{position:fixed;inset:0;z-index:1;display:none;touch-action:none;user-select:none;-webkit-user-select:none;
  --pp-gas:#ffac54;--pp-brake:#ff4b3e;--pp-ink:#eef0f1;--pp-dim:#8d9396;
  --pp-track-height:clamp(120px,39vmin,280px);
  --pp-wing:clamp(168px,25vw,290px);--pp-pad:clamp(8px,1.6vmin,14px);
  font-family:BarlowC,'Arial Narrow',Arial,sans-serif;color:var(--pp-ink)}
.pp.on{display:block}
.pp-shell{position:absolute;inset:0;display:grid;grid-template-columns:var(--pp-wing) minmax(0,1fr) var(--pp-wing);grid-template-rows:minmax(0,1fr);
  grid-template-areas:"l s r";gap:var(--pp-pad);
  padding:calc(var(--pp-pad) + env(safe-area-inset-top,0px)) calc(var(--pp-pad) + env(safe-area-inset-right,0px))
          calc(var(--pp-pad) + env(safe-area-inset-bottom,0px)) calc(var(--pp-pad) + env(safe-area-inset-left,0px));
  background:
    repeating-linear-gradient(90deg,#ffffff03 0 1px,#0000 1px 3px),
    radial-gradient(130% 90% at 50% -10%,#3a3e42 0%,#24272a 46%,#141618 100%);
  box-shadow:inset 0 1px 0 #ffffff24,inset 0 -2px 0 #00000080}
.pp-shell::after{content:'';position:absolute;left:0;right:0;top:0;height:3px;
  background:linear-gradient(90deg,#0000 6%,var(--pp-gas) 30%,var(--pp-brake) 70%,#0000 94%);opacity:.55;pointer-events:none}
@media (orientation:portrait){
  .pp-shell{grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr) min(48%,calc(var(--pp-track-height) + 154px));grid-template-areas:"s s" "l r"}
}

/* screen: thin glass bezel, hairline highlight, tiny status line */
.pp-screen-wrap{grid-area:s;position:relative;min-width:0;min-height:0;display:flex}
.pp-bezel{position:relative;flex:1;padding:5px;border-radius:16px;background:linear-gradient(#08090a,#030304);
  box-shadow:0 0 0 1px #ffffff17,0 1px 0 1px #ffffff0d,0 10px 28px #0009,inset 0 1px 0 #ffffff1c}
.pp-bezel::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:linear-gradient(155deg,#ffffff14 0%,#0000 22%);mix-blend-mode:screen}
.pp-screen{width:100%;height:100%;border-radius:11px;background:#000}
.pp-led{position:absolute;left:18px;top:1px;width:3px;height:3px;border-radius:50%;background:#62ff8a;box-shadow:0 0 5px #62ff8acc;z-index:1}

/* wings */
.pp-wing{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px}
.pp-left{grid-area:l}.pp-right{grid-area:r}
.pp-mark{align-self:stretch;display:flex;align-items:center;gap:8px;font:italic 700 clamp(13px,2.6vmin,18px)/1 BarlowC,Arial;letter-spacing:.02em;white-space:nowrap}
.pp-mark b{font-weight:800;letter-spacing:.06em;background:linear-gradient(90deg,#ffd27a,var(--pp-gas) 35%,var(--pp-brake) 70%,#c46bff);
  -webkit-background-clip:text;background-clip:text;color:transparent}
.pp-flag{flex:none;width:26px;height:14px;border-radius:2px;opacity:.85;
  background:repeating-conic-gradient(#e9ecef 0 25%,#1b1d1f 0 50%) 0 0/7px 7px;box-shadow:0 0 0 1px #ffffff26}
.pp-gp{align-self:stretch;font:700 9px BarlowC,Arial;letter-spacing:.32em;color:var(--pp-dim);margin-top:-4px}

/* steering thumb pad */
.pp-steer{container-type:size;flex:1;align-self:stretch;display:grid;place-items:center;min-height:0;position:relative}
.pp-well{--d:max(112px,min(calc(var(--pp-wing) - 18px),calc(100vmin - 150px),250px));width:var(--d);height:var(--d);border-radius:50%;position:relative;
  background:radial-gradient(circle at 50% 38%,#1a1c1f,#0c0d0f 70%);
  box-shadow:inset 0 3px 10px #000c,inset 0 -1px 0 #ffffff14,0 0 0 1px #ffffff12,0 0 0 6px #0000002e}
/* Fit the well and its label inside the grip, even with the address bar open. */
@supports (height:1cqh){
  .pp-well{--d:min(250px,calc(100cqw - 18px),calc(100cqh - 36px))}
}
.pp-well::after{content:'';position:absolute;left:50%;top:9%;width:2px;height:8px;margin-left:-1px;border-radius:1px;background:var(--pp-gas);opacity:.7}
.pp-cap{position:absolute;left:50%;top:50%;width:36%;height:36%;margin:-18% 0 0 -18%;border-radius:50%;
  background:radial-gradient(circle at 50% 40%,#3b4044 0%,#26292c 55%,#1a1c1e 100%);
  box-shadow:0 6px 14px #000b,inset 0 1px 0 #ffffff30,inset 0 -2px 4px #0008,0 0 0 1px #00000080;
  transform:translate(var(--x,0px),var(--y,0px));transition:transform .12s cubic-bezier(.3,1.4,.5,1)}
.pp-cap::before{content:'';position:absolute;inset:22%;border-radius:50%;
  background:repeating-radial-gradient(circle,#ffffff0d 0 1px,#0000 1px 4px);box-shadow:inset 0 2px 4px #0007}
.pp.steering .pp-cap{transition:none;box-shadow:0 6px 14px #000b,inset 0 1px 0 #ffffff30,0 0 0 2px var(--pp-gas)}
.pp-cap-label{position:absolute;bottom:-18px;left:0;right:0;text-align:center;font:700 9px BarlowC,Arial;letter-spacing:.3em;color:var(--pp-dim)}

/* gas / brake: two equal sliders and a rocker seam between them */
.pp-pedals{flex:1;align-self:stretch;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 8px minmax(0,1fr);gap:0;position:relative;
  max-height:calc(var(--pp-track-height) + 46px);margin:auto 0}
.pp-pedal{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:5px;min-height:0}
.pp-pedal b{font:400 16px/1 Heavy,BarlowC,Arial;text-align:center;font-variant-numeric:tabular-nums;color:var(--pp-dim)}
.pp-pedal span{font:700 10px/1 BarlowC,Arial;letter-spacing:.28em;text-align:center;color:var(--pp-dim);padding-left:.28em}
.pp-track{--c:var(--pp-gas);position:relative;flex:1;min-height:60px;border-radius:14px;overflow:hidden;
  background:linear-gradient(#0d0e10,#141618);box-shadow:inset 0 3px 9px #000d,inset 0 -1px 0 #ffffff12,0 0 0 1px #ffffff10}
.pp-pedal[data-p=brake] .pp-track{--c:var(--pp-brake)}
.pp-track::before{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;
  background:repeating-linear-gradient(to top,#0000 0 calc(25% - 1px),#ffffff1c calc(25% - 1px) 25%)}
.pp-fill{position:absolute;left:0;right:0;bottom:0;height:0;
  background:linear-gradient(to top,color-mix(in srgb,var(--c) 70%,#000),var(--c));opacity:.9;
  box-shadow:0 0 18px color-mix(in srgb,var(--c) 60%,#0000)}
.pp-knob{position:absolute;left:8%;right:8%;bottom:0;height:12px;margin-bottom:-6px;border-radius:6px;z-index:3;opacity:0;
  background:linear-gradient(#f4f5f6,#b9bdc0);box-shadow:0 2px 6px #000a,inset 0 -1px 0 #0004;transition:opacity .15s}
.pp-pedal.on .pp-knob{opacity:1}
.pp-pedal.on b,.pp-pedal.on span{color:var(--pp-ink)}
.pp-pedal.on .pp-track{box-shadow:inset 0 3px 9px #000d,0 0 0 1px var(--c),0 0 14px color-mix(in srgb,var(--c) 45%,#0000)}
.pp-seam{position:relative}
.pp-seam::before{content:'';position:absolute;left:50%;top:18px;bottom:18px;width:2px;margin-left:-1px;border-radius:1px;
  background:linear-gradient(#0000,#ffffff2a 20%,#ffffff2a 80%,#0000)}
.pp-seam::after{content:'';position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;
  background:#2c3034;box-shadow:inset 0 1px 0 #ffffff30,0 1px 2px #000a}

/* Leave carbon between the 6px recess rims, the seam and the glass.
   Inset only the artwork so the pedal sampling area stays full width. */
.pp-right{--inset:8px;--pair-width:calc(clamp(60px,17.5vmin,104px)*2 + 32px)}
.pp-right .pp-pedals{align-self:center;width:min(100%,var(--pair-width))}
.pp-right .pp-pedal[data-p=brake]{padding-inline:var(--inset) 4px}
.pp-right .pp-pedal[data-p=gas]{padding-inline:4px var(--inset)}
.pp-right .pp-pedal{gap:10px}
.pp-right .pp-eb{position:relative;margin-inline:var(--inset)}
.pp-right .pp-eb::before{content:'';position:absolute;inset:0 calc(-1 * var(--inset))}
.pp-right{gap:12px}
@media (orientation:portrait){
  .pp-right{padding-top:12px}
}
@media (max-height:300px){
  .pp-right{gap:6px}
  .pp-right .pp-pedal{gap:7px}
  .pp-right .pp-track{min-height:26px}
}

/* e-brake: a wide red rocker across the top of the pedals; hold to slam all four brakes */
.pp-eb{appearance:none;align-self:stretch;flex:none;height:clamp(30px,6.5vmin,42px);border-radius:12px;border:0;cursor:pointer;touch-action:none;
  font:700 11px BarlowC,Arial;letter-spacing:.3em;padding-left:.3em;color:#ffd9d4;
  background:linear-gradient(#4a1712,#2a0b08);box-shadow:0 3px 6px #000a,inset 0 1px 0 #ff8a7a40,0 0 0 1px #ff4b3e66}
.pp-eb.on{color:#fff;background:linear-gradient(#ff6a55,#d8271a);transform:translateY(1px);box-shadow:0 1px 2px #000a,0 0 16px #ff4b3e,0 0 0 1px #fff}

/* gear rocker: – / + under the e-brake */
.pp-shift{display:flex;gap:8px;flex:none;align-self:stretch}
.pp-right .pp-shift{margin-inline:var(--inset)}
.pp-shift[hidden]{display:none}
.pp-shift button{appearance:none;flex:1;height:clamp(28px,6vmin,38px);border-radius:12px;border:0;cursor:pointer;touch-action:none;
  font:700 18px/1 BarlowC,Arial;color:#ffe2b8;background:linear-gradient(#3e2a10,#221505);box-shadow:0 3px 6px #000a,inset 0 1px 0 #ffc77a40,0 0 0 1px #ffae4566}
.pp-shift button:active{color:#111;background:linear-gradient(#ffc76e,#e08a2a);transform:translateY(1px)}
/* system buttons */
.pp-sys{display:flex;gap:clamp(8px,2vmin,14px);justify-content:center;flex:none}
.pp-sys button{appearance:none;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;color:var(--pp-dim);
  font:700 8.5px BarlowC,Arial;letter-spacing:.24em}
.pp-sys button i{display:block;width:34px;height:11px;border-radius:6px;background:linear-gradient(#3a3f43,#1f2225);
  box-shadow:0 2px 3px #000a,inset 0 1px 0 #ffffff26}
.pp-sys button:active i{transform:translateY(1px);box-shadow:0 1px 1px #000a,inset 0 1px 0 #ffffff14}
.pp-sys button.start i{background:linear-gradient(#ffbd6b,#d8792a);box-shadow:0 2px 3px #000a,inset 0 1px 0 #fff6}

@media (orientation:landscape) and (max-height:430px){
  .pp{--pp-wing:clamp(150px,24vw,230px);--pp-pad:7px}
  .pp-mark{font-size:13px}.pp-gp{display:none}
  .pp-pedals{max-height:calc(var(--pp-track-height) + 42px)}
  .pp-pedal b{font-size:13px}.pp-pedal span{font-size:9px}
  .pp-sys button i{width:28px;height:9px}
  .pp-eb{height:28px;font-size:10px}
  .pp-shift button{height:26px;font-size:16px}
}
@media (orientation:portrait){
  .pp-wing{padding-top:6px}
  .pp-track{min-height:30px}
}
/* Bold carbon grips, with a baked 96 px repeating twill tile. */
.pp.carbon{--pp-dim:#c2c8cf;--scale:32px;--edge:calc(var(--pp-wing) + var(--pp-pad)*1.8)}
.carbon .pp-shell{background:linear-gradient(#4c5156,#16191c 7%,#08090b 92%,#26282a);isolation:isolate}
.carbon .pp-shell:before,.carbon .pp-shell:after{
content:'';position:absolute;top:0;bottom:0;width:var(--edge);height:auto;opacity:1;z-index:-1;pointer-events:none;
background:
linear-gradient(0deg,#000b,transparent 9%,transparent 87%,#daeaff14 97%,#fcffff4a),
linear-gradient(90deg,#020306cf,#05070c59 7%,#acbfce24 20%,#cad8ef08 45%,transparent 75%,#0006 96%,#e2ecff42 97%,#05070b 99%),
linear-gradient(104deg,#0006 0%,#0002 14%,#d1e4ff34 24%,#ebf5ff4a 25%,#ffffff0f 25.6%,transparent 42%,#0004 75%),
url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAAAXNSR0IArs4c6QAABPBJREFUeF7tndlOG0EQRWm2ByMc4wUTZYOwiCTK//+QLRaxCokHsHFULWrSHtsiCn0G3RGWRhmbqJP0dVXf7jpTCc1WZ7L0/Aoh+O3Ur6/5fDQaFWO9Zpz0L5SO4+OPx+OltbW1eNm9Xaurq/Gye/t9/t7u/f3Kykq8t8vu7Xp8fIyX3fuLGj90tz9GAYjJsXF9gqjx7+/v4xw9PT3FyfcJdwHss3TC7efl9zbZqQB2b58tLy8XAlDjFwJQUZBGACF0WQCf8P8VwATyCJgnQO7xw6cvu0UKIkQoC5BbhJubm6XJZFJEwEsTZD/3b7ynpDQCygJY5KLj7+0fTQmQO1XQEXB+fh6/N+UcbX+upyS7T9eENOd7SjIR7P5f14Bc44dvewfSEXBxcaEtwOeve9KL8PX19VwBZFyQpaDcaSe1jBaq5PiegiiX4v8WavxwdPxLWoDhcDhlQ19ahF+yoZW7oP3DY+mN2NnZGetSaBe0+/1wZhHOaRUtF8975UpLl5eX2ovwwdEPaRt6enqqLcDxz9/SKWgwGGi7oLpEAOVScBdUlzXABXh3QaWTVfo42vYB6FkN7YLU9wEnJyfai7D6Tvj9LKhk8sv+ni7I3N7earsg9dPQq6sr7YqYej3AU5CsC1KviN3d3Wm7IC/KE+XItChPjf/w8KDtgtSpCHkBquKCKK6G5nZSk5frBDcdB+eC1Lmd9fX1qAEx+XFceg1Q53ZcAGoNw7kgdW5nc3Nzpp6UMxoCvQ9Q53ba7faUADknP6YgeiesflbTarXYCKC5IHVux1NQ7m9+sabQp6Hq3I6lIGryYwqi6wHq3E6/32cFoLkgdW6n2+0WawARCYGuCatzO/MW4awbM5qKUOd20gjIOvHPj4MFmgtS53Z2dnbYFFRVBKhyO3gEVLUGqFas8DWAdkHq3E6n02FTEL0PUOd2er0euw+gd8J1OAsi/H9xFEGfBalzOxsbG2xBhj4NVed2ms0mexpK1wPUuZ2yC8qdjvCKmDq302g02Aiga8Lq2EjaLwI5iqC5oLoIkDv1FC7IuaB3budvppnXj4j49scxXQDVsxqa26Hx+hkB1J6xorkduttL+LDVnSg/Y0VzO3S/oyiA5SLVfjs0t1NJBCgLQHM7bxYBKv12aG4HX4Q9Bam6IJrbofsdFWuAasWK5nZwAVrtnrQLorkd+kn/YALUbRHOuWul+x3JC0BTC7gNXRQBKi6I5nYqS0GqLqg2EaDqgmhuB18Dtjrb0i6I5nbwFGQCKLsgmtvB9wHqAlgKoqpV9sV8MwFUXBDN7eBnQR4Bqi6I5nbw09CyAGoVMZrbwTdi7W5f2gXR3A4eASaAsguiuZ1KIqAOAlBOCF+Eq+KCcp5QVsntuAAUN4VzQercDt3vCOeC1Lkdut8RzgWpczt4vyOaC1Lnduh+RziYpc7t0M+4LRQg11mQOrdD9zuawVJy/2+k6twO3e8I54LUuR2631GkIkg6Wp3bwfsd0VyQes2W7neEc0Hq1ALd72ihALlckDq3Q/c7KgSgKmJ1iQBqfmYEyF0Rq8saQHFTgeaC1LkdvN8RjaWoczt0v6MYAWRFTJ3bwc+CFgmQywWpczt0v6MiAqhVXp3bofsdzQhAu6DcxXOaWqD7HQWaC1LndvB+RzQXpM7t0O12YgSQLsgFyJ16vLkMze3QAvwBIgFQMv/OsH0AAAAASUVORK5CYII=) 0 0/var(--scale) var(--scale);
box-shadow:inset 2px 2px 2px #ffffff40,inset 0 -5px 7px #000c;
border-radius:0 18px 18px 0}
.carbon .pp-shell:before{left:0;width:calc(var(--edge) + env(safe-area-inset-left))}
.carbon .pp-shell:after{left:auto;right:0;transform:scaleX(-1);width:calc(var(--edge) + env(safe-area-inset-right))}
.carbon .pp-wing{text-shadow:0 1px 2px black}
.carbon .pp-mark{padding-left:6px}
.carbon .pp-mark b{color:#ffae52;background:none}
.carbon .pp-well,.carbon .pp-track{box-shadow:inset 0 5px 10px #000,0 0 0 2px #070809,0 1px 0 3px #ffffff45,0 0 0 6px #080a0c85,0 6px 12px #0009}
.carbon .pp-cap{background:radial-gradient(circle at 50% 30%,#494c52,#232528 68%,#101115 72%);box-shadow:inset 0 2px 2px #ffffff50,0 4px 0 #08090b,0 8px 10px #000d}
.carbon .pp-sys button i{box-shadow:0 0 0 2px #050608,0 1px 0 3px #ffffff32,inset 0 1px 1px #fff6}
.carbon .pp-bezel{box-shadow:0 0 0 1px #75797e,0 0 0 3px #050608,0 3px 7px black}
@media(orientation:portrait){
.pp.carbon{--edge:50%}
.carbon .pp-shell:before,.carbon .pp-shell:after{
  grid-row:2;top:calc(-.5 * var(--pp-pad));bottom:calc(-1 * var(--pp-pad) - env(safe-area-inset-bottom));
  border-radius:16px 12px 0 0;width:50%}
}

`;

// system buttons: [[id, label], ...]; 'start' gets the orange cap
const sysHTML=list=>list.map(([id,label])=>`<button type="button"${id==='start'?' class="start"':''} data-b="${id}"><i></i>${label}</button>`).join('');
function mount(opts){
  opts=opts||{};
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const el=document.createElement('div');el.className='pp carbon';el.setAttribute('aria-label','747 Heavy controller');
  el.innerHTML=`<div class="pp-shell">
    <div class="pp-wing pp-left">
      <div class="pp-mark"><span class="pp-flag" aria-hidden="true"></span><span>747 <b>HEAVY</b></span></div>
      <div class="pp-gp">${opts.title||'747 GP · PROVING STRAIGHT'}</div>
      <div class="pp-steer"><div class="pp-well"><i class="pp-cap"></i><div class="pp-cap-label">STEER</div></div></div>
      <div class="pp-sys">${sysHTML(opts.sysLeft||[['reset','RESET'],['view','VIEW']])}</div>
    </div>
    <div class="pp-screen-wrap"><div class="pp-bezel"><i class="pp-led" aria-hidden="true"></i><div class="pp-screen"></div></div></div>
    <div class="pp-wing pp-right">
      ${opts.ebrake?'<button type="button" class="pp-eb">E-BRAKE</button>':''}
      ${opts.onShift?'<div class="pp-shift" hidden><button type="button" data-d="-1" aria-label="Shift down">–</button><button type="button" data-d="1" aria-label="Shift up">+</button></div>':''}
      <div class="pp-pedals">
        <div class="pp-pedal" data-p="brake"><b>0</b><div class="pp-track"><i class="pp-fill"></i><i class="pp-knob"></i></div><span>BRAKE</span></div>
        <div class="pp-seam" aria-hidden="true"></div>
        <div class="pp-pedal" data-p="gas"><b>0</b><div class="pp-track"><i class="pp-fill"></i><i class="pp-knob"></i></div><span>GAS</span></div>
      </div>
      <div class="pp-sys">${sysHTML(opts.sysRight||[['doors','DOORS'],['start','START']])}</div>
    </div>
  </div>`;
  document.body.appendChild(el);
  const q=s=>el.querySelector(s);
  const screen=q('.pp-screen'),left=q('.pp-left'),well=q('.pp-well'),cap=q('.pp-cap'),pedals=q('.pp-pedals');
  const P={brake:q('[data-p=brake]'),gas:q('[data-p=gas]')};
  const T={brake:P.brake.querySelector('.pp-track'),gas:P.gas.querySelector('.pp-track')};
  const F={brake:P.brake.querySelector('.pp-fill'),gas:P.gas.querySelector('.pp-fill')};
  const K={brake:P.brake.querySelector('.pp-knob'),gas:P.gas.querySelector('.pp-knob')};
  const R={brake:P.brake.querySelector('b'),gas:P.gas.querySelector('b')};
  const ptr=new Map();      // pointerId -> {type:'steer',ox,oy} | {type:'pedal',kind,val,t}
  const out={steer:0,steerActive:false,gas:0,brake:0,ebrake:false};
  const eb=q('.pp-eb'),ebIds=new Set();
  if(eb){
    const sync=()=>{out.ebrake=ebIds.size>0;eb.classList.toggle('on',out.ebrake);};
    eb.addEventListener('pointerdown',e=>{ebIds.add(e.pointerId);try{eb.setPointerCapture(e.pointerId);}catch(_){}sync();buzz(30);opts.onTouch&&opts.onTouch();e.preventDefault();e.stopPropagation();},{passive:false});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])eb.addEventListener(ev,e=>{ebIds.delete(e.pointerId);sync();});
    eb.addEventListener('contextmenu',e=>e.preventDefault());
  }
  const shiftEl=q('.pp-shift');
  if(shiftEl)shiftEl.querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{opts.onShift(+b.dataset.d);buzz(15);opts.onTouch&&opts.onTouch();e.preventDefault();e.stopPropagation();},{passive:false}));
  let on=false;
  const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms);}catch(_){}};

  el.querySelectorAll('.pp-sys button').forEach(b=>b.addEventListener('click',()=>{const f=opts.buttons&&opts.buttons[b.dataset.b];if(f)f();}));

  // Which pedal is under x: the seam splits them, with a few px of hysteresis so a thumb resting on the seam doesn't flicker.
  function pedalAt(x,prev){
    const mid=(T.brake.getBoundingClientRect().right+T.gas.getBoundingClientRect().left)/2,hy=prev?5:0;
    if(prev==='brake')return x<mid+hy?'brake':'gas';
    if(prev==='gas')return x>mid-hy?'gas':'brake';
    return x<mid?'brake':'gas';
  }
  function pedalSample(p,x,y){
    const kind=pedalAt(x,p.kind);
    if(p.kind&&kind!==p.kind)buzz(kind==='brake'?12:6);
    p.kind=kind;
    const r=T[kind].getBoundingClientRect();
    p.t=Math.min(1,Math.max(0,1-(y-r.top)/r.height));
    p.val=opts.pedalValue?opts.pedalValue(kind,p.t):0.15+0.85*p.t;
  }
  function refresh(){
    let g=0,b=0,gt=-1,bt=-1,steer=null;
    for(const p of ptr.values()){
      if(p.type==='pedal'){if(p.kind==='gas'){g=Math.max(g,p.val);gt=Math.max(gt,p.t);}else{b=Math.max(b,p.val);bt=Math.max(bt,p.t);}}
      else steer=p;
    }
    out.gas=g;out.brake=b;out.steer=steer?steer.v:0;out.steerActive=steer!==null;
    P.gas.classList.toggle('on',gt>=0);P.brake.classList.toggle('on',bt>=0);
    if(gt>=0)K.gas.style.bottom=(gt*100).toFixed(1)+'%';
    if(bt>=0)K.brake.style.bottom=(bt*100).toFixed(1)+'%';
    el.classList.toggle('steering',out.steerActive);
    cap.style.setProperty('--x',steer && steer.x || '0px');
    cap.style.setProperty('--y',steer && steer.y || '0px');
  }

  el.addEventListener('pointerdown',e=>{
    if(e.target.closest('.pp-sys,.pp-eb,.pp-shift'))return;
    const pr=pedals.getBoundingClientRect(),lr=left.getBoundingClientRect();
    if(e.clientX>=pr.left-14&&e.clientX<=pr.right+14&&e.clientY>=pr.top-28&&e.clientY<=pr.bottom+28){
      const p={type:'pedal',kind:null,val:0,t:0};pedalSample(p,e.clientX,e.clientY);ptr.set(e.pointerId,p);buzz(p.kind==='brake'?12:6);
    }else if(e.clientX>=lr.left&&e.clientX<=lr.right&&e.clientY>=lr.top&&e.clientY<=lr.bottom){
      ptr.set(e.pointerId,{type:'steer',ox:e.clientX,oy:e.clientY,v:0});
    }else return;
    try{el.setPointerCapture(e.pointerId);}catch(_){}
    opts.onTouch&&opts.onTouch();
    refresh();e.preventDefault();
  },{passive:false});
  el.addEventListener('pointermove',e=>{
    const p=ptr.get(e.pointerId);if(!p)return;
    if(p.type==='pedal')pedalSample(p,e.clientX,e.clientY);
    else{
      const reach=Math.max(1,well.clientWidth*0.72*(opts.reach?opts.reach():100)/100);
      let dx=e.clientX-p.ox;
      if(Math.abs(dx)>reach){p.ox=e.clientX-Math.sign(dx)*reach;dx=Math.sign(dx)*reach;}   // origin follows, so reversing is instant
      const raw=dx/reach;p.v=opts.steerCurve?opts.steerCurve(raw):Math.sign(raw)*Math.pow(Math.abs(raw),1.25);
      // Circular cap travel. Only horizontal displacement drives the car.
      const dy=Math.max(-reach,Math.min(reach,e.clientY-p.oy));
      p.oy=e.clientY-dy;
      // Visual travel fills the well independently of the saved steering reach.
      const radius=Math.max(0,(well.clientWidth-cap.offsetWidth)/2-3);
      const scale=radius/Math.max(1,Math.min(reach,well.clientWidth*.4),Math.hypot(dx,dy));
      p.x=(dx*scale).toFixed(1)+'px';
      p.y=(dy*scale).toFixed(1)+'px';
    }
    refresh();e.preventDefault();
  },{passive:false});
  const end=e=>{if(ptr.delete(e.pointerId))refresh();};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);

  // keep the game's stage glued over the screen
  let stage=opts.stage||null;
  function place(){
    if(!stage)return;
    if(!on){stage.style.cssText='';return;}
    const r=screen.getBoundingClientRect();
    stage.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;right:auto;bottom:auto;border-radius:11px;overflow:hidden;z-index:2`;
  }
  const ro=window.ResizeObserver?new ResizeObserver(place):null;
  if(ro)ro.observe(screen);
  addEventListener('resize',place);

  return {
    el,
    get on(){return on;},
    setOn(v){on=!!v;el.classList.toggle('on',on);if(!on){ptr.clear();ebIds.clear();out.ebrake=false;eb&&eb.classList.remove('on');refresh();}place();},
    input(){return out;},
    // show or hide one system button (e.g. the gear buttons only with a manual gearbox)
    showShifter(v){if(shiftEl)shiftEl.hidden=!v;},
    showButton(id,v){const b=el.querySelector(`.pp-sys [data-b="${id}"]`);if(b)b.style.display=v?'':'none';},
    // the car's actual (smoothed) pedal levels, 0..1
    render(gas,brake){
      if(!on)return;
      F.gas.style.height=(gas*100).toFixed(1)+'%';F.brake.style.height=(brake*100).toFixed(1)+'%';
      R.gas.textContent=Math.round(gas*100);R.brake.textContent=Math.round(brake*100);
    }
  };
}
window.GPPocketDeck={mount};
})();
