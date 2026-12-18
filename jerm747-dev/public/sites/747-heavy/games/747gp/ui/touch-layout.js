// Geometry in CSS pixels. Store only user edits as percentages so the default
// pair stays together when browser bars disappear or the screen rotates.
// 2026-12-17: pedals sit 6px apart (slide gas <-> brake), a slim e-brake lever rides on the far side of the
// brake with REV on top of it, and the steering stick is ~12% bigger for finer steering.
// 2026-12-18 pedal cluster: brake + gas sit 2px apart, with an E-BRAKE bar across the top of both (reach it
// at speed with the same thumb) and another across the bottom. REV is a small pad on the low, outer side of
// the brake. The steering circle is ~10% bigger again. pos('ebtop' | 'ebrake') also returns w / h, because
// the bars stretch over whatever the pedals cover (both side by side, a stack, or the brake alone when the
// pedals were placed apart).
function gpTouchLayout(W,H,t={},orientation=W>=H?'landscape':'portrait'){
  const short=Math.min(W,H), scale=(t.size||100)/100, stack=t.pedals==='stack';
  const scaled=(low,f,high)=>Math.min(high,Math.max(low,short*f))*scale;
  const gap=2, vgap=4, edge=14;
  const w=stack?Math.max(52,.21*short*scale):Math.min(W*.21,Math.max(52,scaled(60,.175,104)));
  const h0=stack?Math.max(52,.11*short*scale):Math.min(H*.5,Math.max(80,scaled(120,.39,280)));
  const ebH=Math.max(30,Math.round(Math.min(56,(stack?.42:.2)*h0)));
  // the two bars need room: side-by-side pedals give a little height back so the cluster still fits
  const h=stack?h0:Math.max(80,Math.min(h0,H-2*edge-2*(ebH+vgap)-24));
  const pairW=stack?w:2*w+gap, pairH=stack?2*h+gap:h;
  const rev=[Math.max(40,Math.round(w*.55)),Math.max(40,Math.round(Math.min(w*.55,h*.42)))];
  const eb=[pairW,ebH];
  const room=W-2*edge-pairW-(rev[0]+gap+4)-10;
  const j=Math.min(room,Math.max(76,scaled(144,.54,308)));
  const cam=Math.max(46,.11*short*scale);
  const steer=t.steering==='slide'?[.34*short*scale,Math.max(46,.08*short*scale)]:[j,j];
  const sizes={gas:[w,h],brake:[w,h],steer,cam:[cam,cam],ebrake:eb,ebtop:eb,rev};
  const pedalInset=pairW+rev[0]+gap>W/2-40?52:edge;
  const steerInset=steer[0]>W/2-40?52:24;
  const below=ebH+vgap;   // the bottom bar sits under the pedals
  const defaults={
    steer:[edge+steer[0]/2,H-steerInset-steer[1]/2],
    gas:[W-edge-w/2,H-pedalInset-below-h/2-(stack?h+gap:0)],
    brake:[W-edge-w/2-(stack?0:w+gap),H-pedalInset-below-h/2],
    cam:[edge+cam/2,H*.46]
  };
  const fit=(p,span,extent)=>Math.max(extent/2,Math.min(span-extent/2,p))*100/span;
  function raw(id){
    const saved=t.layout?.[orientation]?.[id];
    const [x,y]=defaults[id], [a,b]=sizes[id];
    const r=saved?.r||0, angle=r*Math.PI/180;
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    const width=a*c+b*s,height=a*s+b*c;
    const cx=fit(saved?.x!=null?saved.x*W/100:x,W,width);
    const cy=fit(saved?.y!=null?saved.y*H/100:y,H,height);
    const overPause=Math.abs(cx*W/100-W/2)<width/2+26;
    return {x:cx,y:overPause?Math.min(cy,100*(H-52-height/2)/H):cy,r};
  }
  // Side-by-side pedals that were dragged a little apart are pulled back to the 2px gap, so a thumb can
  // still slide straight from gas to brake. Pedals split on purpose (far apart, turned or stacked) stay put.
  function pedal(id){
    const p=raw(id);
    if(stack||id!=='brake')return p;
    const g=raw('gas');
    if(p.r||g.r)return p;
    const dx=(p.x-g.x)*W/100, dy=Math.abs(p.y-g.y)*H/100, apart=Math.abs(dx)-w;
    if(dy>h*.5||apart<=gap||apart>w*1.5)return p;
    return {...p,x:fit(g.x*W/100+Math.sign(dx||-1)*(w+gap),W,w)};
  }
  // the box the e-brake bars cover: both pedals when they sit together, else the brake alone
  function cover(){
    const b=pedal('brake'), g=raw('gas');
    const bx=b.x*W/100, by=b.y*H/100, gx=g.x*W/100, gy=g.y*H/100;
    const box=(x,y)=>({l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2});
    const B=box(bx,by), G=box(gx,gy);
    const together=!b.r&&!g.r&&(
      (Math.abs(by-gy)<h*.5&&Math.abs(Math.abs(bx-gx)-w)<w*.5)||      // side by side
      (Math.abs(bx-gx)<w*.5&&Math.abs(Math.abs(by-gy)-h)<h*.5));      // stacked
    const U=together?{l:Math.min(B.l,G.l),r:Math.max(B.r,G.r),t:Math.min(B.t,G.t),b:Math.max(B.b,G.b)}:B;
    return {U,B,side:bx<=gx?-1:1};
  }
  function pos(id){
    if(id!=='ebrake'&&id!=='ebtop'&&id!=='rev')return id==='brake'?pedal('brake'):raw(id);
    const {U,B,side}=cover();
    if(id==='rev'){
      // low, outer side of the brake: bottoms level with the brake
      const rx=side<0?B.l-gap-4-rev[0]/2:B.r+gap+4+rev[0]/2;
      const ry=B.b-rev[1]/2;
      return {x:fit(rx,W,rev[0]),y:fit(ry,H,rev[1]),r:0,w:rev[0],h:rev[1]};
    }
    const bw=U.r-U.l, cx=(U.l+U.r)/2;
    const cy=id==='ebtop'?U.t-vgap-ebH/2:U.b+vgap+ebH/2;
    return {x:fit(cx,W,bw),y:fit(cy,H,ebH),r:0,w:bw,h:ebH};
  }
  return {sizes,pos};
}
