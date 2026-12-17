// Geometry in CSS pixels. Store only user edits as percentages so the default
// pair stays together when browser bars disappear or the screen rotates.
// 2026-12-17: pedals sit 6px apart (slide gas <-> brake), a slim e-brake lever rides on the far side of the
// brake with REV on top of it, and the steering stick is ~12% bigger for finer steering.
function gpTouchLayout(W,H,t={},orientation=W>=H?'landscape':'portrait'){
  const short=Math.min(W,H), scale=(t.size||100)/100, stack=t.pedals==='stack';
  const scaled=(low,f,high)=>Math.min(high,Math.max(low,short*f))*scale;
  const gap=6, edge=14;
  const w=stack?Math.max(52,.21*short*scale):Math.min(W*.21,Math.max(52,scaled(60,.175,104)));
  const h=stack?Math.max(52,.11*short*scale):Math.min(H*.5,Math.max(80,scaled(120,.39,280)));
  const eb=[Math.max(34,Math.round(w*.55)),Math.max(56,Math.round((stack?2*h+gap:h)*.6))];
  const rev=[eb[0],Math.max(34,Math.round(eb[0]*.9))];
  const room=W-2*edge-(stack?w:2*w+gap)-(eb[0]+gap)-10;
  const j=Math.min(room,Math.max(70,scaled(130,.49,280)));
  const cam=Math.max(46,.11*short*scale);
  const steer=t.steering==='slide'?[.34*short*scale,Math.max(46,.08*short*scale)]:[j,j];
  const sizes={gas:[w,h],brake:[w,h],steer,cam:[cam,cam],ebrake:eb,rev};
  const pedalInset=(stack?w:2*w+gap)+eb[0]+gap>W/2-40?52:edge;
  const steerInset=steer[0]>W/2-40?52:24;
  const defaults={
    steer:[edge+steer[0]/2,H-steerInset-steer[1]/2],
    gas:[W-edge-w/2,H-pedalInset-h/2-(stack?h+gap:0)],
    brake:[W-edge-w/2-(stack?0:w+gap),H-pedalInset-h/2],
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
  // Side-by-side pedals that were dragged a little apart are pulled back to the 6px gap, so a thumb can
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
  function pos(id){
    if(id!=='ebrake'&&id!=='rev')return id==='brake'?pedal('brake'):raw(id);
    // e-brake lever: on the side of the brake away from the gas, bottoms level with the brake
    const b=pedal('brake'), g=raw('gas'), side=b.x<=g.x?-1:1;
    const bx=b.x*W/100, by=b.y*H/100;
    const ex=Math.max(eb[0]/2+2,Math.min(W-eb[0]/2-2,bx+side*(w/2+gap+eb[0]/2)));
    const ey=Math.min(H-eb[1]/2-2,by+h/2-eb[1]/2);
    if(id==='ebrake')return {x:ex*100/W,y:ey*100/H,r:0};
    return {x:ex*100/W,y:Math.max(rev[1]/2,ey-eb[1]/2-gap-rev[1]/2)*100/H,r:0};
  }
  return {sizes,pos};
}
