/* 747 GP chassis 0.1.0 (2026-12-15): springs, dampers, load transfer and tyre grip.
   A free-body model of the sprung body on its corners, small enough for phones:
   - The body has three motions: heave (up/down), pitch (nose up/down) and roll (side to side).
   - Each corner is a linear spring F = -k·x plus a damper F = -c·v, with a progressive bump stop near the end of travel.
   - Braking, accelerating and cornering push on the centre of gravity at its height h (m·a·h). The springs resist,
     so the load moves between the tyres through the springs, with real overshoot and settling.
   - Each tyre's grip is μ(load) × surface μ × load. μ falls a little as load rises (load sensitivity), so
     moving load across an axle costs that axle grip: a stiffer axle (it takes more of the roll load) grips less.
   - Surfaces carry their own friction, rolling resistance, soft-ground drag and roughness (bumps, kerb ribs).
   Spring and damper tuning is per axle on a 0..1 slider: springs map to the corner's natural frequency,
   dampers to the damping ratio, so the same tune means the same feel on a 1,450 kg car or a 2,600 kg truck.
   Built for cars and trucks now. Motorcycles (two contact patches, lean instead of roll) plug in later through
   the same corner list; compounds, pressures and wet are reserved hooks (dry only today). */
(function(){
'use strict';
const G=9.81, RHO=1.225, TAU=Math.PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;

// ---- surfaces: μ multiplies the tyre's own μ; crr = rolling resistance (× load); plough = soft-ground drag per m/s;
// wave = long undulations the body rides over; lift = how far the surface sits above the road (kerbs are raised);
// rumble = short bumps (kerb ribs, turf clods): they shake the car, shave grip and soak up speed.
const SURFACES={
  asphalt:{id:'asphalt',label:'ASPHALT',mu:1.00,crr:0.013,plough:0,    wave:{amp:0.003,len:16},lift:0,     rumble:0},
  kerb:   {id:'kerb',   label:'KERB',   mu:0.86,crr:0.016,plough:0,    wave:{amp:0.004,len:2.4},lift:0.015,rumble:1.0},
  grass:  {id:'grass',  label:'GRASS',  mu:0.52,crr:0.20, plough:0.045,wave:{amp:0.020,len:3.4},lift:0,     rumble:0.4},
};
// Reserved: track condition. wet 0..1 will scale surface μ by (1 - wetLoss·wet); dry today.
const COND={wet:0,wetLoss:0.18};

// ---- vehicles. Axle z is metres forward of the model origin; frontShare = static weight on the front axle (engine placement).
const VEHICLES={
  'model-e':{kind:'car',name:'Cinder Wyvern Model E',mass:1450,frontShare:0.42,cgH:0.42,
    axles:{front:{z:1.175,track:1.564,travel:0.055},rear:{z:-1.36,track:1.615,travel:0.06}},
    drive:0.30,            // share of drive torque to the front axle
    brakeBias:0.60,        // share of brake force to the front axle
    aero:{ClA:2.25,front:0.45},
    // Model E tyres (C04): 320 mm fronts, 380 mm rears. Wider rears = less load sensitivity.
    tires:{front:{width:0.32,radius:0.334,mu:1.62,slide:0.80,loadSens:0.11,compound:'track',pressure:null},
           rear:{width:0.38,radius:0.34, mu:1.62,slide:0.80,loadSens:0.085,compound:'track',pressure:null}}},
  // Not used yet: a body-on-frame truck, to check the same tune covers heavier, taller vehicles.
  'truck':{kind:'truck',name:'Trail truck',mass:2600,frontShare:0.57,cgH:0.85,
    axles:{front:{z:1.75,track:1.72,travel:0.11},rear:{z:-1.75,track:1.72,travel:0.13}},
    drive:0.5,brakeBias:0.66,aero:{ClA:0,front:0.5},
    tires:{front:{width:0.28,radius:0.42,mu:1.0,slide:0.75,loadSens:0.08,compound:'all-terrain',pressure:null},
           rear:{width:0.28,radius:0.42,mu:1.0,slide:0.75,loadSens:0.08,compound:'all-terrain',pressure:null}}},
};

// ---- tune: 0 = soft, 1 = hard. Presets set all four sliders.
const SPRING_HZ=[1.4,3.6], DAMP_ZETA=[0.18,0.85];
const PRESETS={soft:{fs:0.15,rs:0.15,fd:0.2,rd:0.2},medium:{fs:0.5,rs:0.5,fd:0.45,rd:0.45},hard:{fs:0.88,rs:0.88,fd:0.8,rd:0.8}};
const springHz=t=>SPRING_HZ[0]*Math.pow(SPRING_HZ[1]/SPRING_HZ[0],clamp(t,0,1));
const dampZeta=t=>lerp(DAMP_ZETA[0],DAMP_ZETA[1],clamp(t,0,1));

function create(def,tune){
  const m=def.mass,F=def.axles.front,R=def.axles.rear,L=F.z-R.z;
  const b=def.frontShare*L, a=L-b;                  // a: CG to front axle, b: CG to rear axle
  const zcg=F.z-a, h=def.cgH;
  const Iy=0.9*m*(L/2)*(L/2), trackAvg=(F.track+R.track)/2, Ix=m*Math.pow(0.38*trackAvg,2);
  const corners=[];
  for(const [axle,A,share] of [['front',F,b/L],['rear',R,a/L]])
    for(const side of [-1,1]){   // side: -1 left, +1 right
      const stat=m*G*share/2;
      corners.push({axle,front:axle==='front',side,name:(axle==='front'?'F':'R')+(side<0?'L':'R'),
        l:A.z-zcg,y:side*A.track/2,travel:A.travel,tire:def.tires[axle],
        static:stat,ms:stat/G,k:0,c:0,comp:0,F:0,Fz:stat,aero:0,cap:0,mu:0,
        surf:SURFACES.asphalt,road:0,roadV:0,roadLP:0,lock:false,spin:false});
    }
  const S={z:0,vz:0,th:0,vth:0,ph:0,vph:0};
  const ch={def,corners,S,m,L,a,b,zcg,h,Iy,Ix,tune:{},
    out:{latMax:0,ax:0,balance:0,frontLimited:false,lockF:false,lockR:false,spin:false,rumble:0,drag:0,surface:'asphalt',pitchDeg:0,rollDeg:0},
    setTune, settle, step, grip, longitudinal, surfaceDrag, pose, describe, steadyLat};
  setTune(tune||PRESETS.medium);
  settle();
  return ch;

  function setTune(t){
    Object.assign(ch.tune,t);
    for(const c of corners){
      const f=springHz(c.front?ch.tune.fs:ch.tune.rs),z=dampZeta(c.front?ch.tune.fd:ch.tune.rd);
      c.hz=f;c.zeta=z;c.k=c.ms*Math.pow(TAU*f,2);c.c=2*z*Math.sqrt(c.k*c.ms);
    }
  }
  // Steady-state cornering limit (m/s²) on clean asphalt at speed v: aero load plus the roll load transfer each axle takes
  // (split by its roll stiffness), through each tyre's load-sensitive μ. Used for the "suggested speed" boards.
  function steadyLat(v){
    const qv=0.5*RHO*(def.aero.ClA||0)*v*v, kF=corners[0].k*F.track*F.track, kR=corners[2].k*R.track*R.track, rF=kF/(kF+kR);
    let ay=12;
    for(let it=0;it<6;it++){
      const dM=m*ay*h, dF=dM*rF/F.track, dR=dM*(1-rF)/R.track;
      const cap=(c,dz)=>{const save=c.Fz;c.Fz=c.static+(c.front?qv*def.aero.front:qv*(1-def.aero.front))/2+dz;const x=tyreMu(c)*c.Fz;c.Fz=save;return x;};
      const capF=cap(corners[0],-dF)+cap(corners[1],dF), capR=cap(corners[2],-dR)+cap(corners[3],dR);
      ay=Math.min(capF*L/(m*b),capR*L/(m*a));
    }
    return ay;
  }
  function describe(){   // readable numbers for the settings panel
    const fc=corners[0],rc=corners[2];
    return {front:{nmm:fc.k/1000,hz:fc.hz,zeta:fc.zeta},rear:{nmm:rc.k/1000,hz:rc.hz,zeta:rc.zeta}};
  }
  function settle(){Object.assign(S,{z:0,vz:0,th:0,vth:0,ph:0,vph:0});for(const c of corners){c.comp=0;c.F=0;c.Fz=c.static;c.roadLP=0;c.road=0;c.roadV=0;}}

  // Surface + road height under each tyre. surfAt(cornerS, cornerD) returns a SURFACES entry.
  function sampleRoad(dt,v,sAt,surfAt,dist){
    let rumble=0;
    for(const c of corners){
      const s=sAt(c),surf=surfAt(c);c.surf=surf;
      const w=surf.wave,ph=TAU*s/w.len+(c.side>0?1.7:0)+(c.front?0:0.6);
      let z=surf.lift+w.amp*(0.6*Math.sin(ph)+0.4*Math.sin(2.31*ph+1.1));
      // rumble: short bumps faster than the body can follow; the tyre and hub filter them (≈10 Hz low-pass below)
      if(surf.rumble>0&&v>0.5)z+=surf.rumble*0.006*(Math.random()*2-1)*Math.min(1,v/15);
      const k=1-Math.exp(-dt*TAU*10),prev=c.roadLP;c.roadLP+=(z-c.roadLP)*k;
      c.roadV=(c.roadLP-prev)/dt;c.road=c.roadLP;
      rumble+=surf.rumble*Math.min(1,v/20)/corners.length;
    }
    ch.out.rumble=rumble;
  }

  // ax: forward acceleration (m/s²), ay: lateral (+ = turning right), v: speed. Integrates the body one step.
  function step(dt,ax,ay,v,sAt,surfAt){
    if(sAt)sampleRoad(dt,v,sAt,surfAt);
    const qv=0.5*RHO*(def.aero.ClA||0)*v*v, aeroF=qv*def.aero.front, aeroR=qv*(1-def.aero.front);
    let Fsum=0,Mth=0,Mph=0;
    for(const c of corners){
      const disp=S.z+S.th*c.l+S.ph*c.y, vel=S.vz+S.vth*c.l+S.vph*c.y;
      const comp=c.road-disp, compV=c.roadV-vel;
      let f=c.k*comp+c.c*compV;
      const over=Math.abs(comp)-c.travel;                         // bump stop / droop limit: stiff and progressive
      if(over>0)f+=Math.sign(comp)*c.k*(6*over+400*over*over);
      c.aero=(c.front?aeroF:aeroR)/2;
      f=Math.max(f,-(c.static));                                    // a tyre can't pull the body down once it lifts
      c.comp=comp;c.F=f;c.Fz=Math.max(0,c.static+f);
      Fsum+=f;Mth+=f*c.l;Mph+=f*c.y;
    }
    // free body: springs + aero + inertia at the CG
    const az=(Fsum-(aeroF+aeroR))/m;
    const ath=(Mth-aeroF*a+aeroR*b+m*ax*h)/Iy;      // + = nose up; braking (ax<0) pitches the nose down
    const aph=(Mph+m*ay*h)/Ix;                       // + = right side up; a right turn (ay>0) rolls the body onto its left
    S.vz+=az*dt;S.vth+=ath*dt;S.vph+=aph*dt;
    S.z+=S.vz*dt;S.th+=S.vth*dt;S.ph+=S.vph*dt;
    ch.out.pitchDeg=S.th*180/Math.PI;ch.out.rollDeg=S.ph*180/Math.PI;
    return S;
  }

  // Peak friction force each tyre can give right now (N), from its spring load.
  function tyreMu(c){
    const t=c.tire,ref=c.static*(t.width/0.32);                    // wider tyre: same load is a smaller share of its capacity
    const sens=1-t.loadSens*(c.Fz/ref-1);
    return t.mu*clamp(sens,0.7,1.2);
  }
  function grip(v){
    let rough=0;
    for(const c of corners){
      const surfMu=c.surf.mu*(1-COND.wetLoss*COND.wet);
      const shake=1-0.10*c.surf.rumble*Math.min(1,v/25);           // bumps unload the tyre for moments at a time
      c.mu=tyreMu(c)*surfMu*shake;c.cap=c.mu*c.Fz;rough+=c.surf.rumble;
    }
    const capF=corners[0].cap+corners[1].cap, capR=corners[2].cap+corners[3].cap;
    return {capF,capR};
  }
  // Longitudinal: split drive and brake force by axle, limit each by its tyres, and return what is left for cornering.
  //   fDrive, fBrake: requested forces (N, both ≥ 0). abs: true = hold just under the limit; false = all four lock and slide.
  //   reserve: share of grip ABS / traction control keep back for steering (0..1).
  function longitudinal(v,fDrive,fBrake,abs,reserve){
    const {capF,capR}=grip(v);
    const LONG=1.12;                                                 // tyres give a little more grip straight than sideways
    const axle=(cap,drive,brake,tire,abs,reserve)=>{
      const lim=cap*LONG*(abs?Math.sqrt(1-reserve*reserve):1);
      let fx=drive-brake,lock=false,spin=false;
      if(brake>drive&&brake-drive>lim){if(abs)fx=-lim;else{fx=-cap*LONG*tire.slide;lock=true;}}
      else if(fx>lim){fx=lim;spin=true;}
      const used=Math.min(1,Math.abs(fx)/(cap*LONG||1));
      const latCap=lock?cap*0.15:cap*Math.sqrt(Math.max(0,1-used*used));
      return {fx,lock,spin,latCap};
    };
    // abs: true = ABS on all four; 'front' = e-brake style panic stop: fronts at the ABS limit, rears lock and slide.
    const absF=!!abs, absR=abs===true;
    const fA=axle(capF,fDrive*def.drive,fBrake*def.brakeBias,def.tires.front,absF,absF&&!absR?0:reserve),
          rA=axle(capR,fDrive*(1-def.drive),fBrake*(1-def.brakeBias),def.tires.rear,absR,reserve);
    // steady cornering: the front axle has to carry b/L of the lateral force, the rear a/L
    const ayF=fA.latCap*L/(m*b), ayR=rA.latCap*L/(m*a);
    const o=ch.out;
    o.latMax=Math.min(ayF,ayR);o.frontLimited=ayF<ayR;o.balance=(ayR-ayF)/Math.max(1,ayF+ayR);  // + = understeer
    o.ax=(fA.fx+rA.fx)/m;o.lockF=fA.lock;o.lockR=rA.lock;o.spin=fA.spin||rA.spin;
    return o;
  }
  // Resistance from the surface under each tyre (m/s², always slowing): rolling resistance on its load,
  // soft-ground plough, and energy the bumps soak up.
  function surfaceDrag(v){
    if(v<0.1)return 0;
    let f=0;
    for(const c of corners){const s=c.surf;f+=c.Fz*(s.crr+s.plough*v/G+0.0012*s.rumble*v);}
    const n={};let best=0,name='asphalt';for(const c of corners)n[c.surf.id]=(n[c.surf.id]||0)+1;
    for(const id in n)if(n[id]>best||(n[id]===best&&id!=='asphalt')){best=n[id];name=id;}
    ch.out.surface=name;
    return ch.out.drag=f/m;
  }
  // Body pose for a model whose origin sits at ground level between the axles:
  // {y: heave at the origin, pitch (+ nose up), roll (+ right side up)} and per-corner body travel for the wheels.
  function pose(){
    return {y:S.z+S.th*(0-zcg),pitch:S.th,roll:S.ph};
  }
}

window.GPChassis={create,SURFACES,VEHICLES,PRESETS,COND,springHz,dampZeta};
})();
