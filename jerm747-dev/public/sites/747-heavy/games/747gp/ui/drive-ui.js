/* Shared presentation preferences from Proving Straight. No race tuning or save data. */
window.GPDriveUI=(()=>{
  const key='heavy-gp747proving', controls='heavy-gp747.controls.v1';
  const readKey=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(_){return {};}};
  let settings=readKey(key);
  addEventListener('storage',e=>{if(e.key===key)settings=readKey(key);});
  const read=()=>settings;
  const reach=v=>({short:.32,mid:.40,long:.46}[v]||.40);
  const cap=n=>Math.max(0,Math.min(1,n));
  function steer(raw){const x=cap(Math.abs(raw));if(x<.03)return 0;
    const y=cap((x-.10)/.28),w=y*y*(3-2*y);
    const v=(x**1.25)*(1-w)+(x+.22*x*(1-x))*w;
    return Math.max(-1,Math.min(1,Math.sign(raw)*v*({soft:.8,normal:1,sharp:1.22}[settings.steer]||1)));}
  const pedal=(k,t)=>k==='gas'&&settings.pedal==='tap'?1:.15+.85*cap(t);
  const scheme=()=>readKey(controls).scheme||({pocket:'pocket',external:'controller'}[settings.ctl]||'touch');
  function setScheme(v){const c=readKey(controls);c.scheme=v;settings.ctl=v;
    try{localStorage.setItem(controls,JSON.stringify(c));localStorage.setItem(key,JSON.stringify(settings));}catch(_){}}
  function basicGraphics(){const g=new URLSearchParams(location.search).get('graphics');
    if(g==='basic'||g==='auto')return g==='basic';
    let saved;try{saved=localStorage.getItem('heavy-gp747renderer');}catch(_){}
    return saved==='webgl'||(saved!=='auto'&&matchMedia('(pointer:coarse)').matches);
  }
  return {key,read,reach,steer,pedal,scheme,setScheme,basicGraphics};
})();
