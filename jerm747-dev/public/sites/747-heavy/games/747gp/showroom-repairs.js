// Showroom-only touch-ups for the current showroom assemblies. No race meshes, physics, or saves are changed.
window.GPShowroomRepairs=(()=>{
  const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  function stripLowerTireShells(x) {
    const sub=x.sub;
    x.sub=function(name){
      const g=sub(name); if(name!=='body')return g;
      const {array:idx}=g.index,p=g.attributes.position,keep=[];
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        const px=(p.getX(a)+p.getX(b)+p.getX(c))/3,py=(p.getY(a)+p.getY(b)+p.getY(c))/3,pz=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
        const fused=x.E.wheels.some(w=>py<w.y-.035 && px*w.side>Math.abs(w.x)-w.w*.5-.045 && Math.hypot(py-w.y,pz-w.z)<w.r+.065);
        if(!fused)keep.push(a,b,c);
      }
      g.setIndex(new THREE.BufferAttribute(new idx.constructor(keep),1));
      return g;
    };
  }
  function cleanWhitewall(x) {
    // Lathe an even whitewall; the original hubcaps, wheel centres, width and radius are retained.
    const profile=[[.55,-.39],[.60,-.48],[.64,-.51],[.69,-.54],[.84,-.56],[.88,-.55],[.93,-.50],[.98,-.39],[1,-.27],[1,.27],[.98,.39],[.93,.50],[.88,.55],[.84,.56],[.69,.54],[.64,.51],[.60,.48],[.55,.39],[.55,-.39]];
    const g=new THREE.LatheGeometry(profile.map(([r,z])=>new THREE.Vector2(r,z)),72);
    g.rotateX(Math.PI/2);g.computeBoundingBox();
    const c=[],p=g.attributes.position,rubber=new THREE.Color(0x15171c),wall=new THREE.Color(0xd5cdbb);
    for(let i=0;i<p.count;i++){const z=Math.abs(p.getZ(i)),r=Math.hypot(p.getX(i),p.getY(i)); const col=z>.525&&r>=.688&&r<=.882?wall:rubber;c.push(col.r,col.g,col.b);}
    g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    x.parts.tire={...x.parts.tire,geo:g,mat:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:0,side:THREE.DoubleSide}),min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()};
  }
  function fitPtoCab(x){
    // Compress the back of the cab toward the firewall. Blend into the beltline and
    // leave the bed floor, wheel arches, front clip and all wheel pivots untouched.
    const pos=x.B.geo.attributes.position,n=x.B.geo.attributes.normal;
    const shift=(y,z)=>.16*smooth(.59,1.28,y)*smooth(-1.30,-.08,z)*(1-smooth(.0,1.52,z));
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i),z=pos.getZ(i);
      if(n){
        const a=(shift(y+.001,z)-shift(y-.001,z))/.002,b=1+(shift(y,z+.001)-shift(y,z-.001))/.002;
        const nz=n.getZ(i)/b,ny=n.getY(i)-a*nz,nx=n.getX(i),l=Math.hypot(nx,ny,nz)||1;n.setXYZ(i,nx/l,ny/l,nz/l);
      }
      pos.setZ(i,z+shift(y,z));
    }
    for(const p of x.E.fit.parts)for(const a of p.at||[])a.p[2]+=shift(a.p[1],a.p[2]);
    const scr=x.E.fit.cabin?.screen;if(scr)scr.p[2]+=shift(scr.p[1],scr.p[2]);
    pos.needsUpdate=true;x.B.geo.computeBoundingBox();x.B.geo.computeBoundingSphere();
  }
  function addBrbRearGlass(root){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-.71,1.446,-1.785,.71,1.446,-1.785,-.69,1.805,-1.729,.69,1.805,-1.729],3));
    g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();
    const pane=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:0x394956,roughness:.24,metalness:.1,clearcoat:.43,envMapIntensity:.45,transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide}));
    pane.name='B.R.B. rear glass';pane.renderOrder=2;root.add(pane);
  }
  function prepare(x){
    switch(x.E.id){
      case 'velvet-fang':{
        const parts=x.E.fit.parts,d=parts.find(p=>p.id==='dash'),m=parts.find(p=>p.id==='sideMirror');
        if(d)Object.assign(d.at[0],{p:[0,.72,.37]});
        if(m?.at.length===2)m.at[1].r=[0,-m.at[0].r[1],0];
        break;
      }
      case 'truck-ss55': stripLowerTireShells(x);cleanWhitewall(x);break;
      case 'truck-brb':{
        // Keep the blue finish and tread textures, but make the roof and rubber less specular.
        x.B.mat.normalScale.multiplyScalar(.75);
        x.B.mat.clearcoatRoughness=.12;
        const tire=x.parts.tire?.mat;
        if(tire){tire.metalness=0;tire.roughness=.82;tire.roughnessMap=null;tire.normalScale.multiplyScalar(.75);}
        x.glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <alphamap_fragment>','#include <alphamap_fragment>\n diffuseColor.a = min(1., diffuseColor.a * 1.65);');};
        x.glass.customProgramCacheKey=()=> 'gp-brb-glazing';
        x.glass.needsUpdate=true;break;
      }
      case 'truck-pto': stripLowerTireShells(x);fitPtoCab(x);break;
      case 'truck-vipgt':
        // This body is already a double shell. Duplicating its inside faces
        // caused zebra bands and jagged polygons in the showroom reflections.
        x.lined=false;
        x.B.mat.side=THREE.DoubleSide;
        x.B.mat.normalScale.multiplyScalar(.7);
        x.B.mat.clearcoatRoughness=.13;
        x.B.mat.needsUpdate=true;
        break;
    }
  }
  return {prepare,finish(x,root){if(x.E.id==='truck-brb')addBrbRearGlass(root);}};
})();
