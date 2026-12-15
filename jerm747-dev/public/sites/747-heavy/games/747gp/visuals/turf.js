// Shared by the Heavy race and Proving Straight. One opaque draw, no alpha cards.
// Ribbon positions are world coordinates, two vertices per station.
window.GPTurf = (() => {
  const profiles = {
    lawn:  { height: .089, variation: .19, wind: .25 },
    rough: { height: .165, variation: .42, wind: .42 }
  };
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function blades(T, count, spacing) {
    const pos = [], colors = [], indices = [], rng = random(747);
    for (let i = 0; i < count; i++) {
      // A stratified tuft with curved shoulders and a narrow, clipped tip.
      const angle = i * 2.39996, r = spacing * .56 * Math.sqrt((i + rng()) / count);
      const x = r * Math.cos(angle), z = r * Math.sin(angle);
      const a = rng() * 6.283, c = Math.cos(a), s = Math.sin(a);
      const width = .005 + .005 * rng(), h = .78 + .35 * rng();
      const lean = .012 + rng() * .031, lime = rng(), k = i * 6;
      for (const [y,w,bend,light] of [[0,1,0,.24],[.61,.8,.23,.76],[1,.24,1,1.19]]) {
        for (const side of [-1,1]) {
          pos.push(x + side*w*width*c - s*lean*bend, y*h*.09, z + side*w*width*s + c*lean*bend);
          colors.push((.086 + lime*.116 + y*.045)*light, (.29 + lime*.17)*light, (.042 + lime*.022)*light);
        }
      }
      for (const j of [k,k+2]) indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function create(T, parent, tint = [1,1,1]) {
    const mode = new URLSearchParams(location.search).get('grass');
    if (mode === 'off') return null;
    const light = mode === 'low' || (mode !== 'lush' && matchMedia('(pointer: coarse)').matches);
    const spacing = light ? .265 : .225, radius = light ? 20 : 28;
    const cap = light ? 2900 : 5600, strips = [];
    const mat = new T.MeshPhongMaterial({
      vertexColors:true, side:T.DoubleSide, specular:0x343922, shininess:18
    });
    mat.color.setRGB(...tint);
    const mesh = new T.InstancedMesh(blades(T, light ? 12 : 18, spacing), mat, cap);
    mesh.name = 'Living turf';
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // r128 allocates instance colors from the current count. Initialize before hiding.
    mesh.setColorAt(0, new T.Color());
    mesh.count = 0;
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    parent.add(mesh);

    function add(ribbon, start, end, profile, exclude) {
      strips.push({p:ribbon.geometry.attributes.position.array, start, end,
        cut:profiles[profile], exclude, cache:new Map()});
    }

    // Match the diagonal of the actual road mesh, including changes in banking.
    function plant(strip, j, id) {
      const {p,start,end,cut,exclude} = strip, plants = [];
      const rng = random(Math.imul(j+1, 7919) ^ Math.imul(id+1, 104729));
      const a = j*6, b = a+3, c = a+6, d = a+9;
      const rows = Math.max(1, Math.round(Math.hypot(p[c]-p[a],p[c+2]-p[a+2])/spacing));
      const cols = Math.max(1, Math.round(Math.abs(end-start)/spacing));
      for (let row=0; row<rows; row++) for (let col=0; col<cols; col++) {
        const u = (row+.21+rng()*.58)/rows, v = (col+.21+rng()*.58)/cols;
        const offset = start+(end-start)*v;
        if (exclude && exclude(j,u,offset)) continue;
        const upper = u+v>1, origin = upper?d:a, along = upper?b:c, across = upper?c:b;
        const point = axis => p[origin+axis]*Math.abs(1-u-v)
          + p[along+axis]*(upper?1-u:u) + p[across+axis]*(upper?1-v:v);
        const x=point(0), y=point(1), z=point(2);
        // Tangent plane lets every root follow the slope, even on ditch banks.
        const dx=p[along]-p[origin], dz=p[along+2]-p[origin+2], dy=p[along+1]-p[origin+1];
        const ex=p[across]-p[origin], ez=p[across+2]-p[origin+2], ey=p[across+1]-p[origin+1];
        const det=dx*ez-ex*dz;
        if (Math.abs(det)<1e-5) continue;
        const gx=(dy*ez-ey*dz)/det, gz=(dx*ey-ex*dy)/det;
        const angle = rng()*6.283, cs=Math.cos(angle), sn=Math.sin(angle);
        const stripe = Math.sin(offset*2.2);
        const phase = x*.68 + z*.43 + .48*Math.sin(z*1.35) + rng()*.28;
        const shade = .87 + .21*rng() + .075*stripe + .065*Math.sin(x*.87-z*.51);
        plants.push({x,y,z,cs,sn,sy:gx*cs+gz*sn,ty:gz*cs-gx*sn,phase,shade,
          h:cut.height*(1+(rng()-.5)*cut.variation), wind:cut.wind,
          range:radius*(.32+.68*Math.pow(rng(),2.7))});
      }
      return plants;
    }

    let near = [], lastX = Infinity, lastZ = Infinity, time = 0;
    function refresh(x,z) {
      near = [];
      lastX=x; lastZ=z;
      strips.forEach((strip,id) => {
        const {p,cache} = strip;
        for (let a=0,j=0; a+11<p.length; a+=6,j++) {
          const pad = radius+5;
          if (x < Math.min(p[a],p[a+3],p[a+6],p[a+9])-pad ||
              x > Math.max(p[a],p[a+3],p[a+6],p[a+9])+pad ||
              z < Math.min(p[a+2],p[a+5],p[a+8],p[a+11])-pad ||
              z > Math.max(p[a+2],p[a+5],p[a+8],p[a+11])+pad) {
            if (cache.has(j)) cache.delete(j);
            continue;
          }
          if (!cache.has(j)) cache.set(j,plant(strip,j,id));
          for (const t of cache.get(j)) {
            if ((t.x-x)**2+(t.z-z)**2 < (t.range+5)**2) near.push(t);
          }
        }
      });
    }
    const forward = new T.Vector3(), right = new T.Vector3();
    function update(camera,dt) {
      time += dt;
      const {x,y,z}=camera.position;
      if ((x-lastX)**2+(z-lastZ)**2>16) refresh(x,z);
      camera.getWorldDirection(forward);
      right.setFromMatrixColumn(camera.matrixWorld,0);
      const spread = 1/camera.projectionMatrix.elements[0];
      const m=mesh.instanceMatrix.array, rgb=mesh.instanceColor.array;
      let n=0;
      for (const t of near) {
        const dx=t.x-x, dz=t.z-z, dy=t.y-y;
        const depth=dx*forward.x+dz*forward.z+dy*forward.y;
        if (depth < -.4 || Math.abs(dx*right.x+dz*right.z+dy*right.y)>depth*spread+.65) continue;
        const distance=Math.sqrt(dx*dx+dz*dz+dy*dy);
        if (distance>=t.range) continue;
        const fade=Math.min(1,(t.range-distance)/3.5);
        const wave=Math.sin(t.phase-time*2.25), ripple=Math.sin(t.phase*2.7+time*3.1);
        const h=t.h*fade/.09, gust=t.wind*(.4+.72*wave+.22*ripple);
        const i=n*16, k=n*3;
        m[i]=t.cs; m[i+1]=t.sy; m[i+2]=t.sn;
        m[i+4]=h*gust; m[i+5]=h; m[i+6]=h*t.wind*(.36*ripple+.24*wave);
        m[i+8]=-t.sn; m[i+9]=t.ty; m[i+10]=t.cs;
        m[i+12]=t.x; m[i+13]=t.y-.007; m[i+14]=t.z; m[i+15]=1;
        const l=t.shade*(1+.095*wave);
        rgb[k]=l; rgb[k+1]=l; rgb[k+2]=l;
        if (++n===cap) break;
        // Cross-fill close gaps with a shorter tuft rotated 90 degrees.
        const fill = Math.min(1, ((light ? 4 : 6)-distance)/2);
        if (fill>0) {
          const j=i+16;
          m[j]=-t.sn; m[j+1]=t.ty; m[j+2]=t.cs;
          m[j+4]=h*gust*fill; m[j+5]=h*.88*fill; m[j+6]=m[i+6]*fill;
          m[j+8]=-t.cs; m[j+9]=-t.sy; m[j+10]=-t.sn;
          m[j+12]=t.x+.052*t.cs; m[j+13]=t.y-.007+.052*t.sy;
          m[j+14]=t.z+.052*t.sn; m[j+15]=1;
          rgb[k+3]=rgb[k+4]=rgb[k+5]=l*.93;
          if (++n===cap) break;
        }
      }
      mesh.count=n;
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
    function dispose() {
      parent.remove(mesh);
      mesh.dispose?.(); mesh.geometry.dispose(); mat.dispose();
    }
    return {add,update,dispose};
  }
  return {create};
})();
