import { findGame } from "../worker/catalog.js";
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { WebSocketServer } from "ws";
import { MODE, TICK_MS, createArena, setInput, stepArena } from "../worker/game.js";
import { aiAvailable, chooseDirector } from "./director.mjs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LIFETIME = 6 * 60 * 60 * 1000;
const json = (res, status, value) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
};
const send = (ws, value) => {
  if (ws.readyState === 1) try { ws.send(JSON.stringify(value)); } catch {}
};
async function body(req) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4096) throw new Error("Richiesta troppo grande.");
  }
  return JSON.parse(text || "{}");
}
function makeCode() {
  return Array.from(randomBytes(6), b => ALPHABET[b % ALPHABET.length]).join("");
}
function connected(room) {
  return new Set([...room.sockets].filter(s => s.readyState === 1 && s.identity).map(s => s.identity.id));
}
function snapshot(room, identity, online) {
  const g = room.game;
  return {
    type: "state", phase: room.phase, mode: MODE.id, gameChoice: room.gameChoice || "g0", playlist: room.playlist || [], round: room.round || 0, totalRounds: room.activeList?.length || 0, capacity: room.capacity, duration: room.duration,
    gameId: room.gameId, source: room.source, serverNow: Date.now(), you: identity,
    game: g ? {
      width: g.width, height: g.height, theme: g.theme, pattern: g.pattern, stars: g.stars, mode: g.mode, map: g.map, split: g.split, zone: g.zone,
      clouds: g.clouds.map(({ id, x, y, radius }) => ({ id, x, y, radius })), endsAt: g.endsAt
    } : null,
    players: room.players.map(p => ({
      id: p.id, name: p.name, color: p.color, total: p.total || 0, x: p.x, y: p.y, score: Math.floor(p.score),
      slowed: p.slowUntil > Date.now(), respawning: p.deadUntil > Date.now(), carry: p.carry, connected: online.has(p.id)
    }))
  };
}
function broadcast(room) {
  const online = connected(room);
  for (const ws of room.sockets) if (ws.identity) send(ws, snapshot(room, ws.identity, online));
}
function stop(room) { if (room.loop) clearInterval(room.loop); room.loop = null; }
function finish(room) {
  if (room.phase !== "playing") return;
  stop(room);
  for(const p of room.players) {p.total=(p.total||0)+Math.floor(p.score);}
  room.phase = "results"; broadcast(room);
}
function begin(room, director) {
  if (room.phase !== "preparing") return;
  room.game = createArena(room.players, { ...(director || {}), gameChoice: room.gameChoice });
  room.game.endsAt = Date.now() + room.duration * 1000;
  room.phase = "playing"; room.source = director ? "ia" : "procedurale";
  let last = Date.now();
  stop(room);
  room.loop = setInterval(() => {
    const now = Date.now();
    if (room.phase !== "playing") { stop(room); return; }
    if (now >= room.game.endsAt) { finish(room); return; }
    stepArena(room.game, room.players, (now - last) / 1000, now);
    last = now; broadcast(room);
  }, TICK_MS);
  broadcast(room);
}
async function start(room, useAI) {
  room.phase = "preparing"; room.gameId = randomUUID(); room.source = "procedurale";
  broadcast(room);
  let director = null;
  if (useAI) try { director = await chooseDirector(room.players.length); } catch {}
  begin(room, director);
}
function closeRoom(room) {
  stop(room); room.phase = "closed"; room.expiresAt = Date.now() + 120000; broadcast(room);
}
function handleMessage(room, ws, m) {
  if (!m || typeof m !== "object" || room.phase === "closed") return;
  if (!ws.identity) {
    if (m.type !== "hello") return;
    if (m.token === room.hostToken) ws.identity = { role: "host", id: "host" };
    else {
      const p = room.players.find(p => p.token === m.token);
      if (!p) { ws.close(4001, "Partecipazione non disponibile"); return; }
      ws.identity = { role: "player", id: p.id };
    }
    for (const other of room.sockets) {
      if (other !== ws && other.identity?.id === ws.identity.id) {
        other.identity = null; other.close(4002, "Connessione sostituita");
      }
    }
    broadcast(room); return;
  }
  if (ws.identity.role === "player") {
    if (m.type === "input" && room.phase === "playing") {
      const p = room.players.find(p => p.id === ws.identity.id);
      if (p) setInput(p, m.x, m.y, Date.now(), m.pulse);
    }
    return;
  }
  if (m.type === "settings" && room.phase === "lobby") {
    if (MODE.capacities.includes(m.capacity) && m.capacity >= room.players.length) room.capacity = m.capacity;
    if (MODE.durations.includes(m.duration)) room.duration = m.duration;
    if (typeof m.gameChoice === "string" && findGame(m.gameChoice).id === m.gameChoice) room.gameChoice = m.gameChoice;
    if(Array.isArray(m.playlist)) room.playlist=m.playlist.slice(0,100).filter(id=>typeof id==="string"&&findGame(id).id===id);
    broadcast(room);
  } else if (m.type === "remove" && room.phase === "lobby") {
    room.players = room.players.filter(p => p.id !== m.id);
    for (const other of room.sockets) if (other.identity?.id === m.id) {
      other.identity = null; other.close(4001, "Giocatore rimosso");
    }
    broadcast(room);
  } else if (m.type === "start" && room.phase === "lobby") {
    const online = connected(room);
    if (!room.players.length || !room.players.every(p => online.has(p.id))) {
      send(ws, { type: "error", error: "Tutti i giocatori devono essere connessi per iniziare." }); return;
    }
    room.activeList=room.playlist?.length?[...room.playlist]:[room.gameChoice||"g0"];
    room.round=0;room.gameChoice=room.activeList[0];
    for(const p of room.players) p.total=0;
    void start(room, Boolean(m.useAI && aiAvailable()));
  } else if(m.type==="next" && room.phase==="results" && room.round+1<room.activeList?.length) {
    room.round++;room.gameChoice=room.activeList[room.round];void start(room,false);
  } else if (m.type === "lobby" && room.phase === "results") {
    room.phase = "lobby"; room.game = null; room.gameId = null;
    for (const p of room.players) { p.score = 0; p.x = 0; p.y = 0; }
    broadcast(room);
  } else if (m.type === "finish") finish(room);
  else if (m.type === "close") closeRoom(room);
}
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

export function createOrbitServer() {
  const rooms = new Map(), wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const cleanup = setInterval(() => {
    for (const [code, room] of rooms) if (Date.now() >= room.expiresAt) {
      stop(room); for (const ws of room.sockets) ws.close(4001, "Stanza scaduta"); rooms.delete(code);
    }
  }, 30000);
  cleanup.unref();

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname === "/api/config" && req.method === "GET") {
        return json(res, 200, { googleClientId: process.env.GOOGLE_CLIENT_ID || "", aiEnabled: aiAvailable() });
      }
      if (url.pathname === "/api/rooms" && req.method === "POST") {
        let code; do { code = makeCode(); } while (rooms.has(code));
        const hostToken = randomUUID();
        rooms.set(code, {
          hostToken, phase: "lobby", capacity: MODE.defaultCapacity, duration: 60,
          players: [], sockets: new Set(), game: null, gameId: null, source: "procedurale",
          expiresAt: Date.now() + LIFETIME, loop: null
        });
        return json(res, 200, { code, hostToken });
      }
      const match = url.pathname.match(/^\/api\/rooms\/([A-Z2-9]{6})\/(info|join|socket)$/);
      if (match) {
        const room = rooms.get(match[1]);
        if (!room || room.phase === "closed" || Date.now() >= room.expiresAt) return json(res, 404, { error: "Questa stanza non è più disponibile." });
        if (match[2] === "info" && req.method === "GET") return json(res, 200, { phase: room.phase, count: room.players.length, capacity: room.capacity });
        if (match[2] === "join" && req.method === "POST") {
          const data = await body(req);
          const name = typeof data.name === "string" ? data.name.trim().replace(/\s+/g, " ") : "";
          if (!name || name.length > 18 || /[\u0000-\u001f]/.test(name)) return json(res, 400, { error: "Scegli un nome da 1 a 18 caratteri." });
          if (room.phase !== "lobby") return json(res, 409, { error: "La partita è già iniziata." });
          if (room.players.length >= room.capacity) return json(res, 409, { error: "La stanza è piena." });
          if (room.players.some(p => p.name.toLocaleLowerCase("it") === name.toLocaleLowerCase("it"))) return json(res, 409, { error: "Questo nome è già in uso." });
          const color = Array.from({ length: 8 }, (_, i) => i).find(i => !room.players.some(p => p.color === i));
          const p = { id: randomUUID(), token: randomUUID(), name, color, x: 0, y: 0, score: 0 };
          room.players.push(p); broadcast(room);
          return json(res, 200, { playerToken: p.token, playerId: p.id });
        }
        return json(res, 405, { error: "Metodo non valido." });
      }
      if (url.pathname.startsWith("/api/")) return json(res, 404, { error: "Pagina non trovata." });
      if (process.env.ORBITPLAY_LOCAL === "1" && req.method === "GET") {
        const root = resolve("dist");
        const path = resolve(root, "." + decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
        if (path.startsWith(root + sep)) {
          try {
            const content = await readFile(path);
            res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" }); res.end(content); return;
          } catch {}
        }
      }
      res.writeHead(404); res.end("Pagina non trovata.");
    } catch { if (!res.headersSent) json(res, 400, { error: "Richiesta non valida." }); else res.end(); }
  });
  server.on("upgrade", (req, socket, head) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const match = path.match(/^\/api\/rooms\/([A-Z2-9]{6})\/socket$/);
    const room = match && rooms.get(match[1]);
    if (!room || room.phase === "closed" || Date.now() >= room.expiresAt) { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, ws => {
      room.sockets.add(ws);
      ws.on("message", raw => {
        let data; try { data = JSON.parse(raw.toString()); } catch { return; }
        if (Date.now() < room.expiresAt) handleMessage(room, ws, data);
      });
      ws.on("close", () => {
        room.sockets.delete(ws);
        if (ws.identity?.role === "player") {
          const p = room.players.find(p => p.id === ws.identity.id);
          if (p) p.input = { x: 0, y: 0, at: 0 };
        }
        broadcast(room);
      });
      ws.on("error", () => {});
    });
  });
  server.on("close", () => { clearInterval(cleanup); for (const room of rooms.values()) stop(room); wss.close(); });
  return server;
}
