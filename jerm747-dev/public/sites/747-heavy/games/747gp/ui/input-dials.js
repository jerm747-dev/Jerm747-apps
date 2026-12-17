/* 747 GP · input dials (GPInputDials)
   Three small ring gauges that show what your hands are doing: GAS, BRAKE and STEER.
   Gas and brake fill clockwise round a 270° ring with the percent in the middle.
   Steer grows from the top of its ring to the left or right, with a needle at the tip.
   Shared by race.html and proving-straight.html, so controller, touch and keyboard all read the same.
   Usage: const d=GPInputDials.mount(parentEl,{cls:'hp'}); every frame: d.update(gas0to1,brake0to1,steerMinus1to1). */
(function(){
  'use strict';
  const NS='http://www.w3.org/2000/svg',R=14,C=18,SWEEP=270;
  const pt=a=>{const r=(a-90)*Math.PI/180;return[(C+R*Math.cos(r)).toFixed(2),(C+R*Math.sin(r)).toFixed(2)];};
  // arc from angle a to b in degrees, 0 = 12 o'clock, clockwise
  const arc=(a,b)=>{const[x0,y0]=pt(a),[x1,y1]=pt(b);return`M${x0} ${y0}A${R} ${R} 0 ${b-a>180?1:0} 1 ${x1} ${y1}`;};
  const START=-SWEEP/2;   // -135° ... +135°, gap at the bottom
  const TRACK=arc(START,START+SWEEP);

  function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}

  function dial(kind,label){
    const wrap=document.createElement('div');wrap.className='gid gid-'+kind;
    const svg=el('svg',{viewBox:'0 0 36 36','aria-hidden':'true'},wrap);
    el('path',{d:TRACK,class:'gid-track'},svg);
    // notches at 25 / 50 / 75 % so feathering has something to aim at
    for(const f of[.25,.5,.75]){const a=START+SWEEP*f,r=(a-90)*Math.PI/180;
      el('line',{x1:(C+(R-3.2)*Math.cos(r)).toFixed(2),y1:(C+(R-3.2)*Math.sin(r)).toFixed(2),x2:(C+(R-1.6)*Math.cos(r)).toFixed(2),y2:(C+(R-1.6)*Math.sin(r)).toFixed(2),class:'gid-tick'},svg);}
    const fill=el('path',{d:'',class:'gid-fill'},svg);
    let needle=null;
    if(kind==='steer'){el('line',{x1:C,y1:C-R-2.5,x2:C,y2:C-R+2.5,class:'gid-zero'},svg);needle=el('circle',{r:2.4,cx:C,cy:C-R,class:'gid-tip'},svg);}
    const num=document.createElement('b');num.className='gid-n hn';num.textContent=kind==='steer'?'·':'0';
    const lab=document.createElement('span');lab.className='gid-l hl';lab.textContent=label;
    wrap.append(num,lab);
    return{wrap,fill,needle,num,last:null};
  }

  function mount(parent,opts){
    opts=opts||{};
    const box=document.createElement('div');box.className='gp-inputs'+(opts.cls?' '+opts.cls:'');box.setAttribute('aria-hidden','true');
    if(opts.id)box.id=opts.id;
    const d={gas:dial('gas','Gas'),brake:dial('brake','Brk'),steer:dial('steer','Steer')};
    box.append(d.brake.wrap,d.steer.wrap,d.gas.wrap);   // brake left, steer middle, gas right (like the pedals)
    if(opts.before)parent.insertBefore(box,opts.before);else parent.appendChild(box);
    function pedal(o,v){
      v=Math.max(0,Math.min(1,v||0));const q=Math.round(v*100);
      if(q===o.last)return;o.last=q;
      o.fill.setAttribute('d',q<1?'':arc(START,START+SWEEP*q/100));
      o.num.textContent=q;o.wrap.classList.toggle('on',q>0);o.wrap.classList.toggle('full',q>=98);
    }
    function steer(o,v){
      v=Math.max(-1,Math.min(1,v||0));const q=Math.round(v*100);
      if(q===o.last)return;o.last=q;
      const a=SWEEP/2*q/100;
      o.fill.setAttribute('d',Math.abs(q)<1?'':q>0?arc(0,a):arc(a,0));
      const[x,y]=pt(a);o.needle.setAttribute('cx',x);o.needle.setAttribute('cy',y);
      o.num.textContent=Math.abs(q)<1?'·':Math.abs(q);   // the arc already shows which way
      o.wrap.classList.toggle('on',Math.abs(q)>0);
    }
    return{el:box,update(g,b,s){pedal(d.gas,g);pedal(d.brake,b);steer(d.steer,s);}};
  }
  window.GPInputDials={mount};
})();
