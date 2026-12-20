const hues=["#b99aff","#ffb266","#57e6c6","#ff82b4","#67b9ff","#f8d26a","#a7ed73","#ff8175"];
export function drawPerspective(ctx,g,players,w,h) {
  const count=players.length;
  if(!count) return;
  const cols=count===1?1:count<=4?2:count<=9?3:4, rows=Math.ceil(count/cols);
  const tw=w/cols, th=h/rows;
  players.forEach((me,i)=>{
    const ox=i%cols*tw, oy=Math.floor(i/cols)*th;
    ctx.save();ctx.translate(ox,oy);ctx.beginPath();ctx.rect(0,0,tw,th);ctx.clip();
    const sky=ctx.createLinearGradient(0,0,0,th);
    sky.addColorStop(0,"#171437");sky.addColorStop(.38,"#50438b");sky.addColorStop(.39,"#292653");sky.addColorStop(1,"#171735");
    ctx.fillStyle=sky;ctx.fillRect(0,0,tw,th);
    for(let k=0;k<36;k++){ctx.fillStyle="#e0d4ff99";ctx.fillRect((k*67+23)%Math.ceil(tw),(k*31+7)%(th*.35),1.5,1.5);}
    let dx=500-me.x,dy=280-me.y,len=Math.hypot(dx,dy);
    if(len<5){dx=0;dy=-1;len=1;} dx/=len;dy/=len;
    const cx=me.x-dx*95,cy=me.y-dy*95,f=tw*.65, horizon=th*.22;
    function project(x,y,z=0){
      const vx=x-cx,vy=y-cy,depth=vx*dx+vy*dy;
      if(depth<12)return null;
      return {x:tw/2+(vx*(-dy)+vy*dx)*f/depth,y:horizon+(45-z)*f/depth,d:depth};
    }
    function line(a,b,color,width=1){
      if(!a||!b)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    for(let x=0;x<=1000;x+=50) for(let y=0;y<560;y+=40)
      line(project(x,y),project(x,y+40),"#9185ed50");
    for(let y=0;y<=560;y+=40) for(let x=0;x<1000;x+=50)
      line(project(x,y),project(x+50,y),"#9185ed50");
    const objects=[
      ...g.stars.map(v=>({...v,kind:"star"})),
      ...g.clouds.map(v=>({...v,kind:"cloud"})),
      ...players.filter(p=>p.id!==me.id).map(v=>({...v,kind:"player"}))
    ].map(v=>({v,pr:project(v.x,v.y)})).filter(o=>o.pr).sort((a,b)=>b.pr.d-a.pr.d);
    for(const {v,pr} of objects){
      const r=Math.min(th*.23,Math.max(2, (v.kind==="cloud"?v.radius:15)*f/pr.d));
      ctx.save();ctx.translate(pr.x,pr.y-r*.5);
      if(v.kind==="star"){
        ctx.fillStyle=v.gold?"#fff090":"#ffd078";ctx.beginPath();
        for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,rr=k%2?r*.45:r;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;k?ctx.lineTo(x,y):ctx.moveTo(x,y);}
        ctx.closePath();ctx.fill();
      }else{
        const color=v.kind==="cloud"?"#a77cff":hues[v.color%hues.length];
        const grad=ctx.createRadialGradient(-r*.3,-r*.4,1,0,0,r);grad.addColorStop(0,"#fff1ff");grad.addColorStop(.35,color);grad.addColorStop(1,"#352665");
        ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle=hues[me.color%hues.length];ctx.beginPath();ctx.ellipse(tw/2,th*.94,tw*.055,th*.022,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#0c0a23dc";ctx.fillRect(0,0,tw,Math.max(20,th*.09));
    ctx.fillStyle="#fff";ctx.font="700 "+Math.max(12,Math.min(22,tw*.044))+"px system-ui";ctx.textAlign="left";ctx.textBaseline="middle";
    ctx.fillText(me.name+"  ·  "+Math.floor(me.score),8,Math.max(20,th*.09)/2,tw-16);
    ctx.strokeStyle=hues[me.color%hues.length];ctx.lineWidth=3;ctx.strokeRect(1,1,tw-2,th-2);
    ctx.restore();
  });
}
