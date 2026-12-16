// 747 Heavy. Only request the selected venue. Scenery never blocks the start.
(() => {
  const sessions=new WeakMap(),scripts=new Map(),manifests=new Map();
  const VENUES=['charlotte','test','vir','atlanta','coatl_canyon','watkins_glen','daytona','monticello','suzuka',
    'interlagos','brno','nordschleife','test_dirt','coatl_dirt','piedmont_dirt'],V='1343';
  const CLEAR={
    atlanta:[[-168,-354,28],[370,311,32]],
    coatl_canyon:[[-306,-58,32],[-166,-30,20],[-253,-36,13],[-232,-36,13],[0,724,22],[595,105,14],[415,363,14],
      [464,644,14],[107,721,14],[427,545,32],[374,808,32]],
    watkins_glen:[[67,-31,12],[621,-6,9],[-391,-1796,9],[563,-1587,7],[384,-1646,7],[257,-1693,7],[671,-872,14]],
    daytona:[[93,-516,12],[0,-285,16],[131,-290,8],[246,-271,8],[478,-286,6],[-490,275,6],[490,275,6],[-478,-286,6],
      [0,140,10]],
    monticello:[[123,-49,22],[479,-24,8],[208,50,9],[437,-1385,14],[-194,-848,12]],
    suzuka:[[-29,125,30],[89,104,30],[-217,87,12],[-112,156,5],[-53,119,5],[4,82,5],[-372,135,8],[452,189,12],
      [-339,-120,12]],
    interlagos:[[94,-32,9],[161,67,4],[239,54,4],[304,17,4],[396,-392,20],[652,-444,20],[926,-424,20],[686,-150,20],
      [390,-120,20],[923,-648,10],[421,8,10],[-380,-180,12],[-250,260,12],[620,470,12],[1420,330,12],[1500,-220,12],
      [1100,-760,12],[380,-820,12],[258,-22,14],[241,-16,14],[224,-9,14],[207,-3,14],[191,4,14]],
    brno:[[46,-38,12],[-162,-59,10],[-130,-58,10],[-98,-57,10],[192,52,12],[1335,-539,12],[275,-947,12],[715,-418,8]],
    nordschleife:[[2438,-1062,25],[1988,-1489,40],[384,-1430,6],[-1431,-1333,6],[-3499,-700,6],[-3152,977,6],
      [-991,1292,6],[825,1665,6],[1164,-1423,4],[-486,-1488,4],[-2154,-1030,4],[-3963,-108,4],[-2540,984,4],
      [-710,1338,4],[1043,1662,4],[2795,1032,4],[-2370,-1114,10],[-2394,-1112,10],[-2416,-1111,10],[-2439,-1110,10],
      [879,1562,10],[895,1570,10],[912,1576,10],[928,1582,10],[-2773,1340,10]],
    test_dirt:[[31,-28,7],[0,16,4],[104,13,3],[209,13,3],[314,13,3],[418,13,3],[520,17,3],[533,66,3],[429,82,3],
      [349,158,3],[355,250,3],[344,340,3],[275,399,3],[177,423,3],[74,427,3],[-29,423,3],[-117,390,3],[-142,297,3],
      [-142,210,3],[-140,119,3]],
    coatl_dirt:[[-354,32,7],[-317,-16,4],[-422,82,3],[-314,186,3],[-239,295,3],[-272,433,3],[-175,543,3],[-112,663,3],
      [35,644,3],[180,631,3],[326,606,3],[452,523,3],[455,370,3],[364,263,3],[396,154,3],[531,98,3],[416,2,3],
      [269,-10,3],[123,-13,3],[-23,-13,3]],
    piedmont_dirt:[[54,-24,7],[-1,16,4],[173,22,3],[347,23,3],[522,11,3],[668,-85,3],[572,-227,3],[422,-223,3],
      [454,-354,3],[604,-441,3],[607,-607,3],[689,-735,3],[629,-905,3],[454,-937,3],[353,-790,3],[310,-622,3],
      [262,-458,3],[236,-287,3],[208,-180,3],[46,-204,3]]
  };
  function once(cache,key,start){
    if(!cache.has(key))cache.set(key,start().catch(e=>{cache.delete(key);throw e;}));
    return cache.get(key);
  }
  function dispose(root){
    const group=sessions.get(root);
    if(!group)return;
    sessions.delete(root);root.remove(group);
    const resources=new Set();
    group.traverse(o=>{
      if(!o.isMesh)return;
      o.dispose?.();resources.add(o.geometry);resources.add(o.material);
      for(const t of Object.values(o.material))if(t?.isTexture)resources.add(t);
    });
    resources.forEach(r=>r.dispose());
  }
  // Keep the clear airfield and pasture sight lines through vegetation rebuilds.
  function clearing(id,x,z){
    if(id==='test')return (z>802&&z<970&&x>-200&&x<495)||
      (z<0&&z>-115&&x>-60&&x<200)|| (x>993&&z<160)|| (x>617&&x<750&&z>300&&z<460);
    if(id==='vir')return (x>540&&x<1070&&z<-1370)||(x>-30&&x<520&&z>-105&&z<0)||
      (x>763&&x<965&&z>-140&&z<30);
    // Circles [x,z,radius] round the Meshy props on venues placed from venue.json (positions logged from a test load).
    const keep=CLEAR[id];if(keep)return keep.some(([cx,cz,r])=>(x-cx)**2+(z-cz)**2<r*r);
    return false;
  }
  async function load(G,root,id,{T,DS,terrainY,loadScript,parse,outer}){
    dispose(root);
    if(!VENUES.includes(id))return;
    const group=new G.Group();group.name='venue-'+id;root.add(group);sessions.set(root,group);
    const active=()=>sessions.get(root)===group;
    const script=name=>once(scripts,name,()=>loadScript('qc/'+name+'.js'));
    const cfg=await once(manifests,id,async()=>{
      const res=await fetch('venues/'+id+'/venue.json?v='+V);
      if(!res.ok)throw Error('Missing '+id);
      const cfg=await res.json();if(cfg.id!==id)throw Error('Wrong venue');return cfg;
    });
    if(!active())return;
    const L=T.length*DS;
    function base(item,metres=0){
      // item.at=[x,z]: a fixed spot away from the circuit (skyline rings, far ridges); item.yaw turns it.
      if(item.at){const [x,z]=item.at;return new G.Matrix4().makeRotationY((item.yaw||0)*Math.PI/180).setPosition(x,terrainY(x,z),z);}
      const side={in:-outer,out:outer,left:-1,right:1}[item.side];
      const f=((item.s*L+metres)%L+L)%L/DS,i=Math.floor(f)%T.length;
      const a=T[i],b=T[(i+1)%T.length],t=f-Math.floor(f);
      const nz=side*(a.nz+(b.nz-a.nz)*t),nx=side*(a.nx+(b.nx-a.nx)*t);
      const x=a.x+(b.x-a.x)*t+nx*item.offset,z=a.z+(b.z-a.z)*t+nz*item.offset;
      const yaw=Math.atan2(nx,nz)+(item.yaw||0)*Math.PI/180;
      return new G.Matrix4().makeRotationY(yaw).setPosition(x,terrainY(x,z),z);
    }
    function batch(name,geo,mat,transforms){
      const mesh=new G.InstancedMesh(geo,mat,transforms.length);
      transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.name=name;mesh.frustumCulled=false;group.add(mesh);return mesh;
    }
    const shapes=new Map(),P=cfg.palette;
    function part(frame,type,color,x,y,z,w,h,d,rx=0,rz=0){
      if(!shapes.has(type))shapes.set(type,[]);
      const m=new G.Matrix4().makeRotationFromEuler(new G.Euler(rx,0,rz));
      m.scale(new G.Vector3(w,h,d)).setPosition(x,y,z);
      shapes.get(type).push([frame.clone().multiply(m),color]);
    }
    function landmark(item,F,index){
      const {navy:n,yellow:a,steel:s,concrete:c}=P;
      const box=(...v)=>part(F,'box',...v),tube=(...v)=>part(F,'cylinder',...v),ball=(...v)=>part(F,'ball',...v);
      const roof=(w,y,d)=>{for(const side of [-1,1])box(n,side*w*.25,y,0,w*.55,.27,d,0,-side*.39);};
      switch(item.prop){
        case 'TC01':
          box(c,0,8,0,5.8,19,5.8);
          for(const x of [-2,2])box(a,x,8,-2.93,.46,18,.16);
          for(const y of [14,17,20.7])box(n,0,y,0,12,.48,10);
          box(0x416273,0,18.9,0,10,3.5,8);
          for(let i=-4;i<=4;i+=2)box(c,i,19,-4.05,.14,3.5,.16);
          box(a,0,20.3,0,11,.44,9);tube(s,0,24,0,.18,7,.18);ball(a,0,27.5,0,.52,.52,.52);break;
        case 'TC-K01':
          box(c,0,2,0,12,8,14);box(n,0,2.5,-7.04,10.2,5.5,.24);
          box(s,0,3.6,-7.18,9.6,3,.16);box(a,0,5.55,-7.2,11.8,.46,.21);
          for(let i=-3;i<=3;i++){const angle=i*.22;box(n,6*Math.sin(angle),3+6*Math.cos(angle),0,1.43,.28,14.7,0,-angle);}
          for(const z of [-7,7])ball(s,0,5.9,z,10.2,5.9,.21);break;
        case 'TC02':
          tube(s,0,3.5,0,.14,9,.14);
          for(let j=0;j<5;j++)tube(j%2?c:a,.32+j*.62,7.82-j*.13,0,.97-j*.13,.66,.97-j*.13,0,1.36);break;
        case 'TC04':
          box(n,0,.5,0,13,4,6);box(a,0,10,0,5,17,1.3,0,-.35);
          for(let j=0;j<3;j++)box(c,j*1.24,10+j*2.1,-.69,5,.68,.15,0,.25);break;
        case 'TC05':
          for(const x of [-2,2])for(const z of [-2,2])tube(n,x,7,z,.34,17,.34);
          for(let i=0;i<4;i++)for(const sign of [-1,1])box(s,0,1.8+i*4,sign*2,.22,5.7,.2,0,sign*.785);
          tube(a,0,15,0,7,.65,7);ball(c,0,19,0,8,8,8);break;
        case 'TC-G01':
          // The disused strip is level, on a deep concrete bed beyond the back straight.
          box(0x858987,0,-1.7,0,450,5,32);
          for(let j=-10;j<=10;j++)box(c,j*20,.84,0,10,.06,.62);
          for(const side of [-1,1]){
            box(c,0,.84,14*side,449,.06,.32);
            for(let j=-4;j<=4;j++)box(c,side*207,.84,j*2.6,16,.06,1.24);
            for(const sign of [-1,1])part(F.clone().multiply(new G.Matrix4().makeTranslation(side*175,.85,0)).multiply(new G.Matrix4().makeRotationY(sign*.69)),"box",a,0,0,0,21,.07,1.4);
          }break;
        case 'PR01':
          box(0x856143,0,-1,0,19,6,15);box(c,0,5.6,0,14,7.5,10);roof(15,10.5,11);
          box(n,0,5.2,-6,17,.33,3.7);box(c,0,2,-6,17,.35,3.7);
          for(let x=-8;x<=8;x+=2)box(c,x,3.6,-7.5,.24,3.3,.24);
          for(let x=-5;x<=5;x+=2.5)for(const y of [3.7,7.3])box(n,x,y,-5.06,1.27,1.86,.21);
          box(a,0,3.5,-5.24,1.35,2.8,.22);break;
        case 'PR02':
          box(a,0,2.5,0,13,10,17);box(0x552d25,0,3,-8.56,6,6,.16);
          for(const side of [-1,1]){
            box(c,0,3,-8.69,.24,8.3,.12,0,side*.77);
            box(s,side*5.3,8,0,4.6,.31,18,0,-side*.91);
            box(s,side*2.05,10.32,0,4.55,.32,18,0,-side*.29);
          }break;
        case 'PR03':
          for(const x of [-4,4]){tube(s,x,6,0,6,17,6);ball(0xbec3bb,x,14.4,0,6.2,3.8,6.2);
            for(let j=1;j<8;j++)tube(0x656861,x,j*1.8,0,6.08,.12,6.08);}break;
        case 'PR04':
          for(let j=0;j<5;j++)tube(j%2?0xc9a262:0xaf854c,j*2.1-4,.62,j%2*2,1.56,1.45,1.56,1.57);break;
        case 'PR05':
          tube(0x573b27,0,4,0,1.7,11,1.7);
          for(let j=0;j<9;j++){const t=j*2.4;ball([0x3c6427,0x4e742d,0x31572a][j%3],6*Math.cos(t),10+j%3,5*Math.sin(t),10,8,10);}
          ball(0x516f2a,0,14,0,13,8,12);break;
        case 'PR-K01': {
          let prev;
          for(let m=0;m<=item.length;m+=4){
            const f=base(item,m),v=new G.Vector3().setFromMatrixPosition(f);
            part(f,'box',c,0,.39,0,.19,2.1,.19);
            if(prev){
              const dir=v.clone().sub(prev),mid=prev.clone().lerp(v,.5);
              const rot=new G.Quaternion().setFromUnitVectors(new G.Vector3(1,0,0),dir.clone().normalize());
              for(const y of [.38,.79,1.19])part(new G.Matrix4().makeRotationFromQuaternion(rot).setPosition(mid.x,mid.y+y,mid.z),'box',c,0,0,0,dir.length()+.08,.14,.09);
            }
            prev=v;
          }break;
        }
        default: {
          // A Meshy prop whose model hasn't landed yet: a plain block of its rough size, so the layout can be judged.
          const h=item.height||4,[w,d]=item.block||[item.length||h*.8,item.length?h*1.2:h*.8];
          box(c,0,h/2,0,w,h,d);box(n,0,h+.15,0,w*1.04,.3,d*1.04);
        }
      }
    }
    const positions=item=>Array.from({length:item.count||1},(_,i)=>base(item,i*(item.step||0)*L));
    // Meshy models stand on the ground, centred on their footprint, scaled to item.height (and item.span across X).
    // Their front is +Z, so they turn to face the track unless item.face says otherwise.
    function fit(p,item){
      const k=item.length?item.length/(p.max[0]-p.min[0]):item.height/(p.max[1]-p.min[1]),kx=item.span?item.span/(p.max[0]-p.min[0]):k;
      return new G.Matrix4().makeRotationY(((item.face??180)*Math.PI)/180).multiply(new G.Matrix4().makeScale(kx,k,k))
        .multiply(new G.Matrix4().makeTranslation(-(p.min[0]+p.max[0])/2,-p.min[1],-(p.min[2]+p.max[2])/2));
    }
    // This venue's packed Meshy props (venues/<id>/props.js). A prop with no model keeps its block placeholder.
    async function models(){
      const wanted=new Set([...cfg.props.filter(v=>v.height||v.length).map(v=>v.prop),...(cfg.stands||[]).map(v=>v.canopy).filter(Boolean)]),out={};
      if(!wanted.size)return out;
      const pack=cfg.models||id;   // the dirt tracks share one model file (venues/dirt/props.js)
      try{await once(scripts,'venue:'+pack,()=>loadScript('venues/'+pack+'/props.js?v='+V));}
      catch(e){console.warn('Venue models not loaded, using blocks',id,e);return out;}
      const source=window.__VENUE_PROPS?.[pack]||{};
      await Promise.all([...wanted].filter(n=>source[n]).map(async n=>{
        try{out[n]={...(await parse(source[n])),min:source[n].min,max:source[n].max};}
        catch(e){console.warn('Skipped venue model',n,e);}
      }));
      return out;
    }
    if(id!=='charlotte'){
      const M=await models();
      if(!active()){
        for(const m of Object.values(M)){m.geo.dispose();for(const t of Object.values(m.mat))if(t?.isTexture)t.dispose();m.mat.dispose();}
        return null;
      }
      const placed=new Map(),where=group.userData.placed=[];   // where: every placement, for tuning tree clearings
      for(const item of cfg.props){
        positions(item).forEach(f=>where.push({prop:item.prop,x:+f.elements[12].toFixed(1),z:+f.elements[14].toFixed(1)}));
        const m=(item.height||item.length)&&M[item.prop];
        if(!m){positions(item).forEach((f,i)=>landmark(item,f,i));continue;}
        if(!placed.has(item.prop))placed.set(item.prop,[]);
        const local=fit(m,item);
        for(const f of positions(item))placed.get(item.prop).push(f.multiply(local));
      }
      // One mesh per placement (r128 can't cull an InstancedMesh by its instances), so off-screen props cost nothing.
      for(const [name,transforms] of placed)transforms.forEach((f,i)=>{
        const mesh=new G.Mesh(M[name].geo,M[name].mat);mesh.name=id+'-'+name+'-'+i;
        mesh.matrixAutoUpdate=false;mesh.matrix.copy(f);group.add(mesh);
      });
      // Grandstands from the Queen City kit, recoloured with this venue's palette, with an optional Meshy canopy on top.
      if(cfg.stands?.length){
        await script('kit');if(!active())return null;
        const kit=window.__QC_KIT,canopies=[];
        for(const name of new Set(cfg.stands.map(v=>v.module))){
          const mod=kit.modules[name];if(!mod)continue;
          const len=name.includes('18m')?18:6,matrices=[];
          for(const row of cfg.stands.filter(v=>v.module===name)){
            const center=base(row);
            for(let i=0;i<(row.count||1);i++){
              const m=center.clone().multiply(new G.Matrix4().makeTranslation((i-(row.count||1)/2)*len,0,0));
              matrices.push(m);where.push({prop:name,x:+m.elements[12].toFixed(1),z:+m.elements[14].toFixed(1)});
              const c=row.canopy&&M[row.canopy];
              if(c)canopies.push([row.canopy,m.clone().multiply(new G.Matrix4().makeTranslation(len/2,row.lift??6.2,4.7))
                .multiply(fit(c,{length:len,face:row.canopyFace??0}))]);
            }
          }
          for(const [key,data] of Object.entries(mod)){
            const geometry=new G.BufferGeometry();
            geometry.setAttribute('position',new G.Float32BufferAttribute(data.p,3));
            if(data.uv)geometry.setAttribute('uv',new G.Float32BufferAttribute(data.uv,2));
            geometry.computeVertexNormals();
            const color=P[key]?new G.Color(P[key]):new G.Color().setRGB(...kit.mats[key].kd).convertSRGBToLinear();
            batch(id+'-'+name+'-'+key,geometry,new G.MeshStandardMaterial({color,roughness:.72,side:G.DoubleSide}),matrices);
          }
        }
        canopies.forEach(([name,f],i)=>{
          const mesh=new G.Mesh(M[name].geo,M[name].mat);mesh.name=id+'-'+name+'-'+i;
          mesh.matrixAutoUpdate=false;mesh.matrix.copy(f);group.add(mesh);placed.set(name,placed.get(name)||[]);
        });
      }
      for(const name of Object.keys(M))if(!placed.has(name)){M[name].geo.dispose();M[name].mat.dispose();}
      for(const [type,entries] of shapes){
        const geo=type==='box'?new G.BoxGeometry():type==='ball'?new G.IcosahedronGeometry(.5,1):new G.CylinderGeometry(.5,.5,1,12);
        const mesh=batch(id+'-'+type,geo,new G.MeshLambertMaterial(),entries.map(e=>e[0]));
        entries.forEach((e,i)=>mesh.setColorAt(i,new G.Color(e[1])));
      }
      return group;
    }
    async function garages(){
      await script('kit');if(!active())return;
      const kit=window.__QC_KIT;
      for(const name of new Set(cfg.kit.map(v=>v.module))){
        const matrices=[],foundations=[];
        for(const row of cfg.kit.filter(v=>v.module===name)){
          const center=base(row);
          // The infield terrain is recessed below pit-road grade.
          center.elements[13]+=1.8;
          foundations.push(center.clone().multiply(new G.Matrix4().makeTranslation(0,-1.25,4)));
          for(let i=0;i<row.count;i++)matrices.push(center.clone().multiply(new G.Matrix4().makeTranslation((i-row.count/2)*row.length,0,0)));
        }
        batch('Garage apron',new G.BoxGeometry(50,2.46,18),new G.MeshLambertMaterial({color:P.concrete}),foundations);
        for(const [key,data] of Object.entries(kit.modules[name])){
          const geometry=new G.BufferGeometry();
          geometry.setAttribute('position',new G.Float32BufferAttribute(data.p,3));
          if(data.uv)geometry.setAttribute('uv',new G.Float32BufferAttribute(data.uv,2));
          geometry.computeVertexNormals();
          const color=P[key]?new G.Color(P[key]):new G.Color().setRGB(...kit.mats[key].kd).convertSRGBToLinear();
          batch(name+'-'+key,geometry,new G.MeshStandardMaterial({color,roughness:.72,side:G.DoubleSide}),matrices);
        }
      }
    }
    async function props(){
      await script('props');if(!active())return;
      const source=window.__QC_PROPS;
      for(const name of new Set(cfg.props.map(v=>v.prop))){
        if(!active())return;
        const p=source?.[name];if(!p)continue;
        try{
          const {geo,mat}=await parse(p);
          if(!active()){
            geo.dispose();for(const v of new Set(Object.values(mat)))if(v?.isTexture)v.dispose();mat.dispose();return;
          }
          const transforms=[];
          for(const item of cfg.props.filter(v=>v.prop===name)){
            const scale=item.height/(p.max[1]-p.min[1]);
            const local=new G.Matrix4().makeScale(scale,scale,scale).multiply(new G.Matrix4().makeTranslation(
              -(p.min[0]+p.max[0])/2,-p.min[1],-(p.min[2]+p.max[2])/2));
            for(const m of positions(item))transforms.push(m.multiply(local));
          }
          batch(name,geo,mat,transforms);
        }catch(e){console.warn('Skipped venue prop',name,e);}
      }
    }
    await Promise.all([garages(),props()]);return active()?group:null;
  }
  window.GPVenue={load,dispose,clearing};
})();
