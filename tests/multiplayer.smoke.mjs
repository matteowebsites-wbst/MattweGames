import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:8787";
async function request(path, body) {
  const response = await fetch(base + path, { method: "POST", ...(body ? {
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  } : {}) });
  const result = await response.json();
  assert.ok(response.ok, result.error);
  return result;
}
function client(code, token) {
  const ws = new WebSocket(base.replace(/^http/, "ws") + "/api/rooms/" + code + "/socket");
  let latest = null;
  const waiters = new Set();
  ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "hello", token })));
  ws.addEventListener("message", e => {
    latest = JSON.parse(e.data);
    for (const check of waiters) check();
  });
  return {
    send: data => ws.send(JSON.stringify(data)),
    close: () => ws.close(),
    wait: predicate => new Promise((resolve, reject) => {
      const timer = setTimeout(() => { waiters.delete(check); reject(new Error("Tempo scaduto")); }, 10000);
      function check() {
        if (latest && predicate(latest)) {
          clearTimeout(timer); waiters.delete(check); resolve(latest);
        }
      }
      waiters.add(check); check();
    })
  };
}

const { code, hostToken } = await request("/api/rooms");
const host = client(code, hostToken);
await host.wait(s => s.phase === "lobby");
host.send({ type: "settings", capacity: 6, duration: 30 });
await host.wait(s => s.capacity === 6 && s.duration === 30);
const a = await request("/api/rooms/" + code + "/join", { name: "Anna" });
const b = await request("/api/rooms/" + code + "/join", { name: "Luca" });
const one = client(code, a.playerToken), two = client(code, b.playerToken);
await Promise.all([one.wait(s => s.you?.role === "player"), two.wait(s => s.you?.role === "player")]);
await host.wait(s => s.players.filter(p => p.connected).length === 2);
host.send({ type: "start" });
const start = await host.wait(s => s.phase === "playing");
await Promise.all([one.wait(s => s.phase === "playing"), two.wait(s => s.phase === "playing")]);
const initialX = start.players.find(p => p.id === a.playerId).x;
const heartbeat = setInterval(() => one.send({ type: "input", x: 1, y: 0 }), 50);
await host.wait(s => s.phase === "playing" && s.players.find(p => p.id === a.playerId).x > initialX + 20);
clearInterval(heartbeat);
host.send({ type: "finish" });
const final = await host.wait(s => s.phase === "results");
await Promise.all([one.wait(s => s.phase === "results"), two.wait(s => s.phase === "results")]);
assert.equal(final.players.length, 2);
host.send({ type: "lobby" });
await host.wait(s => s.phase === "lobby");
host.send({ type: "close" });
host.close(); one.close(); two.close();
console.log("OK — stanza, due controller, movimento e classifica.");
