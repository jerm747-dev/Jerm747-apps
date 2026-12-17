// Geometry in CSS pixels. Store only user edits as percentages so the default
// pair stays together when browser bars disappear or the screen rotates.
function gpTouchLayout(W,H,t={},orientation=W>=H?'landscape':'portrait'){
  const short=Math.min(W,H), scale=(t.size||100)/100, stack=t.pedals==='stack';
  const scaled=(low,f,high)=>Math.min(high,Math.max(low,short*f))*scale;
  const gap=8, edge=14;
  const w=stack?Math.max(52,.21*short*scale):Math.min(W*.21,Math.max(52,scaled(60,.175,104)));
  const h=stack?Math.max(52,.11*short*scale):Math.min(H*.5,Math.max(80,scaled(120,.39,280)));
  const room=W-2*edge-(stack?w:2*w+gap)-10;
  const j=Math.min(room,Math.max(70,scaled(130,.44,250)));
  const cam=Math.max(46,.11*short*scale);
  const steer=t.steering==='slide'?[.34*short*scale,Math.max(46,.08*short*scale)]:[j,j];
  const sizes={gas:[w,h],brake:[w,h],steer,cam:[cam,cam]};
  const defaults={
    steer:[edge+steer[0]/2,H-24-steer[1]/2],
    gas:[W-edge-w/2,H-edge-h/2-(stack?h+gap:0)],
    brake:[W-edge-w/2-(stack?0:w+gap),H-edge-h/2],
    cam:[edge+cam/2,H*.46]
  };
  function pos(id){
    const saved=t.layout?.[orientation]?.[id];
    const [x,y]=defaults[id], [a,b]=sizes[id];
    const r=saved?.r||0, angle=r*Math.PI/180;
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    const fit=(p,span,extent)=>Math.max(extent/2,Math.min(span-extent/2,p))*100/span;
    return {x:fit(saved?.x!=null?saved.x*W/100:x,W,a*c+b*s),
            y:fit(saved?.y!=null?saved.y*H/100:y,H,a*s+b*c),r};
  }
  return {sizes,pos};
}
