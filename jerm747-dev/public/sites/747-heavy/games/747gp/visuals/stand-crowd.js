// One two-frame atlas per page. Seed and consume the same sequence in both poses.
window.GPStandCrowd={
  texture(canvasTex){
    const map=canvasTex(1024,256,c=>{
      for(let frame=0;frame<2;frame++){
        let n=747;
        const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
        for(let r=0;r<4;r++)for(let j=0;j<10;j++){
          const shirt=['#15294b','#f8be28','#e44940','#e9ebec','#279990','#315381'][Math.floor(rand()*6)];
          const skin=['#9c6245','#e4a987','#683e2e','#cf8961'][Math.floor(rand()*4)];
          const cheer=rand()<.42,cap=rand()<.55,lean=rand()*4-2;
          if(rand()<.1)continue;
          c.save();c.translate(frame*512+26+j*51,63+r*64);
          const oval=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();};
          c.lineCap='round';
          for(const sign of [-1,1]){
            const y=frame&&cheer?-56:-8;
            c.strokeStyle=skin;c.lineWidth=6;c.beginPath();c.moveTo(sign*11,-22);c.lineTo(sign*19,y);c.stroke();
            oval(sign*19,y,3.7,4,skin);
            oval(sign*12,-24,5,7,shirt);
          }
          oval(0,-16,13,18,shirt);oval(0,-6,14,6,'#202633');
          oval(lean,-39,9,11,skin);oval(lean,-47,10,5,cap?shirt:'#302321');
          if(cap){c.fillStyle=shirt;c.fillRect(lean-9,-46,22,3);}
          c.fillStyle='#151a23';c.fillRect(lean-6,-41,12,3);
          c.fillStyle='#ffffff99';c.fillRect(-4,-26,8,3);c.restore();
        }
      }
    });
    map.repeat.x=.5;
    // Painted Queen City atlas (QC-C01, same layout: idle left, cheering right). The canvas stays as the fallback.
    const img=new Image();img.onload=()=>{map.image=img;map.needsUpdate=true;};img.src='venues/charlotte/cards/crowd.webp?v=1';
    return map;
  },
  place(G,group,canvasTex,kitMatrix,start){
    const map=this.texture(canvasTex);
    const mesh=new G.InstancedMesh(new G.PlaneGeometry(1,1),
      new G.MeshBasicMaterial({map,alphaTest:.5,side:G.DoubleSide}),28*3*3);
    let i=0;
    for(let bay=0;bay<28;bay++){
      const base=kitMatrix(start+bay*18,1,13.5,18,0);
      for(let row=0;row<3;row++)for(let section=0;section<3;section++){
        const m=new G.Matrix4().makeTranslation(3+section*6,1.43+row*1.28,1.85+row*2.84);
        m.multiply(new G.Matrix4().makeRotationX(Math.atan2(.71,.32)));
        m.scale(new G.Vector3(6,3.12,1));mesh.setMatrixAt(i++,m.premultiply(base));
      }
    }
    mesh.name='Queen City spectators';mesh.frustumCulled=false;group.add(mesh);return map;
  }
};
