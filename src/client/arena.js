import { drawPerspective } from "./perspective.js";
const colors = [
  ["#d0b6ff","#8d66f0","#5033a4"], ["#ffd390","#f29a4f","#a64c27"],
  ["#9af6e0","#38bfad","#167271"], ["#ffb2cf","#ec689d","#98345f"],
  ["#a6dcff","#529fe9","#305aa2"], ["#ffdf88","#d7a338","#926118"],
  ["#d2efa2","#8bbd51","#4a7426"], ["#ffa99b","#e96859","#a43e35"]
];
const palettes = {
  viola: ["#292051","#15132e","#a88aff","#6743c8"],
  aurora: ["#154b4c","#10252d","#64e4ca","#299a9c"],
  tramonto: ["#533044","#28182f","#ffab80","#b55276"]
};
let from = null, to = null, received = 0, running = false, ownId = null;
export function acceptFrame(state) {
  if (!state?.game) return;
  ownId = state.you?.id;
  from = to || state;
  to = state;
  received = performance.now();
}
export function resetArena() { from = null; to = null; ownId = null; }
function starPath(ctx, x, y, outer, inner, points = 5, angle = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = angle + i * Math.PI / points, r = i % 2 ? inner : outer;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function backdrop(ctx, w, h, palette) {
  const bg = ctx.createRadialGradient(w * .65, h * .12, 5, w * .5, h * .5, w * .75);
  bg.addColorStop(0, palette[0]); bg.addColorStop(1, palette[1]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#b2a1ff12"; ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  for (let i = 0; i < 85; i++) {
    const x = ((i * 197 + 31) % 997) / 997 * w, y = ((i * 113 + 73) % 557) / 557 * h;
    ctx.fillStyle = i % 4 ? "#d7caff55" : "#ffe5aa99";
    ctx.beginPath(); ctx.arc(x, y, i % 7 === 0 ? 2 : 1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = palette[2] + "55"; ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);
}
function cloud(ctx, c, palette, time) {
  ctx.save(); ctx.translate(c.x, c.y);
  const r = c.radius;
  const glow = ctx.createRadialGradient(0, 0, r * .15, 0, 0, r * 1.25);
  glow.addColorStop(0, palette[2] + "a8"); glow.addColorStop(.52, palette[3] + "b0"); glow.addColorStop(1, palette[3] + "00");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + time * .00035 + c.id;
    ctx.fillStyle = palette[2] + "32";
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * .43, Math.sin(a) * r * .43, r * .39, 0, Math.PI * 2); ctx.fill();
  }
  ctx.setLineDash([4, 6]); ctx.strokeStyle = palette[2] + "99"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r * .93, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}
function collectible(ctx, s, time) {
  const pulse = 1 + .055 * Math.sin(time / 300 + s.id);
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(pulse, pulse);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 25);
  glow.addColorStop(0, "#ffdc8ca0"); glow.addColorStop(1, "#ffb54b00");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
  starPath(ctx, 0, 0, 15, 7);
  const fill = ctx.createLinearGradient(-8, -14, 8, 15);
  fill.addColorStop(0, "#fff3b7"); fill.addColorStop(1, "#ffad43");
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = "#ffe4a0"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function planet(ctx, p, time) {
  const [light, mid, dark] = colors[p.color % colors.length];
  const r = 19;
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.id === ownId) {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.setLineDash([3,4]);
    ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  const body = ctx.createRadialGradient(-7, -9, 1, 2, 3, 25);
  body.addColorStop(0, light); body.addColorStop(.5, mid); body.addColorStop(1, dark);
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = dark + "70"; ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-22, i * 9 - 5); ctx.quadraticCurveTo(0, i * 9 + 5, 23, i * 9 + 3); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.rotate(-.35); ctx.strokeStyle = light; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 1, 27, 7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  if (p.slowed) { ctx.strokeStyle = "#ffb46f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 24 + Math.sin(time / 90), 0, Math.PI * 2); ctx.stroke(); }
  ctx.font = "700 14px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const label = p.name.length > 14 ? p.name.slice(0, 13) + "…" : p.name;
  const width = Math.min(140, ctx.measureText(label).width + 16);
  ctx.fillStyle = "#100d23dc"; ctx.beginPath(); ctx.roundRect(-width / 2, -40, width, 20, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText(label, 0, -30, width - 8);
  ctx.restore();
}
function interpolate(item, old, a) {
  if (!old || Math.hypot(item.x - old.x, item.y - old.y) > 85) return item;
  return { ...item, x: old.x + (item.x - old.x) * a, y: old.y + (item.y - old.y) * a };
}
function frame(time) {
  if (!running) return;
  const canvas = document.getElementById("arena");
  if (canvas && to?.game) {
    const ctx = canvas.getContext("2d");
    const g = to.game, palette = palettes[g.theme] || palettes.viola;
    const a = Math.min(1, (performance.now() - received) / 50);
    if(g.split) { drawPerspective(ctx,g,to.players,g.width,g.height); requestAnimationFrame(frame); return; }
    ctx.clearRect(0, 0, g.width, g.height);
    backdrop(ctx, g.width, g.height, palette);
    for (const c of g.clouds) cloud(ctx, interpolate(c, from?.game?.clouds.find(o => o.id === c.id), a), palette, time);
    if(g.mode===2 && g.zone){ctx.fillStyle="#70e7c333";ctx.strokeStyle="#70e7c3";ctx.lineWidth=3;ctx.beginPath();ctx.arc(g.zone.x,g.zone.y,g.zone.radius,0,Math.PI*2);ctx.fill();ctx.stroke();}
    if(g.mode===3){ctx.strokeStyle="#72e5c4";ctx.lineWidth=4;ctx.beginPath();ctx.arc(500,280,42,0,Math.PI*2);ctx.stroke();}
    for (const s of g.stars) {collectible(ctx,s,time);
      if(g.mode===1){ctx.fillStyle="#fff";ctx.font="bold 14px system-ui";ctx.textAlign="center";ctx.fillText(String(s.id+1),s.x,s.y+31);}
      if(g.mode===6&&s.gold){ctx.strokeStyle="#fff3a1";ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,22,0,Math.PI*2);ctx.stroke();}
    }
    for (const p of to.players) {if(!p.respawning) planet(ctx, interpolate(p, from?.players.find(o => o.id === p.id), a), time);}
  }
  requestAnimationFrame(frame);
}
export function startDrawing() {
  if (running) return;
  running = true; requestAnimationFrame(frame);
}
