// Queen City sightlines. Local +Z faces Uptown, local +X is driver's left.
// Distances are composed for the game, not a survey of the city street grid.
window.GPOverlook = (() => {
  'use strict';
  const TAU = 2*Math.PI;
  function random(seed) {
    return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
  }

  // Reuse the existing cutouts, with crossed profiles and an upward-facing
  // crown. Give each face its own normals so backlit trees keep some sky fill.
  function foliage(T, aspect, planes=2) {
    const xyz=[], normals=[], uv=[], colors=[], indices=[];
    for(let j=0;j<planes;j++){
      const a=j*Math.PI/planes, c=Math.cos(a), s=Math.sin(a);
      for(const sign of [1,-1]){
        const base=xyz.length/3;
        for(const v of [0,1])for(const u of [0,1]){
          const across=(u-.5)*sign;
          xyz.push(across*aspect*c,v,across*aspect*s);
          const n=new T.Vector3(-s*sign+across*c,.26+v*1.45,c*sign+across*s).normalize();
          normals.push(n.x,n.y,n.z);
          uv.push(sign===1?u:1-u,v);
          const shade=v?1.18:.49;
          colors.push(shade,shade,shade);
        }
        indices.push(base,base+1,base+2,base+2,base+1,base+3);
      }
    }
    const geo=new T.BufferGeometry();
    for(const [name,array,size] of [['position',xyz,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
      geo.setAttribute(name,new T.Float32BufferAttribute(array,size));
    geo.setIndex(indices);
    return geo;
  }

  // A small linear RGB tile for the glass, mullions and scattered lit offices.
  function windows(T,rng) {
    const size=256, glass=new Uint8Array(size*size*4), lights=new Uint8Array(glass.length);
    for(let row=0;row<32;row++)for(let col=0;col<32;col++){
      const value=.65+rng()*.35, lit=rng()<.137;
      for(let y=0;y<8;y++)for(let x=0;x<8;x++){
        const i=((row*8+y)*size+col*8+x)*4, pane=x>0&&y>1;
        const l=pane?value*(.9+y*.014):y===0?1:.38;
        glass[i]=l*226; glass[i+1]=l*243; glass[i+2]=l*255;
        if(lit&&pane){ lights[i]=255; lights[i+1]=179; lights[i+2]=86; }
        glass[i+3]=lights[i+3]=255;
      }
    }
    return [glass,lights].map(data=>{
      const tex=new T.DataTexture(data,size,size,T.RGBAFormat);
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
      tex.generateMipmaps=true;tex.needsUpdate=true;
      return tex;
    });
  }

  function batch(T,parent,name,mat) {
    const positions=[],colors=[],uv=[],index=[];
    function face(a,b,c,d,color,w=1,h=1){
      const k=positions.length/3;
      positions.push(...a,...b,...c,...d);
      for(let i=0;i<4;i++)colors.push(...color);
      uv.push(0,0,w,0,w,h,0,h);
      index.push(k,k+1,k+2);
      if(c!==d)index.push(k,k+2,k+3);
    }
    function finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(index); geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,mat);mesh.name=name;parent.add(mesh);
    }
    return {face,finish};
  }

  function uptown(T,root) {
    const rng=random(704), [map,emissiveMap]=windows(T,rng);
    const glazing=new T.MeshStandardMaterial({map,emissiveMap,emissive:0xffffff,
      emissiveIntensity:0,vertexColors:true,metalness:.38,roughness:.28,envMapIntensity:.63});
    const glass=batch(T,root,'Uptown glass',glazing);
    const trim=batch(T,root,'Limestone and steel',new T.MeshLambertMaterial({vertexColors:true}));
    const silver=[.58,.63,.67], stone=[.55,.48,.42], blue=[.16,.33,.44], ink=[.095,.18,.25];
    // Stacked quadrilateral frusta. Optional chamfered corners and taper.
    function block(dst,x,z,y,w,d,h,color,top=1,cut=.04,angle=0) {
      const c=Math.cos(angle),s=Math.sin(angle),r=.5-cut;
      const corners=[[-r,-.5],[r,-.5],[.5,-r],[.5,r],[r,.5],[-r,.5],[-.5,r],[-.5,-r]];
      const ring=(scale,height)=>corners.map(([u,v])=>
        [x+(u*w*c-v*d*s)*scale,height,z+(u*w*s+v*d*c)*scale]);
      const low=ring(1,y),high=ring(top,y+h),center=[x,y+h,z];
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        const width=Math.hypot(low[i][0]-low[j][0],low[i][2]-low[j][2]);
        dst.face(low[j],low[i],high[i],high[j],color,width/78,h/119);
        trim.face(high[j],high[i],center,center,color);
      }
    }
    // Low foreground offices, middle blocks, then a cooler distant layer.
    for(let row=0;row<3;row++){
      for(let x=-865;x<865;x+=48+rng()*45){
        const z=(row-1)*161+rng()*74, falloff=Math.max(.14,1-Math.abs(x)/850);
        const height=38+falloff*(22+rng()*[56,109,127][row]);
        const w=29+rng()*38,d=33+rng()*32, angle=(rng()-.5)*.76;
        const color=[blue,stone,ink,silver,[.34,.43,.48]][Math.floor(rng()*5)];
        if(row===1&&Math.abs(x)<330)continue;
        block(glass,x,z,0,w,d,height,color,1,.045,angle);
        block(trim,x,z,height,w*.72,d*.72,3+rng()*7,color,.95,.05,angle);
      }
    }
    // Corporate Center: stepped shoulders, setbacks, open ring of crown fins.
    const X=24,Z=12;
    for(const [y,w,h] of [[0,70,151],[151,62,47],[198,54,34],[232,45,14]]){
      block(glass,X,Z,y,w,w,h,[.43,.42,.41],1,.21);
      block(trim,X,Z,y+h-2,w+1,w+1,2,stone,1,.21);
      for(const side of [-1,1])for(const u of [-.26,0,.26])
        block(trim,X+w*u,Z+side*w*.5,y,2.2,2,h,stone);
    }
    block(trim,X,Z,246,39,39,7,silver,.9,.24);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      block(trim,X+17*Math.sin(a),Z+17*Math.cos(a),252,1.45,1.45,13+2*Math.cos(a*4),silver,.6);
    }
    block(trim,X,Z,259,34,34,1.6,silver,1,.26);
    // South Tryon tower with a glazed bridge and sky visible through the handle.
    block(glass,244,-8,0,72,50,214,blue,1,.09);
    for(const side of [-1,1])block(trim,244+side*30,-8,210,12,50,24,silver);
    block(trim,244,-8,232,72,50,7,silver);
    block(glass,219,-33,0,16,14,218,ink);
    // Flared shoulders, barrel roof and pyramid provide distinct rooflines.
    block(glass,-102,36,0,55,53,160,ink,1,.12);
    block(glass,-102,36,160,56,54,39,blue,1.32,.12);
    block(trim,-102,36,199,75,72,4,silver,1,.12);
    block(glass,125,68,0,64,53,157,[.34,.39,.44]);
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/24, next=(i+1)*Math.PI/24;
      const y=157+30*Math.sin(angle), w=64*Math.cos(angle);
      block(trim,125,68,y,w,53,30*(Math.sin(next)-Math.sin(angle)),silver,
        Math.max(.02,Math.cos(next)/Math.cos(angle)),.015);
    }
    block(glass,365,44,0,60,60,153,blue);
    block(trim,365,44,153,62,62,41,silver,.04);
    block(glass,-237,3,0,57,55,149,[.22,.36,.43],1,.13,.36);
    block(trim,-237,3,149,51,49,13,ink,1,.14,.36);
    // Secondary clusters overlap the bases and break up long gaps.
    for(const [x,z,w,h] of [[-447,55,45,116],[-389,33,37,94],[-320,85,55,127],
      [-176,-75,39,119],[-57,122,36,152],[73,-79,40,127],[188,55,31,148],
      [302,145,47,136],[457,67,55,121],[518,38,38,97]]){
      const yaw=rng()*.64-.32;
      block(glass,x,z,0,w,43,h,rng()<.5?blue:stone,1,.055,yaw);
      block(trim,x,z,h,w+1,44,2.4,silver,1,.055,yaw);
      block(trim,x,z,h+2,w*.55,22,5+rng()*9,ink,1,.07,yaw);
      for(let y=62;y<h-10;y+=26)block(trim,x,z,y,w+.6,43.6,1.3,stone,1,.055,yaw);
    }
    glass.finish();trim.finish();
    return {glazing,map,emissiveMap};
  }

  // Two uneven wooded ridges with separate silhouettes and atmospheric depth.
  function ridges(T,root,straight) {
    const rng=random(980);
    const hill=batch(T,root,'Piedmont canopy',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    for(const layer of [0,1]){
      const radius=(straight?685:1060)+layer*315, count=2048;
      const tone=layer?[.095,.19,.19]:[.049,.135,.081];
      let prev,first;
      for(let i=0;i<=count;i++){
        const a=i*TAU/count, t=a+layer*2.37;
        const valley=Math.max(0,Math.cos(a))**12;
        const top=13+layer*12+(1-valley)*(31+17*Math.sin(5*t)+11*Math.sin(13*t)+5*Math.sin(33*t))
            +2.5*Math.sin(79*t)+rng()*4;
        const x=radius*Math.sin(a),z=radius*Math.cos(a);
        // Drop the belt below both road sightlines on the long point-to-point.
        const crest=straight ? top-42*Math.pow(Math.abs(Math.cos(a)),95) : top;
        const point=i===count?first:[[x,-95,z],[x,crest-9,z],[x,crest,z]];
        if(!i)first=point;
        if(prev){
          const light=.88+.2*rng()+.08*Math.sin(t*23);
          hill.face(prev[0],point[0],point[1],prev[1],tone);
          hill.face(prev[1],point[1],point[2],prev[2],tone.map(v=>v*light*1.25));
        }
        prev=point;
      }
    }
    hill.finish();
  }

  function create(T,parent,{straight=false,start,length,sky}) {
    const root=new T.Group(),city=new T.Group(),hills=new T.Group();
    root.name='Queen City overlook';root.add(city,hills);parent.add(root);
    ridges(T,hills,straight);
    const {glazing,map,emissiveMap}=uptown(T,city);
    if(!straight){
      root.rotation.y=Math.atan2(start.tx,start.tz);
      root.position.set(start.x,start.y,start.z);
      city.position.set(48,-42,1630);
      hills.position.set(0,-8,0);
    }
    function update(camera){
      if(straight){
        // Compress distant parallax along the seven-mile run. The city grows
        // gradually, stays beyond the bends and never crosses the finish line.
        const z=camera.position.z, progress=Math.min(1,Math.max(0,z/length));
        city.position.set(12,-42,z+1600-progress*480);
        hills.position.set(0,-8,z);
      }
      const low=sky?.state?.low || 0;
      glazing.emissiveIntensity=.012+.48*low*low;
    }
    function dispose(){
      parent.remove(root);
      root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      map.dispose();emissiveMap.dispose();
    }
    return {update,dispose};
  }
  // Shear only the vertical axis. Ground-level vertices stay fixed. The broad
  // gust and the faster ripple share their direction and timing with turf.js.
  function woodland(T,parent,straight=false) {
    const groups=[];
    const rng=random(747);
    let clock=0, last=-1;
    const forward=new T.Vector3();
    function add(tex,plants,tree=true) {
      if(!tex||!plants.length)return;
      const material=new T.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.39});
      const geo=foliage(T,tex.image.width/tex.image.height,tree?2:1);
      const matrix=new T.Matrix4(), tint=new T.Color();
      // Small spatial batches on the long straight. Avoid submitting the
      // entire course of trees even on r128 without instance frustum culling.
      const cells=new Map();
      for(const p of plants){
        const key=straight?Math.floor(p[2]/1000):0;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(p);
      }
      for(const cell of cells.values()){
        const mesh=new T.InstancedMesh(geo,material,cell.length);
        mesh.name=tree?'Grove':'Understory';
        const wind=new Float32Array(cell.length*2);
        let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
        cell.forEach(([x,y,z,h],i)=>{
          const wide=h*(.84+rng()*.33);
          matrix.makeRotationY(rng()*Math.PI);
          matrix.scale(new T.Vector3(wide,h,wide));
          matrix.setPosition(x,y,z); mesh.setMatrixAt(i,matrix);
          const v=.7+.33*rng()+.07*Math.sin(.063*x+.038*z);
          mesh.setColorAt(i,tint.setRGB(v*(.85+.22*rng()),v,v*(.87+.21*rng())));
          wind[2*i]=x*.68+z*.43+.48*Math.sin(z*1.35);
          wind[2*i+1]=h*(tree ? .012 : .029)*(.65+.55*rng());
          x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
        });
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.receiveShadow=true;
        groups.push({mesh,wind,x0,x1,z0,z1});
        parent.add(mesh);
      }
    }
    function update(camera,dt) {
      clock+=dt;
      const animate=clock-last>=1/30;
      if(animate)last=clock;
      const {x,z}=camera.position;
      camera.getWorldDirection(forward);
      for(const {mesh,wind,x0,x1,z0,z1} of groups){
        const dx=Math.max(0,x0-x,x-x1),dz=Math.max(0,z0-z,z-z1);
        const d2=dx*dx+dz*dz;
        // Reject sections entirely behind the camera on the straight.
        // Keep the oval visible in both the main and mirror cameras.
        const front=(forward.x>=0?x1-x:x0-x)*forward.x+(forward.z>=0?z1-z:z0-z)*forward.z;
        mesh.visible=!straight||(d2<2000*2000 && (front>-65 || Math.abs(forward.y)>.35));
        if(!animate||!mesh.visible||d2>320*320)continue;
        const m=mesh.instanceMatrix.array;
        for(let i=0;i<mesh.count;i++){
          const j=16*i;
          const dist2=(m[j+12]-x)**2+(m[j+14]-z)**2;
          if(dist2>300*300)continue;
          const phase=wind[i*2],amount=wind[i*2+1]*Math.min(1,(90000-dist2)/40000);
          const wave=Math.sin(phase-clock*2.25), ripple=Math.sin(phase*2.7+clock*3.1);
          m[j+4]=amount*(.4+.72*wave+.22*ripple);
          m[j+6]=amount*(.36*ripple+.24*wave);
        }
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    function dispose(){
      const materials=new Set(),geometries=new Set();
      for(const {mesh} of groups){
        parent.remove(mesh);mesh.dispose?.();
        materials.add(mesh.material);geometries.add(mesh.geometry);
      }
      materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
      groups.length=0;
    }
    return {add,update,dispose};
  }
  return {create,woodland,random};
})();
