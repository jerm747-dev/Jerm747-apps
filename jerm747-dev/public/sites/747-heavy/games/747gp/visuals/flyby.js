// 747 Heavy • Proving Straight. Local +Z is the nose, +X is driver's left.
window.GPFlyby = (() => {
  function airframe(T) {
    const positions=[], colors=[], normals=[];
    const pearl=0xf2f5f7, ink=0x101d34, gold=0xe89e43, alloy=0xadbaca, glass=0x203750;
    const paint=new T.Color();
    function add(geo,color) {
      const g=geo.index?geo.toNonIndexed():geo;
      if(!g.attributes.normal)g.computeVertexNormals();
      const a=g.attributes;
      positions.push(...a.position.array);
      normals.push(...a.normal.array);
      paint.setHex(color).convertSRGBToLinear();
      for(let i=0;i<a.position.count;i++)colors.push(paint.r,paint.g,paint.b);
    }
    function box(x,y,z,w,h,d,color) {
      add(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
    }
    // Cross-sections from tail cone to radome. Upper deck tapers into the spine.
    const body=[[-35,.05,1.6,1.7],[-32,.91,.4,2.25],[-27,2,-1.4,2.86],
      [-20,3,-2.85,3.15],[-15,3.23,-3.2,3.23],[7,3.23,-3.2,3.23],
      [10,3.23,-3.2,3.55],[14,3.23,-3.2,4.79],[17,3.23,-3.2,5.06],
      [25,3.23,-3.2,5.06],[28,3.16,-3.13,4.82],[30,3,-3,4.05],
      [32,2.58,-2.64,2.18],[34,1.63,-1.94,1.03],[35,.1,-.58,-.42]];
    const rings=body.map(([z,r,b,t])=>Array.from({length:41},(_,i)=>{
      const a=i*Math.PI/20;
      return [r*Math.cos(a),Math.sin(a)*(i<20?t:-b),z];
    }));
    const shell=new T.BufferGeometry(), points=[], indices=[];
    for(const ring of rings)points.push(...ring.flat());
    for(let j=1;j<rings.length;j++)for(let i=0;i<40;i++){
      const k=(j-1)*41+i;
      indices.push(k,k+1,k+41,k+1,k+42,k+41);
    }
    shell.setAttribute('position',new T.Float32BufferAttribute(points,3));
    shell.setIndex(indices);
    shell.computeVertexNormals();
    const hull=shell.toNonIndexed();
    for(let i=0;i<hull.attributes.position.count;i++){
      const band=Math.floor(i/6)%40;
      paint.setHex(band>=23&&band<37?ink:band===22||band===37?gold:pearl).convertSRGBToLinear();
      colors.push(paint.r,paint.g,paint.b);
    }
    positions.push(...hull.attributes.position.array);
    normals.push(...hull.attributes.normal.array);

    // Loft solid swept surfaces between stations (span, height, nose, trailing edge, thickness).
    function foil(side,rows,vertical=false) {
      const vertices=[];
      let prev;
      for(const [span,y,front,back,r] of rows){
        const ring=[[0,front],[r,front-(front-back)*.28],[0,back],[-r*.65,front-(front-back)*.28]]
          .map(([h,z])=>vertical?[h,span,z]:[side*span,y+h,z]);
        if(prev)for(let i=0;i<4;i++){
          const j=(i+1)%4;
          vertices.push(...prev[i],...prev[j],...ring[i],...ring[i],...prev[j],...ring[j]);
        }
        prev=ring;
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      add(g,vertical?ink:alloy);
    }
    foil(1,[[1,0,-20,-34,.72],[12,0,-29,-34,.23],[13.2,0,-31,-34,.06]],true);
    for(const s of [-1,1]){
      foil(s,[[1,-1,10,-7,1],[12,-.4,2,-9,.6],[30,2,-12,-15,.18],[32,2.5,-14,-15.6,.09],[32.8,4.6,-15.5,-16,.03]]);
      foil(s,[[1,1,-24,-33,.48],[10.8,2.6,-31.3,-34,.06]]);
      for(let i=0;i<43;i++)box(s*3.22,.32,-16+i*.98,.08,.36,.34,glass);
      for(let i=0;i<14;i++)box(s*2.75,2.7,13+i*.96,.14,.37,.4,glass);
      box(s*2.62,2.32,30.1,.44,.74,1.76,glass);
      for(let i=0;i<3;i++)add(new T.BoxGeometry(.12,.52,3.7)
        .rotateX(.49).translate(s*(.45-i*.07),7+i*1.3,-29.8-i*.63),gold);
      for(const [x,y,z] of [[10,-3.35,4.6],[20,-2,-3]]){
        box(s*x,y+1.65,z-1,.5,2.8,3.5,alloy);
        function pod(r1,r2,d,offset,color){
          add(new T.CylinderGeometry(r1,r2,d,24).rotateX(Math.PI/2).translate(s*x,y,z+offset),color);
        }
        pod(1.54,1.35,3.8,0,ink);
        pod(1.59,1.54,.36,1.97,pearl);
        pod(1.36,1.36,.1,2.15,0x070e18);
        pod(1.31,.94,1.3,-2.54,alloy);
        pod(.85,.85,.12,-3.2,0x090f18);
        pod(.48,.19,.57,-3.49,alloy);
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,data] of Object.entries({position:positions,color:colors,normal:normals}))
      g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
      metalness:.25,roughness:.36,transparent:true}));
  }

  // Bake the actual silhouette once. The moving decal needs no extra shadow camera.
  function footprint(T,jet){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const ctx=canvas.getContext('2d'), p=jet.geometry.attributes.position;
    ctx.translate(256,256);
    ctx.scale(6,6);
    for(let i=0;i<p.count;i+=3){
      ctx.beginPath();
      for(let j=i;j<i+3;j++)ctx.lineTo(p.getX(j),p.getZ(j));
      ctx.fill();
    }
    const soft=canvas.cloneNode();
    const blur=soft.getContext('2d');
    blur.filter='blur(6px)';
    blur.drawImage(canvas,0,0);
    const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),transparent:true,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
    return new T.Mesh(new T.PlaneGeometry(512/6,512/6).rotateX(-Math.PI/2),mat);
  }

  function create(T,scene,length){
    const jet=airframe(T), shade=footprint(T,jet);
    scene.add(jet,shade);
    const ramp=x=>Math.max(0,Math.min(1,x));
    let start, origin, distant, nextDistant=false, armed, counted;
    function reset(run){
      start=null;
      distant=nextDistant;
      counted=false;
      armed=run.mode==='full' && run.startS<length*.5;
      jet.visible=shade.visible=false;
    }
    function update(run,car,sun,shadows){
      if(start===null){
        if(!armed || !run.started || car.s<length*(distant ? .56 : .465))return;
        start=run.t;
        origin=car.s+car.v*2;
        armed=false;
      }
      const age=run.t-start;
      if(age>22){
        jet.visible=shade.visible=false;
        start=null;
        return;
      }
      if(!counted && age>=(distant?9:3)){
        nextDistant=!distant;
        counted=true;
      }
      jet.visible=true;
      if(distant){
        // Keep the crossing in the same compressed depth layer as Uptown.
        jet.position.set(1260-age*126,265+age*2,car.s+1470-480*car.s/length);
        jet.rotation.set(-.016,-Math.PI/2,.04,'YXZ');
        jet.material.opacity=ramp(age/3)*ramp((22-age)/4);
        return;
      }
      const t=age-2, height=46+5*t;
      // Bound low-sun displacement to preserve shadow-before-reveal at golden hour.
      const scale=1/Math.max(.95,sun.y);
      const dx=sun.x*scale, dz=sun.z*scale;
      const speed=143, heading=.092, rate=.034;
      const turn=Math.max(0,t-2.5), yaw=heading+rate*turn;
      const forward=speed*(t-turn), radius=speed/rate;
      const x=46*dx+forward*Math.sin(heading)+radius*(Math.cos(heading)-Math.cos(yaw));
      const z=origin+46*dz+forward*Math.cos(heading)+radius*(Math.sin(yaw)-Math.sin(heading));
      jet.position.set(x,height,z);
      jet.rotation.set(-.045,yaw,-.46*ramp((t-1.1)/2.8),'YXZ');
      jet.material.opacity=ramp(age/.8)*ramp((22-age)/6);
      shade.visible=shadows && t<2.4;
      if(shade.visible){
        shade.position.set(x-height*dx,.043,z-height*dz);
        shade.rotation.y=yaw;
        shade.material.opacity=.39*ramp(age/.65)*ramp((2.4-t)/1.25);
      }
    }
    return {reset,update};
  }
  return {create};
})();
