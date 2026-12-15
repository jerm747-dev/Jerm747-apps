// Queen City Motor Speedway. Draw from outlines so the mark is identical
// before fonts load, on the handheld, and in both race renderers.
window.GPSpeedwaySign=(()=>{
  const ink='#091324',white='#fffaf0',gold='#ffbd39',red='#f33832';
  // 100-unit capitals. Counters use the even-odd fill rule.
  const bowl='M0 20L20 0H80L100 20V80L80 100H20L0 80Z M30 26V74H70V26Z';
  const glyph={
    Q:bowl,
    U:'M0 0H30V74H70V0H100V80L80 100H20L0 80Z',
    E:'M0 0H100V24H30V38H91V61H30V76H100V100H0Z',
    N:'M0 100V0H30L71 53V0H100V100H71L29 47V100Z',
    C:'M0 20L20 0H100V26H30V74H100V100H20L0 80Z',
    I:'M0 0H32V100H0Z',T:'M0 0H100V27H65V100H35V27H0Z',
    Y:'M0 0H34L50 34L67 0H101L65 62V100H35V62Z',
    M:'M0 100V0H29L50 38L71 0H100V100H74V46L50 85L26 46V100Z',
    O:bowl,R:'M0 100V0H83L100 17V52L81 66L105 100H71L49 68H29V100Z M29 24V45H70V24Z',
    S:'M0 16L16 0H100V24H29V38H83L100 54V84L84 100H0V76H71V62H17L0 46Z',
    P:'M0 100V0H83L100 17V55L83 72H29V100Z M29 24V48H70V24Z',
    D:'M0 100V0H78L100 22V78L78 100Z M30 26V74H70V26Z',
    W:'M0 0H26V54L50 18L74 54V0H100V100H73L50 65L27 100H0Z',
    A:'M0 100L33 0H68L102 100H71L66 82H35L30 100Z M41 60H60L50 26Z'
  };
  function type(c,label,x,y,w,h,gap,color){
    const advance=k=>k==='I'?32:k===' '?40:100;
    const units=[...label].reduce((n,k)=>n+advance(k)+gap,-gap);
    c.save();c.translate(x+.19*h,y);c.transform(w/units,0,-.19*h/100,h/100,0,0);
    c.fillStyle=color;
    for(const k of label){
      if(k!==' '){
        c.fill(new Path2D(glyph[k]),'evenodd');
        if(k==='Q')c.fill(new Path2D('M43 58H72L114 109H83Z'));
      }
      c.translate(advance(k)+gap,0);
    }
    c.restore();
  }
  function crest(c,x,y,size){
    c.save();c.translate(x,y);c.scale(size/400,size/400);
    c.fillStyle=gold;
    c.fill(new Path2D('M8 69L114 146L216 8L273 139L398 52L327 208Q193 178 61 232Z'));
    // A curved checkered flag forms the band of the crown.
    const point=(u,v)=>[65+257*u+v*(17-54*u),249-22*u-108*u*(1-u)+v*124];
    c.fillStyle=white;
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)if((i+j)%2===0){
      c.beginPath();
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]])c.lineTo(...point((i+a)/6,(j+b)/3));
      c.fill();
    }
    c.restore();
  }
  function draw(c,w,h){
    const wide=w/h>6,wall=w/h>12;
    const width=wall?7680:wide?4352:2048;
    c.save();c.scale(w/width,h/512);
    const bg=c.createLinearGradient(0,0,0,512);
    bg.addColorStop(0,'#1c3047');bg.addColorStop(.6,ink);bg.addColorStop(1,'#050a12');
    c.fillStyle=bg;c.fillRect(0,0,width,512);
    c.fillStyle=gold;c.fillRect(0,0,width,10);c.fillRect(0,502,width,10);
    crest(c,wide?94:45,54,420);
    if(wide){
      const end=width-450;
      type(c,'QUEEN CITY',570,wall?101:124,(end-570)*.46,wall?295:254,10,white);
      type(c,'MOTOR SPEEDWAY',570+(end-570)*.50,wall?130:153,(end-570)*.49,wall?245:203,12,gold);
    }else{
      type(c,'QUEEN CITY',500,95,1288,183,10,white);
      type(c,'MOTOR SPEEDWAY',501,342,1284,78,31,gold);
    }
    c.fillStyle=red;
    for(let i=0;i<3;i++){
      const x=width-(wide?302:133)+i*(wide?94:43);
      c.beginPath();c.moveTo(x,10);c.lineTo(x+(wide?68:30),10);
      c.lineTo(x+(wide?68:30)-94,502);c.lineTo(x-94,502);c.fill();
    }
    c.restore();
  }
  return {draw};
})();
