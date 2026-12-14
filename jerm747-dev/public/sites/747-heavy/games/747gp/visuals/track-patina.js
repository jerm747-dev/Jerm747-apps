// 747 GP race only. Additional asphalt history, drawn in three ordered passes
// within one indexed mesh. Atlas gutters keep the mip levels from bleeding.
(() => {
  'use strict';
  let shared;
  function sheet(T,seeded){
    if(shared)return shared;
    const image=document.createElement('canvas'); image.width=image.height=1024;
    const c=image.getContext('2d');
    for(let tile=0;tile<16;tile++){
      const r=seeded('747/surface/'+tile);
      c.save();c.translate(tile%4*256,Math.floor(tile/4)*256);
      c.beginPath();c.rect(6,6,244,244);c.clip();
      const stroke=(pts,ink,width)=>{
        c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);
        c.lineJoin='round';c.lineWidth=width;c.strokeStyle=ink;c.stroke();
      };
      if(tile<4){
        // Cold joints, different ages of resurfacing, chipped milled edges.
        const left=[],right=[];
        for(let y=16;y<=240;y+=7){
          left.push([20+r()*7+Math.sin(y*.07)*3,y+r()*4]);
          right.push([230+r()*6,y+r()*5]);
        }
        const outline=left.concat(right.reverse(),[left[0]]);
        stroke(outline,'rgba(16,15,16,.38)',3);
        c.fillStyle=['#23242947','#a49c8e2b','#1d1d1c32','#735f4726'][tile];c.fill();
        c.save();c.clip();
        for(let i=0;i<160;i++){
          const x=15+r()*220;
          c.fillStyle=r()<.5?'#100f1110':'#eadcca0b';
          c.fillRect(x,r()*242,1+r()*2,8+r()*100);
        }
        for(let j=0;j<3;j++){
          const path=[];let x=30+r()*190;
          for(let y=0;y<260;y+=5){x+=r()*9-4.5;path.push([x,y]);}
          stroke(path,'#17161ab0',1+r()*1.8);
          if(j===0)stroke(path,'#201f2240',6);
        }
        c.restore();
      }else if(tile<10){
        // Old survey dashes, partially removed grid boxes, service stencils.
        const ivory='#e3dfc49c',amber='#efba538a';
        if(tile===4||tile===5){
          stroke([[21,218],[21,32],[235,32],[235,218]],tile===4?ivory:amber,8);
          stroke([[110,208],[146,208]],ivory,6);
          if(tile===4)stroke([[128,178],[128,236]],ivory,5);
        }else if(tile===6){
          for(let y=18;y<235;y+=40)stroke([[37,y+18],[215,y]],amber,11);
        }else if(tile===7){
          stroke([[32,16],[32,239]],ivory,11);
          for(let y=24;y<235;y+=66)stroke([[75,y],[75,y+32]],amber,10);
        }else{
          c.fillStyle=tile===8?ivory:amber;c.textAlign='center';
          c.font='900 104px sans-serif';c.fillText(tile===8?'747':'QC',128,163,192);
          for(const x of [84,128,171])c.clearRect(x,51,4,115);
          stroke([[29,187],[226,187]],ivory,5);
        }
      }else{
        // Tire carcass striations with independent pressure, feather and tread voids.
        const grad=c.createLinearGradient(0,7,0,249);
        grad.addColorStop(0,'#08090a00');grad.addColorStop(.16,'#08090a9a');
        grad.addColorStop(.66,'#08090ad4');grad.addColorStop(1,'#08090a00');
        const bend=(tile%3-1)*28;
        for(let j=0;j<108;j++){
          const x=54+r()*144;
          if(Math.abs(x-93)<5||Math.abs(x-152)<4)continue;
          c.globalAlpha=(.06+r()*.32)*(tile>=14?.44:1);
          const y0=r()*42,y1=250-r()*55;
          c.beginPath();c.moveTo(x,y0);c.bezierCurveTo(x+bend,65,x-bend,170,x+r()*6,y1);
          c.strokeStyle=grad;c.lineWidth=1+r()*4;c.stroke();
        }
        c.globalAlpha=1;
        for(let j=0;j<250;j++){
          c.fillStyle='#100f1060';c.fillRect(16+r()*220,19+r()*215,r()*3,1+r()*2);
        }
      }
      c.globalCompositeOperation='destination-out';
      const worn=tile>=4&&tile<10;
      for(let j=0;j<(worn?2600:950);j++){
        c.fillStyle='rgba(0,0,0,'+(.18+r()*.76)+')';
        c.fillRect(r()*256,r()*256,1+r()*3,1+r()*(worn?9:4));
      }
      if(worn)for(let j=0;j<18;j++)c.fillRect(15+r()*215,8+r()*180,2+r()*6,18+r()*83);
      c.restore();
    }
    const tex=new T.CanvasTexture(image);tex.anisotropy=4;
    if('colorSpace' in tex)tex.colorSpace=T.SRGBColorSpace;else tex.encoding=T.sRGBEncoding;
    return shared=tex;
  }
  function build({T,S,DS,RW,hOff,RL,seed,seeded}){
    const G=window.THREE,L=S*DS,half=RW*.5,oval=seed==='charlotte';
    const spacing=Math.max(1,L/6400);
    const coords=[],uv=[],indices=[],ends=[0],joints=[],counts=[];
    const wrap=i=>((i%S)+S)%S;
    const line=s=>RL?.off?.[wrap(Math.round(s/DS))]||0;
    const clamp=(x,m)=>Math.max(-m,Math.min(m,x));
    let num=0;
    function place(tile,s,len,width,offset){
      const start=coords.length/3,n=Math.max(1,Math.ceil(len/1.35));
      for(let j=0;j<=n;j++){
        const t=j/n,m=s+t*len,i=Math.floor(m/DS),f=m/DS-i,a=T[wrap(i)],b=T[wrap(i+1)];
        const mid=clamp(offset(m,t),half-width/2-.13);
        for(const side of [-1,1]){
          const d=mid+side*width/2;
          coords.push((a.x+d*a.nx)*(1-f)+(b.x+d*b.nx)*f,
            hOff(a,d)*(1-f)+hOff(b,d)*f+.032,
            (a.z+d*a.nz)*(1-f)+(b.z+d*b.nz)*f);
          uv.push((tile%4+(side<0?.02:.98))/4,1-(Math.floor(tile/4)+.98-.96*t)/4);
        }
        if(j<n){const k=start+j*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}
      }
      num++;
    }
    const end=()=>{ends.push(indices.length);counts.push(num);num=0;};
    // Repairs extend under paint and rubber. Only the transverse lips give tactile cues.
    let r=seeded('repairs/'+seed);
    for(let m=9+r()*30;m<L-35;m+=(31+r()*54)*spacing){
      const offset=r()<.58?line(m)+(r()-.5)*3:(r()-.5)*RW*.8;
      const w=1.5+r()*Math.min(3.5,half-.4),len=3+r()*15,drift=(r()-.5)*.65;
      place(Math.floor(r()*4),m,len,w,(_,t)=>offset+drift*t);
      const lat=clamp(offset+drift*.05,half-w/2-.13);
      joints.push({m:m+len*.05,lat,w:w*.82});
    }
    end();
    r=seeded('survey/'+seed);
    for(let k=0;k<12;k++){
      const x=(k%2?1:-1)*Math.min(2.35,RW*.22);
      place(k%4===1?5:4,L-8-k*5.7,3.8,2.55,()=>x);
    }
    for(let m=32;m<L-92;m+=(57+r()*88)*spacing){
      const side=r()<.5?-1:1,lat=side*(half-1.15),tile=r()<.55?7:6;
      place(tile,m,3+r()*6,tile===7?.82:1.65,()=>lat);
      if(r()<.23)place(oval&&r()<.7?9:8,m+10,2.45,2.1,()=>side*(half-1.55));
    }
    end();
    r=seeded('traffic/'+seed);
    // Twin trails bend through the actual racing line. The occasional slide sweeps across it.
    for(let m=0;m<L;m+=(13+r()*18)*spacing){
      const i=wrap(Math.round(m/DS)),hot=!!RL?.brk?.[i]||T[i].curv>1/245;
      const len=14+r()*22,drift=(r()-.5)*(hot?2.1:1.1),lane=(r()-.5)*1.8;
      const slide=r()<(hot?.21:.055),swing=slide?(r()<.5?-1:1)*(1.2+r()*2.6):0;
      for(const side of [-1,1]){
        const w=slide?.43+r()*.16:hot?.74:1.18;
        place((slide?10:hot?12:14)+Math.floor(r()*2),m+r()*.5,len,w,
          (s,t)=>line(s)+lane+side*.81+drift*(t-.5)+swing*Math.sin(t*Math.PI*.84));
      }
    }
    end();
    const geo=new G.BufferGeometry();
    geo.setAttribute('position',new G.Float32BufferAttribute(coords,3));geo.setAttribute('uv',new G.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new G.MeshLambertMaterial({map:sheet(G,seeded),transparent:true,depthWrite:false,side:G.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
    mat.forceSinglePass=true;
    const mesh=new G.Mesh(geo,mat);mesh.renderOrder=1.5;mesh.name='surface-history';
    mesh.userData={ends,counts,joints};
    return mesh;
  }
  window.GPPatina={build};
})();
