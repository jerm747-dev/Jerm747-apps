// Classic Three vehicle loaders shared by Proving Straight and the studio turntable.
window.GPVehicleKit=(()=>{
  'use strict';
  const DS2=THREE.DoubleSide, DEG=Math.PI/180;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const tri=g=>Math.round((g.index?g.index.count:g.attributes.position.count)/3);
  const setSRGB=t=>{t.encoding=THREE.sRGBEncoding;return t;};
  const setLinear=t=>{t.encoding=THREE.LinearEncoding;return t;};
  function parsers(MAXANISO){
    async function parseStaticGLB(buf,maps){   // maps: order of the embedded images (default base + normal)
      const dv=new DataView(buf),jl=dv.getUint32(12,true);
      const js=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bs=20+jl+8,bv=js.bufferViews,a=js.accessors;
      const arr=(i,T2,c)=>new T2(buf,bs+bv[a[i].bufferView].byteOffset,a[i].count*c);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(arr(0,Float32Array,3),3));geo.setAttribute('normal',new THREE.BufferAttribute(arr(1,Float32Array,3),3));
      geo.setAttribute('uv',new THREE.BufferAttribute(arr(2,Float32Array,2),2));geo.setIndex(new THREE.BufferAttribute(arr(3,a[3].componentType===5123?Uint16Array:Uint32Array,1),1));geo.computeBoundingSphere();
      const tex=await Promise.all(js.images.map(async im=>{const v=bv[im.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(buf,bs+v.byteOffset,v.byteLength)],{type:im.mimeType}));
        const img=new Image();img.src=url;try{await img.decode();}finally{URL.revokeObjectURL(url);}const t=new THREE.Texture(img);t.flipY=false;t.anisotropy=MAXANISO;t.needsUpdate=true;return t;}));
      const T={};(maps||['base','normal']).forEach((k,i)=>T[k]=tex[i]);
      setSRGB(T.base);if(T.normal)setLinear(T.normal);if(T.mr)setLinear(T.mr);
      const mat=new THREE.MeshStandardMaterial({map:T.base,normalMap:T.normal||null,roughness:T.mr?1:0.6,metalness:T.mr?1:0.3,roughnessMap:T.mr||null,metalnessMap:T.mr||null,side:DS2});if(T.normal)mat.normalScale.set(0.7,-0.7);
      return {geo,mat};
    }

    // ======================= CINDER WYVERN =======================
    function b64buf(b64){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;}
    function loadScript(src){return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=src;sc.onload=res;sc.onerror=()=>rej(new Error('load '+src));document.head.appendChild(sc);});}
    async function parseGLB(buf){
      const dv=new DataView(buf),jl=dv.getUint32(12,true);
      const js=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bs=20+jl+8,bv=js.bufferViews,a=js.accessors;
      const arr=(i,T,c)=>new T(buf,bs+bv[a[i].bufferView].byteOffset,a[i].count*c);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(arr(0,Float32Array,3),3));
      geo.setAttribute('normal',new THREE.BufferAttribute(arr(1,Float32Array,3),3));
      geo.setAttribute('uv',new THREE.BufferAttribute(arr(2,Float32Array,2),2));
      geo.setIndex(new THREE.BufferAttribute(arr(3,a[3].componentType===5123?Uint16Array:Uint32Array,1),1));
      geo.computeBoundingSphere();
      const tex=await Promise.all(js.images.map(async im=>{const v=bv[im.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(buf,bs+v.byteOffset,v.byteLength)],{type:im.mimeType}));
        const img=new Image();img.src=url;try{await img.decode();}finally{URL.revokeObjectURL(url);}const t=new THREE.Texture(img);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANISO;t.needsUpdate=true;return t;}));
      setSRGB(tex[0]);if(tex[1])setLinear(tex[1]);if(tex[2])setLinear(tex[2]);
      const mat=new THREE.MeshPhysicalMaterial({map:tex[0],normalMap:tex[1]||null,metalnessMap:tex[2]||null,roughnessMap:tex[2]||null,metalness:tex[2]?1:0.3,roughness:tex[2]?1:0.4,
        clearcoat:1,clearcoatMap:tex[2]||null,clearcoatRoughness:0.085,envMapIntensity:1.52});
      if(tex[1])mat.normalScale.set(0.6,-0.6);
      return {geo,mat};
    }
    return {parseStaticGLB,parseGLB,b64buf,loadScript};
  }
  function modelE(H){
    const {loadScript,parseGLB,parseStaticGLB,b64buf}=H;
    async function loadModelE(){
      await loadScript('cars/model-e.js');const E=window.__MODEL_E;delete window.__MODEL_E;
      const B=await parseGLB(b64buf(E.body.b));
      const sub=name=>{const [s,c]=E.body.groups[name]||[0,0],g=new THREE.BufferGeometry();for(const at in B.geo.attributes)g.setAttribute(at,B.geo.attributes[at]);
        g.setIndex(new THREE.BufferAttribute(B.geo.index.array.slice(s,s+c),1));g.computeBoundingSphere();return g;};
      GPVisuals.jetBlack(B.mat);B.mat.side=DS2;B.mat.transparent=false;B.mat.depthWrite=true;
      const glass=new THREE.MeshPhysicalMaterial({map:B.mat.map,color:0x5a6570,metalness:0.1,roughness:0.06,clearcoat:1,clearcoatRoughness:0.02,transparent:true,opacity:0.38,depthWrite:false,side:DS2,envMapIntensity:1.6});
      const parts={};
      for(const [id,p] of Object.entries(E.parts)){const m=await parseStaticGLB(b64buf(p.b),p.maps);m.min=p.min;m.max=p.max;parts[id]=m;}
      // The Model E uses a dedicated rim mesh: only its finish changes, not the tyre, brake, or rider's wheel choice.
      const alloy=parts.rim?.mat;
      if(alloy){
        alloy.map=null;alloy.color.setHex(0xbcc4cb);alloy.metalnessMap=null;alloy.roughnessMap=null;
        alloy.metalness=.68;alloy.roughness=.38;alloy.envMapIntensity=1.05;
      }
      const tex={};
      for(const k of ['dash','suede','gauge'])if(E.tex[k]){const img=new Image();img.src='data:'+E.tex[k+'Type']+';base64,'+E.tex[k];await img.decode();const t=new THREE.Texture(img);t.wrapS=t.wrapT=THREE.RepeatWrapping;setSRGB(t);t.needsUpdate=true;tex[k]=t;}
      return {E,B,sub,glass,parts,tex,tris:0};
    }
    // a part centred on its box and scaled so its longest side (or sizeAxis) = size metres
    function placePart(M,at,size,sizeAxis){
      const ax={x:0,y:1,z:2},d=[0,1,2].map(k=>M.max[k]-M.min[k]),c=[0,1,2].map(k=>(M.max[k]+M.min[k])/2);
      const sc=size/(sizeAxis?d[ax[sizeAxis]]:Math.max(...d));
      const mesh=new THREE.Mesh(M.geo,M.mat);mesh.position.set(-c[0],-c[1],-c[2]);
      const inner=new THREE.Group();inner.add(mesh);inner.scale.set(at.flipX?-sc:sc,sc,sc);
      const g=new THREE.Group();g.add(inner);g.position.set(...at.p);g.rotation.set(...(at.r||[0,0,0]).map(v=>v*DEG),'YXZ');return g;}
    // Molded Model E inserts. Each section is [z, centre x, centre y, half width,
    // half height]. Join rounded sections with indexed walls and close both ends.
    function cabinShell(rows){
      const points=[],uv=[],faces=[],N=16;
      const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.46);
      rows.forEach(([z,x,y,w,h],i)=>{
        for(let j=0;j<N;j++){
          const a=j*2*Math.PI/N,k=i*N+j,b=i*N+(j+1)%N;
          points.push(x+w*curve(Math.cos(a)),y+h*curve(Math.sin(a)),z);
          uv.push(j/N,i/(rows.length-1));
          if(i)faces.push(k-N,b-N,b,k-N,b,k);
        }
      });
      for(const i of [0,rows.length-1]){
        const [z,x,y]=rows[i],center=points.length/3;
        points.push(x,y,z);uv.push(.5,.5);
        for(let j=0;j<N;j++){
          const a=i*N+j,b=i*N+(j+1)%N;
          if(i)faces.push(center,a,b);else faces.push(center,b,a);
        }
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(faces);geo.computeVertexNormals();return geo;
    }
    function buildCabin(into,X,doors,dash,strap){
      const trim=new THREE.MeshStandardMaterial({color:0x181b21,roughness:.68,side:DS2});
      const metal=new THREE.MeshStandardMaterial({color:0x95999e,metalness:.68,roughness:.32,side:DS2});
      const suede=new THREE.MeshStandardMaterial({map:X.tex.suede||null,color:X.tex.suede?0xb2b2b2:0x292a2b,roughness:.95,side:DS2});
      function mold(name,mat,rows,parent=into){
        const o=new THREE.Mesh(cabinShell(rows),mat);o.name=name;parent.add(o);return o;
      }
      mold('Footwell',suede,[[-1,0,.19,.66,.04],[-.36,0,.189,.73,.026],[.36,0,.19,.7,.03],[.65,0,.24,.62,.07]]);
      mold('Rear liner',trim,[[-1.03,0,.49,.58,.31],[-.97,0,.52,.66,.35],[-.916,0,.51,.68,.34]]);
      mold('Firewall',trim,[[.52,0,.418,.645,.207],[.61,0,.442,.68,.22],[.68,0,.472,.6,.198]]);
      mold('Wrapped dash',dash,[[.215,0,.629,.61,.037],[.258,0,.614,.69,.094],[.4,0,.62,.713,.118],[.61,0,.647,.65,.089],[.74,0,.66,.58,.039]]);
      mold('Fascia',trim,[[.208,0,.62,.611,.016],[.235,0,.62,.642,.028],[.27,0,.61,.66,.026]]);
      mold('Dash piping',strap,[[.205,0,.596,.596,.002],[.239,0,.595,.635,.004]]);
      mold('Cluster hood',trim,[[.19,.36,.715,.151,.067],[.235,.36,.72,.18,.083],[.38,.36,.691,.182,.068],[.49,.36,.674,.15,.05]]);
      mold('Column',trim,[[.06,.36,.565,.044,.041],[.15,.36,.548,.05,.051],[.32,.36,.532,.067,.061]]);
      mold('Console',dash,[[-.82,0,.265,.094,.09],[-.44,0,.31,.108,.124],[-.18,0,.302,.115,.118],[.08,0,.324,.118,.134],[.24,0,.396,.145,.204],[.36,0,.421,.161,.209]]);
      mold('Armrest',suede,[[-.72,0,.413,.09,.034],[-.44,0,.446,.101,.044],[-.233,0,.428,.095,.037]]);
      mold('Selector bezel',metal,[[-.188,0,.421,.065,.008],[-.12,0,.429,.086,.013],[.045,0,.45,.079,.013]]);
      mold('Shift boot',trim,[[-.153,0,.445,.041,.014],[-.072,0,.463,.06,.033],[.022,0,.46,.048,.016]]);
      const selector=new THREE.Group();selector.position.set(0,.463,-.066);into.add(selector);
      mold('Selector stalk',metal,[[-.013,0,.042,.013,.053],[.014,0,.042,.013,.053]],selector);
      mold('Selector grip',suede,[[-.046,0,.094,.022,.015],[-.021,0,.096,.034,.027],[.036,0,.091,.03,.024]],selector);
      mold('Selector accent',strap,[[-.024,0,.122,.006,.002],[.026,0,.116,.006,.003]],selector);
      for(const side of ['L','R']){
        const sign=side==='L'?1:-1,b=X.E.body.box['door'+side],panel=doors[side].children[0];
        const z0=b.min[2]+.03,z1=b.max[2]-.045,at=t=>z0+(z1-z0)*t;
        const x=sign*clamp(Math.abs(side==='L'?b.min[0]:b.max[0])+.054,.695,.775);
        mold('Inner door '+side,dash,[[z0,x,.44,.024,.19],[at(.2),x,.444,.05,.225],[at(.67),x,.438,.055,.229],[z1,x,.45,.029,.202]],panel);
        mold('Door bolster '+side,suede,[[at(.08),x-sign*.035,.443,.022,.038],[at(.42),x-sign*.06,.47,.043,.055],[at(.8),x-sign*.039,.52,.03,.037]],panel);
        mold('Pull '+side,strap,[[at(.4),x-sign*.055,.537,.014,.021],[at(.45),x-sign*.105,.54,.012,.018],[at(.58),x-sign*.105,.55,.012,.018],[at(.63),x-sign*.055,.552,.014,.021]],panel);
        mold('Sill '+side,trim,[[-.94,sign*.63,.199,.074,.043],[-.42,sign*.684,.205,.095,.059],[.43,sign*.68,.205,.09,.058],[.71,sign*.622,.226,.075,.051]]);
      }
      function pedal(name,x,w,h){
        const pivot=new THREE.Group();pivot.position.set(x,.465,.445);into.add(pivot);
        mold(name+' arm',trim,[[-.033,0,-.064,.013,.085],[.023,0,-.058,.016,.079]],pivot);
        mold(name,metal,[[-.053,0,-.143,w*.93,h*.92],[-.04,0,-.143,w,h],[-.022,0,-.143,w,h]],pivot);
        return pivot;
      }
      const gas=pedal('Throttle',.283,.034,.077),brake=pedal('Brake',.433,.052,.058);
      const panel=document.createElement('canvas');panel.width=512;panel.height=192;
      const screen=new THREE.CanvasTexture(panel);setSRGB(screen);screen.generateMipmaps=false;screen.minFilter=THREE.LinearFilter;
      const ctx=screen.image.getContext('2d');
      const face=new THREE.Mesh(new THREE.PlaneGeometry(.275,.103),new THREE.MeshBasicMaterial({map:screen,toneMapped:false}));
      face.name='Live instruments';face.position.set(.36,.72,.183);face.rotation.set(-.09,Math.PI,0);into.add(face);
      let elapsed=1,previous='';
      return {wheel:null,update(dt,visible){
        const st=H.state();
        if(this.wheel)this.wheel.rotation.z=-st.steer*2.15;
        gas.rotation.x=-.29*st.gas;brake.rotation.x=-.23*st.brake;
        const neutral=st.v<.5&&st.gas<.02;
        selector.rotation.x=neutral?0:.16;
        elapsed+=dt;if(previous&&(!visible||elapsed<1/15))return;
        elapsed=0;
        const key=H.drawScreen(ctx,512,192,previous);
        if(key!==previous){previous=key;screen.needsUpdate=true;}
      }};
    }
    // A narrow closed annulus behind the Meshy tread, with an open centre for the rim and brake.
    function tireBacking(){
      const p=[[.356,-.34],[.378,-.402],[.446,-.397],[.473,-.291],[.473,.291],[.446,.397],[.378,.402],[.356,.34]];
      const v=[],idx=[],n=40;
      for(let i=0;i<n;i++)for(let j=0;j<p.length;j++){
        const [r,x]=p[j],a=i*2*Math.PI/n;
        v.push(x,r*Math.cos(a),r*Math.sin(a));
        const k=i*p.length+j,b=i*p.length+(j+1)%p.length,c=(k+p.length)%(n*p.length),d=(b+p.length)%(n*p.length);
        idx.push(k,c,b,b,c,d);
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
      return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x101013,roughness:.98,side:DS2}));
    }

    function buildModelE(into,X){
      const E=X.E,F=E.fit,spins=[],fronts=[];
      into.add(new THREE.Mesh(X.sub('body'),X.B.mat));
      const ws=new THREE.Mesh(X.sub('windshield'),X.glass);ws.renderOrder=2;into.add(ws);
      // ---- doors: skin + window on a hinge at the upper front of the door (dihedral: up, forward and out) ----
      const dash=new THREE.MeshStandardMaterial({map:X.tex.dash||null,color:X.tex.dash?0xffffff:0x222326,roughness:0.75,metalness:0.1,side:DS2});
      const strap=new THREE.MeshStandardMaterial({color:0xff7a1a,roughness:0.6});
      const doors={};
      for(const s of ['L','R']){const h=E.body.hinge[s],hinge=new THREE.Group();hinge.position.set(...h);hinge.rotation.order='YXZ';
        const off=new THREE.Group();off.position.set(-h[0],-h[1],-h[2]);hinge.add(off);
        off.add(new THREE.Mesh(X.sub('door'+s),X.B.mat));const gl=new THREE.Mesh(X.sub('glass'+s),X.glass);gl.renderOrder=2;off.add(gl);
        into.add(hinge);doors[s]=hinge;}
      const cabin=buildCabin(into,X,doors,dash,strap);
      // ---- parts from the fit sheet ----
      for(const p of F.parts){if(p.attach==='wheel')continue;const M=X.parts[p.id];if(!M)continue;
        for(const at of p.at){const g=placePart(M,at,p.size,p.sizeAxis);const a=at.attach||'body';
          if(p.id==='steering'){
            // Keep the Meshy pivot, tilt and handedness. Drop it below the display.
            g.position.y=.572;g.position.z=.066;g.name='C12 steering';cabin.wheel=g;
          }
          if(a==='doorL'||a==='doorR'){const h=doors[a.slice(4)];const o=h.children[0];o.add(g);}else into.add(g);}}
      // ---- wheels: C04 tyre + C03 rim spin; C05 rotor and caliper steer with the hub ----
      const W=F.wheel,fitW=(id,dia,width,axis)=>{const M=X.parts[id],d=[0,1,2].map(k=>M.max[k]-M.min[k]),c=[0,1,2].map(k=>(M.max[k]+M.min[k])/2);
        const mesh=new THREE.Mesh(M.geo,M.mat);mesh.position.set(-c[0],-c[1],-c[2]);const g=new THREE.Group();g.add(mesh);
        if(axis==='y'){g.scale.set(dia/d[0],width/d[1],dia/d[2]);const o=new THREE.Group();o.add(g);o.rotation.z=Math.PI/2;return o;}
        g.scale.set(dia/d[0],dia/d[1],width/d[2]);const o=new THREE.Group();o.add(g);o.rotation.y=Math.PI/2;return o;};
      const rubber=tireBacking();
      for(const w of E.wheels){const pivot=new THREE.Group();pivot.position.set(w.x,w.y,w.z);into.add(pivot);
        const spin=new THREE.Group();spin.userData.r=w.r;pivot.add(spin);
        const liner=rubber.clone();liner.name='Tire liner';liner.scale.set(w.w,2*w.r,2*w.r);spin.add(liner);
        spin.add(fitW('tire',2*w.r,w.w,'y'));const rim=fitW('rim',2*w.r*W.rim,w.w*W.rimDepth,'z');if(w.side<0)rim.rotation.y=-Math.PI/2;spin.add(rim);
        const br=fitW('brake',2*w.r*W.brake,w.w*W.brakeDepth,'z');if(w.side<0)br.rotation.y=-Math.PI/2;br.position.x=-w.side*w.w*0.12;pivot.add(br);
        spins.push(spin);if(w.front)fronts.push(pivot);}
      let n=0;into.traverse(o=>{if(o.isMesh)n+=tri(o.geometry);});X.tris=n;
      return {spins,fronts,doors,cabin};}
    return {load:loadModelE,build:buildModelE};
  }
  return {parsers,modelE};
})();
