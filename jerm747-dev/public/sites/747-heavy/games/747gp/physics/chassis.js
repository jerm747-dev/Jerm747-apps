/* 747 GP chassis 0.2.0 (2026-12-15; 0.2: race surfaces, roster bodies, delivered-force shares for race.html): springs, dampers, load transfer and tyre grip.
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
  gravel: {id:'gravel', label:'GRAVEL', mu:0.45,crr:0.30, plough:0.11, wave:{amp:0.015,len:1.6},lift:0,     rumble:0.6},
  dirt:   {id:'dirt',   label:'DIRT',   mu:0.72,crr:0.04, plough:0.012,wave:{amp:0.018,len:5.0},lift:0,     rumble:0.25},
};
SURFACES.curb=SURFACES.kerb;   // race.html / GPContact.surface() spell it "curb"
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
  // Generic bodies for the race roster (race.html picks one per car by class and type, then sets the wheelbase).
  // realTop: the car's real top speed (m/s). The races run faster than life, so race.html maps speed by realTop/VMAX.
  'kart':{kind:'car',name:'Kart',arb:0,mass:165,frontShare:0.42,cgH:0.26,realTop:30,
    axles:{front:{z:0.48,track:1.05,travel:0.012},rear:{z:-0.62,track:1.15,travel:0.012}},
    drive:0,brakeBias:0.25,aero:{ClA:0,front:0.5},
    tires:{front:{width:0.13,radius:0.14,mu:1.35,slide:0.8,loadSens:0.12,compound:'kart',pressure:null},
           rear:{width:0.2,radius:0.14,mu:1.35,slide:0.8,loadSens:0.1,compound:'kart',pressure:null}}},
  'gt':{kind:'car',name:'GT coupe',mass:1480,frontShare:0.52,cgH:0.48,realTop:85,      // front engine
    axles:{front:{z:1.35,track:1.6,travel:0.06},rear:{z:-1.3,track:1.6,travel:0.065}},
    drive:0,brakeBias:0.64,aero:{ClA:0.8,front:0.45},
    tires:{front:{width:0.28,radius:0.34,mu:1.45,slide:0.8,loadSens:0.11,compound:'street',pressure:null},
           rear:{width:0.33,radius:0.35,mu:1.45,slide:0.8,loadSens:0.09,compound:'street',pressure:null}}},
  'f1':{kind:'car',name:'Open wheeler',mass:800,frontShare:0.45,cgH:0.30,realTop:100,
    axles:{front:{z:1.75,track:1.6,travel:0.03},rear:{z:-1.85,track:1.55,travel:0.035}},
    drive:0,brakeBias:0.57,aero:{ClA:4.2,front:0.45},
    tires:{front:{width:0.305,radius:0.36,mu:1.8,slide:0.8,loadSens:0.12,compound:'slick',pressure:null},
           rear:{width:0.405,radius:0.36,mu:1.8,slide:0.8,loadSens:0.1,compound:'slick',pressure:null}}},
  // Body-on-frame truck: heavier, taller, longer travel. The same 0..1 tune gives it the same feel.
  'truck':{kind:'truck',name:'Truck',arb:0.3,mass:2300,frontShare:0.56,cgH:0.75,realTop:60,
    axles:{front:{z:1.5,track:1.68,travel:0.10},rear:{z:-1.5,track:1.68,travel:0.12}},
    drive:0.4,brakeBias:0.66,aero:{ClA:0,front:0.5},
    tires:{front:{width:0.275,radius:0.4,mu:1.1,slide:0.75,loadSens:0.08,compound:'all-terrain',pressure:null},
           rear:{width:0.275,radius:0.4,mu:1.1,slide:0.75,loadSens:0.08,compound:'all-terrain',pressure:null}}},
  // Motorcycle: two contact patches on the centre line. The corner list keeps a tiny track so the maths stays the same;
  // race.html takes pitch and heave (dive, squat, wheelies later) and draws its own lean instead of roll.
  'bike':{kind:'bike',name:'Motorcycle',arb:0,mass:270,frontShare:0.5,cgH:0.6,realTop:85,maxPitch:0.08,
    axles:{front:{z:0.74,track:0.06,travel:0.12},rear:{z:-0.74,track:0.06,travel:0.13}},
    drive:0,brakeBias:0.7,aero:{ClA:0,front:0.5},
    tires:{front:{width:0.12,radius:0.3,mu:1.4,slide:0.8,loadSens:0.1,compound:'sport',pressure:null},
           rear:{width:0.19,radius:0.3,mu:1.4,slide:0.8,loadSens:0.08,compound:'sport',pressure:null}}},
};
VEHICLES['model-e'].realTop=121;
VEHICLES.hyper=VEHICLES['model-e'];
// A copy of a vehicle with its axles moved to fit a wheelbase (m), keeping the weight split.
function fitWheelbase(def,wb){
  const L=def.axles.front.z-def.axles.rear.z,k=wb/L,out=JSON.parse(JSON.stringify(def));
  out.axles.front.z*=k;out.axles.rear.z*=k;return out;
}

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
  const noRoll=def.kind==='bike';
  const ARB=def.arb!=null?def.arb:0.4;      // anti-roll bar rate as a share of the corner spring (roll stiffness ×(1+2·ARB))          // two in-line tyres: the rider leans the bike; no spring roll
  const ch={def,corners,S,m,L,a,b,zcg,h,Iy,Ix,tune:{},
    out:{latMax:0,ax:0,balance:0,frontLimited:false,lockF:false,lockR:false,spin:false,rumble:0,drag:0,surface:'asphalt',pitchDeg:0,rollDeg:0},
    setTune, settle, step, grip, longitudinal, surfaceDrag, pose, describe, steadyLat, baseDrag, refLong};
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
      const dM=noRoll?0:m*ay*h, dF=dM*rF/F.track, dR=dM*(1-rF)/R.track;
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
    for(const c of corners){const disp=S.z+S.th*c.l+S.ph*c.y;c.comp=c.road-disp;}
    for(let i=0;i<corners.length;i++){
      const c=corners[i],mate=corners[i^1];                         // corners come in axle pairs: 0/1 front, 2/3 rear
      const vel=S.vz+S.vth*c.l+S.vph*c.y;
      const comp=c.comp, compV=c.roadV-vel;
      let f=c.k*comp+c.c*compV+c.k*ARB*(comp-mate.comp);            // anti-roll bar: only resists one side moving against the other
      const over=Math.abs(comp)-c.travel;                         // bump stop / droop limit: stiff and progressive
      if(over>0)f+=Math.sign(comp)*c.k*8*over;                    // linear 9x rate: stiff, and stays stable at large dt
      c.aero=(c.front?aeroF:aeroR)/2;
      f=Math.max(f,-(c.static));                                    // a tyre can't pull the body down once it lifts
      c.F=f;c.Fz=Math.max(0,c.static+f);
      Fsum+=f;Mth+=f*c.l;Mph+=f*c.y;
    }
    // free body: springs + aero + inertia at the CG
    const az=(Fsum-(aeroF+aeroR))/m;
    const ath=(Mth-aeroF*a+aeroR*b+m*ax*h)/Iy;      // + = nose up; braking (ax<0) pitches the nose down
    const aph=(Mph+m*ay*h)/Ix;                       // + = right side up; a right turn (ay>0) rolls the body onto its left
    S.vz+=az*dt;S.vth+=ath*dt;if(!noRoll)S.vph+=aph*dt;
    S.z+=S.vz*dt;S.th+=S.vth*dt;S.ph+=S.vph*dt;
    // hard limits (a crash or a teleport can ask for anything): stop the body at ±10° / ±15 cm
    const lim=(k,vk,L)=>{if(Math.abs(S[k])>L){S[k]=Math.sign(S[k])*L;S[vk]=0;}};
    lim('th','vth',def.maxPitch||0.175);lim('ph','vph',0.175);lim('z','vz',0.15);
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
    // what share of the request the tyres delivered (1 = all of it): races scale their own tuned forces by these
    const fxB=Math.max(0,-(fA.fx+rA.fx)), fxD=Math.max(0,fA.fx+rA.fx);
    o.brakeShare=fBrake>fDrive?Math.min(1,fxB/Math.max(1,fBrake-fDrive)):1;
    o.driveShare=fDrive>fBrake?Math.min(1,fxD/Math.max(1,fDrive-fBrake)):1;
    return o;
  }
  // Resistance from the surface under each tyre (m/s², always slowing): rolling resistance on its load,
  // soft-ground plough, and energy the bumps soak up.
  // The same resistance with all four tyres on one surface (what the race's own tuning already includes for its base surface).
  // Straight-line braking grip (m/s²) with all four tyres on one surface, no load transfer: the "full pedal" reference.
  function refLong(v,surf){const qv=0.5*RHO*(def.aero.ClA||0)*v*v;return (G+qv/m)*def.tires.rear.mu*surf.mu*1.12;}
  function baseDrag(v,surf){
    if(v<0.1)return 0;
    const qv=0.5*RHO*(def.aero.ClA||0)*v*v;
    return (m*G+qv)*(surf.crr+surf.plough*v/G+0.0012*surf.rumble*v)/m;
  }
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

window.GPChassis={create,SURFACES,VEHICLES,PRESETS,COND,springHz,dampZeta,fitWheelbase};
})();
