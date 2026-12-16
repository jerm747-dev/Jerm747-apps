// Standalone studio ident. Cache the road and wheel so frame cost stays independent of spoke count.
window.playHeavyIdent = function (canvas, still) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = 1920;
  canvas.height = 1080;
  ctx.scale(1.5,1.5);
  const tau = 2*Math.PI;
  let seed = 747;
  const rand = () => (seed = seed*16807 % 2147483647)/2147483647;
  function layer(w,h,paint) {
    const el = document.createElement('canvas');
    el.width = 2*w; el.height = 2*h;
    const c = el.getContext('2d');
    c.scale(2,2);
    paint(c);
    return el;
  }
  function gradient(g,...colors) {
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  const road = layer(1280,230,c=>{
    c.fillStyle=gradient(c.createLinearGradient(0,0,0,170),'#000','#171b1e','#535960','#080909','#000');
    c.fillRect(0,0,1280,230);
    for(let i=0;i<3000;i++){
      const x=rand()*1280, h=rand()**3*(12+60*Math.abs(x-640)/640);
      c.fillStyle=rand()<.8?'#060708':'#1a1d1e';
      c.beginPath(); c.moveTo(x,113); c.lineTo(x+rand()*22-10,112-h); c.lineTo(x+3,113); c.fill();
    }
    c.fillStyle='#17191b'; c.fillRect(0,110,1280,4);
    c.fillStyle='#a3a29e'; c.fillRect(0,114,1280,1);
    for(let i=0;i<13500;i++){
      c.fillStyle=rand()<.5?'#0009':'#fff2';
      c.fillRect(rand()*1280,116+rand()*53,rand()*4,.65);
    }
    c.globalCompositeOperation='destination-in';
    c.fillStyle=gradient(c.createLinearGradient(0,0,1280,0),'transparent','black','black','black','transparent');
    c.fillRect(0,0,1280,230);
    c.fillStyle=gradient(c.createLinearGradient(0,120,0,172),'black','transparent');
    c.fillRect(0,0,1280,230);
  });
  const wheel = layer(320,320,c=>{
    c.translate(160,160);
    const metal=gradient(c.createLinearGradient(-80,-120,82,120),'#ecf2fa','#464849','#0f1011','#888d92','#292929','#ddd');
    const copper=gradient(c.createLinearGradient(-14,-32,20,32),'#623317','#ffb16b','#9c491f','#351609');
    function disk(r,fill,x=0,y=0){
      c.fillStyle=fill; c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
    }
    disk(155,metal);
    disk(153,gradient(c.createRadialGradient(0,0,116,0,0,154),'#08090a','#222325','#151618','#0b0c0d','#2b2c2c'));
    for(let i=0;i<116;i++){
      c.rotate(tau/116); c.fillStyle='#08090a'; c.fillRect(-2,149,4,6);
      c.fillStyle='#3a3a39'; c.fillRect(-2,125,1,5);
    }
    disk(119,metal); disk(115,'#080809'); disk(101,'#36373a'); disk(98,'#1f2021');
    for(let i=0;i<48;i++){
      c.rotate(tau/48); disk(2,'#090909',0,88); disk(2,'#090909',4,79);
    }
    disk(65,'#090a0b');
    for(let i=0;i<10;i++){
      c.rotate(tau/10);
      for(const sign of [-1,1]){
        c.save(); c.scale(sign,1);
        c.beginPath(); c.moveTo(0,20); c.lineTo(11,22); c.lineTo(25,114);
        c.lineTo(17,114); c.lineTo(0,53); c.closePath();
        c.fillStyle=metal; c.fill(); c.strokeStyle='#aaa'; c.lineWidth=.6; c.stroke(); c.restore();
      }
    }
    disk(35,'#111'); disk(32,copper); disk(19,'#1a1511'); disk(15,copper); disk(11,'#100e0d');
    for(let i=0;i<5;i++){c.rotate(tau/5);disk(5,'#21140e',0,25);disk(3,metal,0,25)}
  });
  // Cache the light falloff. Only the reflection moves across the spinning rim.
  const strip=layer(116,244,c=>{
    c.fillStyle=gradient(c.createLinearGradient(0,0,116,0),'#81baff00','#96caff22','#e1f6ff91','#96caff22','#81baff00');
    c.fillRect(0,0,116,244);
  });
  const pool=layer(320,80,c=>{
    c.scale(4,1);
    c.fillStyle=gradient(c.createRadialGradient(40,40,0,40,40,40),'#ffb062b0','#ee671e42','#c24d0000');
    c.fillRect(0,0,80,80);
  });
  const smoke=layer(128,128,c=>{
    c.fillStyle=gradient(c.createRadialGradient(64,64,0,64,64,64),'#e6ebf4','#bcc2cc66','#aab1bf00');
    c.fillRect(0,0,128,128);
  });
  const puffs=Array.from({length:135},()=>[rand()*.68+.12,rand(),rand(),rand()]);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const travel=t=>1010*clamp((t-.55)/.59)**2;
  function frame(t){
    const ramp=(a,b)=>clamp((t-a)/(b-a));
    const ease=(a,b)=>1-(1-ramp(a,b))**3;
    ctx.globalAlpha=1; ctx.fillStyle='#000'; ctx.fillRect(0,0,1280,720);
    ctx.globalAlpha=ramp(0,.16)*(1-ramp(2.56,2.91));
    ctx.drawImage(road,0,365,1280,230);
    if(t<1.13){
      const d=travel(t);
      ctx.save(); ctx.translate(640+d,338);
      const light=ramp(.04,.87);
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha*=Math.sin(Math.PI*light)*.85;
      ctx.drawImage(pool,-225,133,410,48);
      ctx.restore();
      ctx.save();
      ctx.rotate(16*Math.min(t,.55)**2+17.6*Math.max(0,t-.55)+d/155);
      ctx.drawImage(wheel,-160,-160,320,320);
      ctx.restore();
      ctx.beginPath();ctx.arc(0,0,119,0,tau);ctx.clip();
      ctx.rotate(.42);
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha*=.68;
      ctx.drawImage(strip,-236+356*light,-122,116,244);
      ctx.restore();
    }
    for(const [born,u,v,w] of puffs){
      const a=t-born;
      if(a<0||a>1) continue;
      const r=12+a*(46+74*w);
      ctx.globalAlpha=.32*(1-a)**2;
      ctx.drawImage(smoke,640+travel(born)-a*(150+u*450)-r,487-a*(20+v*140)-r,r*2,r*1.45);
    }
    const morph=ease(1.52,1.94), exit=ramp(2.57,2.93)**2;
    function word(s,x,y,size,font,alpha,spacing=0){
      ctx.globalAlpha=clamp(alpha)*(1-exit);
      if(!ctx.globalAlpha) return;
      ctx.font=size+'px '+font;
      ctx.letterSpacing=spacing+'px';
      const x0=x+exit*790;
      const sheen=ctx.createLinearGradient(0,y-size*.8,0,y+size*.05);
      sheen.addColorStop(0,'#fff');
      sheen.addColorStop(.48,'#e2edf7');
      sheen.addColorStop(.54,'#a1b0bd');
      sheen.addColorStop(1,'#fcf8f1');
      ctx.fillStyle=sheen; ctx.textAlign='center';
      ctx.fillText(s,x0,y);
    }
    const heavy='Heavy, "Arial Black", sans-serif';
    word('Jerm',365-165*(1-ease(.67,1.08))-120*morph,363,76,heavy,ramp(.68,.97)*(1-morph),3);
    word('747',644-239*morph-100*(1-ease(.86,1.18)),372,106,heavy,ramp(.86,1.06));
    word('GAMES'.slice(0,Math.floor(5*ramp(1.03,1.31))),914-274*morph,359+75*morph,30,heavy,1-ramp(2.04,2.29),7);
    word('HEAVY',778+160*(1-morph),372,106,heavy,ramp(1.72,1.94));
  }
  const loaded=document.fonts.load('106px Heavy').catch(()=>{});
  if(still){frame(2.4); loaded.then(()=>frame(2.4)); return}
  const start=performance.now();
  let frameId;
  function play(now){
    if(canvas.parentElement.hidden) return;
    const t=Math.max(0,(now-start)/1000);
    frame(Math.min(2.93,t));
    if(t<2.93) frameId = requestAnimationFrame(play);
  }
  play(start);
  return () => cancelAnimationFrame(frameId);
};
