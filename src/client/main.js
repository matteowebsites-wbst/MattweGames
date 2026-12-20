import "./style.css";
import { renderPage, ranks, points } from "./views.js";
import { recordProgress, exportProgress, importProgress } from "./progress.js";
import { acceptFrame, resetArena, startDrawing } from "./arena.js";

const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const codePattern = /^[A-HJ-NP-Z2-9]{6}$/;
const cleanCode = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const initialCode = cleanCode(params.get("join"));
const s = {
  mode: initialCode ? "join" : (params.get("tv") === "1" || !matchMedia("(max-width: 700px)").matches ? "host" : "entry"),
  code: initialCode, room: null, state: null, connected: false, config: { aiEnabled: false }, useAI: false,
  local: loopback, localBase: location.origin, localExpanded: false,
  codeDraft: "", nameDraft: "", busy: false, error: "", toast: "", offset: 0
};
let socket = null, reconnectTimer = null, retryCount = 0, toastTimer = null, currentToken = "";
let lastRanks = "", pointerId = null, joy = { x: 0, y: 0 }, pulseUntil = 0;
const keys = new Set();

function readSession(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || "null"); } catch { return null; }
}
function writeSession(key, value) {
  try { if (value == null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, JSON.stringify(value)); } catch {}
}
async function api(path, options = {}) {
  let response;
  try { response = await fetch(path, options); } catch { throw new Error("Impossibile collegarsi alla stanza. Riprova."); }
  let data;
  try { data = await response.json(); } catch { throw new Error("Il servizio non è disponibile. Riprova."); }
  if (!response.ok) throw new Error(data.error || "Operazione non riuscita.");
  return data;
}
function joinUrl() {
  const url = new URL("/", s.localBase || location.origin);
  url.searchParams.set("join", s.room?.code || "");
  return url.href;
}
function render() {
  const details = app.querySelector(".local-details");
  if (details) s.localExpanded = details.open;
  const active = document.activeElement, id = active?.id;
  let selection = null;
  try { if (typeof active?.selectionStart === "number") selection = [active.selectionStart, active.selectionEnd]; } catch {}
  s.joinUrl = s.room ? joinUrl() : "";
  app.innerHTML = renderPage(s);
  lastRanks = "";
  if (id) {
    const next = document.getElementById(id);
    if (next && !next.disabled) {
      next.focus({ preventScroll: true });
      if (selection) try { next.setSelectionRange(...selection); } catch {}
    }
  }
  updateLive();
}
function toast(message) {
  s.toast = message; clearTimeout(toastTimer); render();
  toastTimer = setTimeout(() => { s.toast = ""; render(); }, 2600);
}
function stopSocket() {
  clearTimeout(reconnectTimer);
  const old = socket; socket = null; s.connected = false;
  if (old) try { old.close(); } catch {}
}
function rawSend(message) {
  if (!socket || socket.readyState !== WebSocket.OPEN || !s.connected) return false;
  socket.send(JSON.stringify(message)); return true;
}
function send(message) {
  if (!rawSend(message)) { toast("Connessione in corso. Riprova tra poco."); return false; }
  return true;
}
function clearControls() {
  pointerId = null; joy = { x: 0, y: 0 }; keys.clear();
  const knob = document.querySelector("#joy-knob");
  if (knob) knob.style.transform = "translate(-50%, -50%)";
}
function connect(code, token) {
  stopSocket(); currentToken = token;
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const ws = new WebSocket(`${protocol}//${location.host}/api/rooms/${code}/socket`);
  socket = ws;
  ws.onopen = () => { if (socket === ws) ws.send(JSON.stringify({ type: "hello", token })); };
  ws.onmessage = event => {
    if (socket !== ws) return;
    let message; try { message = JSON.parse(event.data); } catch { return; }
    if (message.type === "error") { s.error = message.error; render(); return; }
    if (message.type !== "state") return;
    const previous = s.state?.phase, wasConnected = s.connected;
    s.connected = true; retryCount = 0; s.error = "";
    s.state = message; s.offset = message.serverNow - Date.now();
    if (message.phase === "playing") acceptFrame(message);
    else { resetArena(); if (previous === "playing") clearControls(); }
    if (message.phase === "results" && s.mode === "player") {
      const me = message.players.find(p => p.id === message.you?.id);
      if (me && message.gameId) recordProgress({
        id: message.gameId, score: me.score,
        won: me.score > 0 && me.score === Math.max(...message.players.map(p => p.score)), at: Date.now()
      });
    }
    if (message.phase === "playing" && previous === "playing" && wasConnected) updateLive();
    else render();
  };
  ws.onclose = event => {
    if (socket !== ws) return;
    socket = null; s.connected = false; clearControls();
    if ([4001, 4002].includes(event.code)) {
      if (s.mode === "host") {
        writeSession("orbitplay-host", null); s.state = null; s.room = null;
      } else {
        writeSession(`orbitplay-player-${code}`, null); s.mode = "join"; s.state = null;
      }
      s.error = event.code === 4002 ? "La stanza è aperta in un’altra scheda." : "La stanza non è più disponibile.";
      render(); return;
    }
    s.error = "Connessione interrotta. Riconnessione in corso…"; render();
    scheduleReconnect(code, token);
  };
  ws.onerror = () => {};
  render();
}
function scheduleReconnect(code, token) {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(async () => {
    try {
      await api(`/api/rooms/${code}/info`);
      if (currentToken === token) connect(code, token);
    } catch (e) {
      if (e.message.includes("non è più disponibile")) {
        writeSession(s.mode === "host" ? "orbitplay-host" : `orbitplay-player-${code}`, null);
        s.state = null; s.room = null; if (s.mode === "player") s.mode = "join";
        s.error = e.message; render();
      } else scheduleReconnect(code, token);
    }
  }, Math.min(8000, 700 * 2 ** retryCount++));
}
async function createRoom() {
  const data = await api("/api/rooms", { method: "POST" });
  return { code: data.code, token: data.hostToken };
}
async function openHost() {
  s.mode = "host"; s.error = ""; s.state = null; render();
  try {
    let room = readSession("orbitplay-host");
    if (room && codePattern.test(room.code || "") && room.token) {
      try { await api(`/api/rooms/${room.code}/info`); } catch { room = null; }
    } else room = null;
    if (!room) { room = await createRoom(); writeSession("orbitplay-host", room); }
    s.room = room; connect(room.code, room.token);
  } catch (e) { s.error = e.message; render(); }
}
async function newRoom() {
  if (s.busy) return;
  if (s.state?.phase === "playing" && !confirm("Vuoi chiudere la partita attuale e creare una nuova stanza?")) return;
  s.busy = true;
  try {
    const room = await createRoom();
    rawSend({ type: "close" }); stopSocket(); resetArena(); clearControls();
    s.room = room; s.state = null; s.error = ""; s.mode = "host";
    writeSession("orbitplay-host", room); connect(room.code, room.token);
  } catch (e) { s.error = e.message; render(); } finally { s.busy = false; }
}
function enterCode() {
  stopSocket(); resetArena(); clearControls(); currentToken = "";
  s.mode = "entry"; s.state = null; s.error = ""; s.codeDraft = ""; s.nameDraft = "";
  history.replaceState(null, "", "/"); render();
}
async function openJoin(code) {
  if (!codePattern.test(code)) throw new Error("Inserisci un codice stanza valido di 6 caratteri.");
  const saved = readSession(`orbitplay-player-${code}`);
  if (saved?.token) {
    try {
      await api(`/api/rooms/${code}/info`);
      s.code = code; s.mode = "player"; s.state = null;
      history.replaceState(null, "", `/?join=${code}`); connect(code, saved.token); return;
    } catch { writeSession(`orbitplay-player-${code}`, null); }
  }
  const info = await api(`/api/rooms/${code}/info`);
  if (info.phase !== "lobby") throw new Error("La partita è già iniziata.");
  if (info.count >= info.capacity) throw new Error("La stanza è piena.");
  s.code = code; s.mode = "join"; s.state = null; s.error = ""; s.nameDraft = "";
  history.replaceState(null, "", `/?join=${code}`); render();
}
async function joinPlayer(name) {
  const data = await api(`/api/rooms/${s.code}/join`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name })
  });
  writeSession(`orbitplay-player-${s.code}`, { token: data.playerToken });
  s.mode = "player"; s.state = null; s.error = ""; connect(s.code, data.playerToken);
}
async function copyCode() {
  try { await navigator.clipboard.writeText(s.room.code); toast("Codice stanza copiato."); }
  catch { window.prompt("Copia il codice stanza", s.room.code); }
}
function updateLive() {
  const timer = app.querySelector("[data-timer]"), fill = app.querySelector("[data-time-fill]");
  if (timer && s.state?.game) {
    const left = Math.max(0, s.state.game.endsAt - Date.now() - s.offset);
    timer.textContent = Math.ceil(left / 1000) + " s";
    if (fill) fill.style.width = Math.min(100, left / (s.state.duration * 10)) + "%";
  }
  const rank = app.querySelector("[data-ranks]");
  if (rank && s.state) {
    const html = ranks(s.state.players);
    if (html !== lastRanks) { rank.innerHTML = html; lastRanks = html; }
  }
  const score = app.querySelector("[data-my-score]");
  if (score && s.state) score.textContent = points(s.state.players.find(p => p.id === s.state.you?.id)?.score);
}
function controlling() { return s.mode === "player" && s.state?.phase === "playing" && s.connected; }
function updateJoy(event, el) {
  const r = el.getBoundingClientRect(), radius = r.width * .32;
  let x = (event.clientX - r.left - r.width / 2) / radius, y = (event.clientY - r.top - r.height / 2) / radius;
  const d = Math.max(1, Math.hypot(x, y)); joy = { x: x / d, y: y / d };
  const knob = document.querySelector("#joy-knob");
  if (knob) knob.style.transform = `translate(calc(-50% + ${joy.x * radius}px), calc(-50% + ${joy.y * radius}px))`;
}
app.addEventListener("pointerdown", event => {
  if(event.target.closest("#pulse") && controlling()) {pulseUntil=Date.now()+150;return;}
  const el = event.target.closest("#joystick");
  if (!el || !controlling() || pointerId !== null) return;
  event.preventDefault(); pointerId = event.pointerId; el.setPointerCapture(pointerId); updateJoy(event, el);
});
app.addEventListener("pointermove", event => {
  if (event.pointerId === pointerId) { const el = document.querySelector("#joystick"); if (el) updateJoy(event, el); }
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) app.addEventListener(type, event => {
  if (event.pointerId === pointerId) clearControls();
});
const controlKeys = new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d","W","A","S","D"]);
window.addEventListener("keydown", event => {
  if (controlling() && controlKeys.has(event.key)) { event.preventDefault(); keys.add(event.key.toLowerCase()); }
});
window.addEventListener("keyup", event => { keys.delete(event.key.toLowerCase()); });
window.addEventListener("blur", clearControls);
document.addEventListener("visibilitychange", () => { if (document.hidden) clearControls(); });
setInterval(() => {
  if (!controlling()) return;
  let { x, y } = joy;
  if (pointerId === null && keys.size) {
    x = Number(keys.has("arrowright") || keys.has("d")) - Number(keys.has("arrowleft") || keys.has("a"));
    y = Number(keys.has("arrowdown") || keys.has("s")) - Number(keys.has("arrowup") || keys.has("w"));
  }
  rawSend({ type: "input", x, y, pulse: Date.now() < pulseUntil });
}, 50);
app.addEventListener("input", event => {
  const el = event.target;
  if (el.id === "room-code") { el.value = cleanCode(el.value); s.codeDraft = el.value; }
  if (el.id === "player-name") s.nameDraft = el.value;
});
app.addEventListener("change", event => {
  const el = event.target;
  if (el.id === "use-ai") s.useAI = el.checked;
  if (el.id === "progress-file") {
    void importProgress(el.files[0]).then(()=>toast("Progressi importati.")).catch(e=>toast(e.message)); return;
  }
  if (["capacity","duration","game-choice"].includes(el.id)) {
    const capacity = Number(document.querySelector("#capacity")?.value);
    const duration = Number(document.querySelector("#duration")?.value);
    const gameChoice=document.querySelector("#game-choice")?.value;
    if(Number.isInteger(duration)&&duration>=10&&duration<=600) send({ type: "settings", capacity, duration, gameChoice });
    else toast("Scegli una durata tra 10 e 600 secondi.");
  }
});
app.addEventListener("submit", async event => {
  event.preventDefault(); const form = event.target; if (s.busy) return; s.error = "";
  if (form.id === "local-form") {
    try {
      const url = new URL(new FormData(form).get("base"));
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error();
      s.localBase = url.origin; s.localExpanded = true; toast("Indirizzo del QR aggiornato.");
    } catch { s.error = "Inserisci un indirizzo HTTP o HTTPS valido."; render(); }
    return;
  }
  s.busy = true;
  try {
    if (form.id === "code-form") await openJoin(cleanCode(new FormData(form).get("code")));
    if (form.id === "join-form") await joinPlayer(String(new FormData(form).get("name") || "").trim());
  } catch (e) { s.error = e.message; }
  finally { s.busy = false; render(); }
});
app.addEventListener("click", event => {
  if(event.target.closest("#pulse") && controlling()) {pulseUntil=Date.now()+150;return;}
  const target = event.target.closest("[data-action]"); if (!target) return;
  event.preventDefault(); const action = target.dataset.action;
  if (action === "home") { if (s.mode !== "host") enterCode(); }
  else if (action === "enter-code") enterCode();
  else if (action === "open-tv") location.href = "/?tv=1";
  else if (action === "new-room") void newRoom();
  else if (action === "retry") { if (s.mode === "host") void openHost(); else enterCode(); }
  else if (action === "copy") void copyCode();
  else if (action === "remove") send({ type: "remove", id: target.dataset.id });
  else if(action==="add-game" && s.state) {
    const playlist=[...(s.state.playlist||[])];if(playlist.length>=100){toast("Sessione piena.");return;}
    playlist.push(document.querySelector("#game-choice").value);send({type:"settings",playlist});
  } else if(action==="remove-game" && s.state) {
    const playlist=[...(s.state.playlist||[])];playlist.splice(Number(target.dataset.index),1);send({type:"settings",playlist});
  } else if(action==="next") send({type:"next"});
  else if (action === "start") send({ type: "start", useAI: s.useAI });
  else if (action === "lobby") send({ type: "lobby" });
  else if (action === "finish") { if (confirm("Terminare la partita e mostrare la classifica?")) send({ type: "finish" }); }
  else if (action === "export-progress") exportProgress();
  else if (action === "import-progress") document.querySelector("#progress-file")?.click();
});
setInterval(updateLive, 100);
startDrawing(); render();
void api("/api/config").then(config => {
  s.config = config; s.useAI = Boolean(config.aiEnabled); render();
}).catch(() => {});
if (s.mode === "host") void openHost();
else if (initialCode) {
  if (!codePattern.test(initialCode)) { s.error = "Codice stanza non valido."; render(); }
  else void openJoin(initialCode).catch(e => { s.mode = "join"; s.error = e.message; render(); });
}
