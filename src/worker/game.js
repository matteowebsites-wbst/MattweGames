import { CATALOG, findGame } from "./catalog.js";
export const MODE = { id: "arcade", name: "Matthew Games", capacities: Array.from({length:12},(_,i)=>i+1), defaultCapacity: 4, durations: Array.from({length:591},(_,i)=>10+i) };
export const WIDTH = 1000, HEIGHT = 560, TICK_MS = 50, PLAYER_RADIUS = 19;
export const PATTERNS = ["incrocio","onda","orbita"], THEMES = ["viola","aurora","tramonto"];
const clamp = (n,l,h)=>Math.max(l,Math.min(h,n));
const random=(l,h)=>l+Math.random()*(h-l);
function spot() { return {x:random(38,WIDTH-38),y:random(38,HEIGHT-38)}; }
export function createArena(players, director={}) {
  const spec=findGame(director.gameChoice);
  const pattern=PATTERNS.includes(director.pattern)?director.pattern:PATTERNS[spec.map%3];
  const theme=THEMES.includes(director.theme)?director.theme:spec.theme;
  const game={width:WIDTH,height:HEIGHT,pattern,theme,mode:spec.mode,map:spec.map,split:spec.split,
    stars:[],clouds:[],elapsed:0,zone:{x:500,y:280,radius:72},pace:1};
  players.forEach((p,i)=>{
    const a=2*Math.PI*i/players.length-Math.PI/2;
    Object.assign(p,{x:500+Math.cos(a)*235,y:280+Math.sin(a)*150,score:0,input:{x:0,y:0,at:0},slowUntil:0,deadUntil:0,lastHit:0,carry:false,chain:0,chainAt:0,next:0});
  });
  const count=spec.mode===1?Math.max(3,Math.min(8,players.length+2)):Math.min(14,5+players.length+spec.map%3);
  for(let i=0;i<count;i++) game.stars.push({id:i,...spot(),gold:i===0});
  for(let i=0;i<Math.min(8,2+Math.floor(players.length/2)+spec.map%3);i++)
    game.clouds.push({id:i,...spot(),radius:22+spec.map%4*3,vx:(i%2?-1:1)*(55+spec.map*5+i*4),vy:(i%3?1:-1)*(35+spec.map*3+i*3),angle:i*1.4});
  return game;
}
export function setInput(p,x,y,now,pulse=false) {
  if(!Number.isFinite(x)||!Number.isFinite(y)) return;
  const l=Math.max(1,Math.hypot(x,y)); p.input={x:x/l,y:y/l,at:now,pulse:Boolean(pulse)};
}
export function stepArena(g,players,seconds,now) {
  const dt=clamp(seconds,0,.15); g.elapsed+=dt;
  g.zone.x=500+Math.sin(g.elapsed*(.22+g.map*.035))*290;
  g.zone.y=280+Math.cos(g.elapsed*(.27+g.map*.022))*140;
  for(const c of g.clouds) {
    const rush=g.mode===4?Math.min(2.2,1+g.elapsed/45):1;
    if(g.pattern==="orbita") {
      const a=c.angle+g.elapsed*(.25+g.map*.025);
      c.x=500+Math.cos(a)*(140+c.id*38); c.y=280+Math.sin(a)*(85+c.id*19);
    } else {
      c.x+=c.vx*dt*rush; c.y+=(c.vy+(g.pattern==="onda"?Math.sin(g.elapsed*2+c.id)*65:0))*dt*rush;
      if(c.x<c.radius||c.x>WIDTH-c.radius){c.vx*=-1;c.x=clamp(c.x,c.radius,WIDTH-c.radius);}
      if(c.y<c.radius||c.y>HEIGHT-c.radius){c.vy*=-1;c.y=clamp(c.y,c.radius,HEIGHT-c.radius);}
    }
  }
  if(g.mode===5 || g.map===2 || g.map===5 || g.map===9) for(const s of g.stars){s.x=clamp(s.x+Math.cos(g.elapsed*.8+s.id)*35*dt,30,970);s.y=clamp(s.y+Math.sin(g.elapsed*.9+s.id)*30*dt,30,530);}
  for(const p of players) {
    if(now<p.deadUntil) continue;
    const input=p.input&&now-p.input.at<650?p.input:{x:0,y:0};
    const speed=now<p.slowUntil?125:205+g.map%3*12;
    if(g.mode===9 && input.pulse && now>(p.pulseAt||0)+2000) {
      p.pulseAt=now;
      for(const other of players) if(other!==p && now>=other.deadUntil && Math.hypot(p.x-other.x,p.y-other.y)<115) {
        other.deadUntil=now+1200; p.score+=75;
      }
    }
    // Le arene cambiano vento, attrito e movimento delle stelle.
    const windX=g.map===1?38*Math.sin(g.elapsed*1.6):g.map===4?30:g.map===7?-35:0;
    const windY=g.map===3?35*Math.cos(g.elapsed):g.map===8?28:0;
    const edge=g.map===6?26:19;
    p.x=clamp(p.x+(input.x*speed+windX)*dt,edge,WIDTH-edge);
    p.y=clamp(p.y+(input.y*speed+windY)*dt,edge,HEIGHT-edge);
    for(const c of g.clouds) if(Math.hypot(p.x-c.x,p.y-c.y)<19+c.radius && now-p.lastHit>1600) {
      p.score=Math.max(0,p.score-100);p.deadUntil=now+2000;p.lastHit=now;p.carry=false;break;
    }
    if(now<p.deadUntil) continue;
    if(g.mode===2 && Math.hypot(p.x-g.zone.x,p.y-g.zone.y)<g.zone.radius) {p.score+=Math.floor(dt*50);continue;}
    if(g.mode===8) p.score+=dt*12;
    if(g.mode===3 && p.carry && Math.hypot(p.x-500,p.y-280)<42){p.score+=300;p.carry=false;}
    for(const s of g.stars) if(Math.hypot(p.x-s.x,p.y-s.y)<32) {
      if(g.mode===1 && s.id!==p.next) continue;
      if(g.mode===3 && p.carry) continue;
      let value=100;
      if(g.mode===1){p.next=(p.next+1)%g.stars.length;value=120;}
      if(g.mode===3){p.carry=true;value=0;}
      if(g.mode===6) value=s.gold?500:25;
      if(g.mode===7){p.chain=now-p.chainAt<2500?p.chain+1:1;p.chainAt=now;value=100*Math.min(4,p.chain);}
      p.score+=value;
      if(g.mode!==1) Object.assign(s,spot());
    }
  }
}
