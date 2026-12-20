import qrCode from "qrcode-generator";
import { icon, planet } from "./icons.js";
import { heroArt } from "./hero-art.js";
import { CATALOG, findGame } from "../worker/catalog.js";
import { readProgress } from "./progress.js";

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const points = n => Number(n || 0).toLocaleString("it-IT");
const button = (action, text, glyph, style = "btn-quiet", extra = "") =>
  `<button type="button" class="btn ${style}" data-action="${action}" ${extra}>${glyph ? icon(glyph, 18) : ""}${text}</button>`;
function header(s) {
  const tv = s.mode === "host";
  return `<header class="site-header"><div class="header-inner">
    <a class="brand" href="/" data-action="home" aria-label="Matthew Games, pagina iniziale">
      <img src="/planet.svg" alt="" /><span class="brand-name">Matthew <span>Games</span></span>
    </a><div class="header-actions">
      <span class="mode-pill">${icon(tv ? "tv" : "phone", 17)} ${tv ? "Schermo TV" : "Giocatore"}
        ${["host","player"].includes(s.mode) ? `<span class="status-dot ${s.connected ? "" : "off"}"></span>` : ""}</span>
      ${tv ? button("new-room", "Nuova stanza", "refresh", "btn-quiet", 'aria-label="Crea una nuova stanza"') : ""}
    </div></div></header>`;
}
function footer(tv) {
  return `<footer class="footer"><div class="footer-line">${icon("sparkle", 15)} Matthew Games</div>
    <div class="footer-line">${tv ? "Giochi da salotto" : "Controller mobile"} · <a href="/privacy.html">Privacy</a></div></footer>`;
}
const errorBox = error => error ? `<div class="error-box" role="alert">${esc(error)}</div>` : "";
function hero(kicker, title, description, art = true) {
  return `<section class="hero"><span class="eyebrow">${esc(kicker)}</span>
    <h1>${title}</h1><p>${esc(description)}</p>${art ? heroArt : ""}</section>`;
}
function slots(players, capacity, host) {
  return Array.from({ length: capacity }, (_, i) => {
    const p = players[i];
    return `<div class="slot ${p ? "occupied" : "empty"}">
      <span class="slot-avatar">${planet(p?.color ?? i, 39)}</span>
      <span class="slot-text"><span class="slot-name">${p ? esc(p.name) : `Posto ${i + 1}`}</span>
      <span class="slot-meta">${p ? (p.connected ? "Connesso" : "Disconnesso") : "In attesa…"}</span></span>
      ${p && host ? `<button type="button" class="remove" data-action="remove" data-id="${esc(p.id)}" aria-label="Rimuovi ${esc(p.name)}">${icon("close", 15)}</button>` : ""}
    </div>`;
  }).join("");
}
function qrMarkup(url) {
  try {
    const qr = qrCode(0, "M"); qr.addData(url); qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true, title: "QR per entrare nella stanza" });
  } catch { return "<span>QR non disponibile</span>"; }
}
function lobby(s) {
  const { state: g, room, config } = s;
  const selected = findGame(g.gameChoice);
  const ready = g.players.length > 0 && g.players.every(p => p.connected) && s.connected;
  return `<main class="main">
    ${hero("Matthew Games · Arcade multiplayer", 'Scegli il <span class="accent">gioco</span>', selected.description)}
    <div class="lobby-grid">
      <section class="panel players-panel">
        <div class="panel-heading"><div class="heading-label">${icon("users", 24)}<h2>Giocatori</h2></div>
          <span class="count-pill">${g.players.length} / ${g.capacity}</span></div>
        <p class="panel-sub">Ogni giocatore usa il telefono come controller.</p>
        <div class="slots">${slots(g.players, g.capacity, true)}</div>
        <div class="settings">
          <div class="setting-row"><label class="setting-label" for="game-choice">Gioco</label>
          <select id="game-choice" aria-label="Scegli il gioco">${CATALOG.map(v=>`<option value="${v.id}" ${v.id===g.gameChoice?"selected":""}>${esc(v.name)}</option>`).join("")}</select></div>
          <div class="session-box">
            ${button("add-game","Aggiungi alla sessione","sparkle","btn-quiet btn-small")}
            ${(g.playlist||[]).map((id,i)=>`<div class="session-item">${i+1}. ${esc(findGame(id).name)} <button type="button" class="remove" data-action="remove-game" data-index="${i}" aria-label="Rimuovi gioco">${icon("close",14)}</button></div>`).join("")}
          </div>
          <div class="setting-row"><div class="setting-label">Posti nella stanza</div>
            <select id="capacity" aria-label="Numero di posti">${Array.from({length:12},(_,i)=>i+1).map(n => `<option value="${n}" ${n === g.capacity ? "selected" : ""} ${n < g.players.length ? "disabled" : ""}>${n} posti</option>`).join("")}</select></div>
          <div class="setting-row ai-row"><div class="setting-label">Durata partita</div>
            <input id="duration" class="duration-input" type="number" min="10" max="600" step="1" value="${g.duration}" aria-label="Durata in secondi" /></div>
          ${config.aiEnabled ? `<div class="ai-row"><label class="switch-label"><input id="use-ai" type="checkbox" ${s.useAI ? "checked" : ""}/> ${icon("sparkle", 17)} Regia IA</label></div>` : ""}
          <div class="start-row">${button("start", "Avvia partita", "play", "btn-primary", ready ? "" : "disabled")}
            <span class="start-hint">${ready ? "Tutti connessi." : "Attendi i giocatori."}</span></div>
        </div>
      </section>
      <section class="panel qr-panel">
        <div class="qr-kicker">Codice stanza</div><h2 class="qr-title">Entra nella stanza</h2>
        <div class="qr-wrap">${qrMarkup(s.joinUrl)}</div>
        <p class="qr-note">Scansiona il QR con la fotocamera<br/>o digita il codice sul telefono.</p>
        <div class="code-label">Codice</div>
        <button type="button" class="code-button" data-action="copy" aria-label="Copia il codice stanza"><strong>${esc(room.code)}</strong>${icon("copy", 18)}</button>
        ${s.local ? `<details class="local-details" ${s.localExpanded ? "open" : ""}>
          <summary>Prova con un telefono sulla stessa rete</summary><p>Inserisci l’indirizzo del computer raggiungibile dal telefono.</p>
          <form id="local-form"><input name="base" type="url" required value="${esc(s.localBase)}" placeholder="http://192.168.1.10:8787" aria-label="Indirizzo del computer" />
          <button class="btn btn-quiet btn-small" type="submit">Usa</button></form></details>` : ""}
      </section>
    </div>
    <div class="rules-strip"><span>${icon("sparkle", 18)} ${esc(selected.description)}</span>
      <span>${icon("phone", 18)} Usa il joystick</span><span>${icon("clock", 18)} Urto: pausa di 2 secondi</span></div>
    ${errorBox(s.error)}
  </main>`;
}
function driveBox() {
  const d=readProgress();
  return `<section class="google-box"><h3>Progressi locali</h3>
    <p class="panel-sub">${d.length} partite salvate su questo dispositivo.</p>
    ${button("export-progress","Esporta salvataggio","cloud","btn-quiet btn-small")}
    ${button("import-progress","Importa salvataggio",null,"btn-quiet btn-small")}
    <input id="progress-file" type="file" accept=".json,application/json" hidden />
    <p class="panel-sub">Puoi conservare il file su Google Drive.</p></section>`;
}
function entry(s) {
  return `<main class="main join-main">${hero("Ingresso giocatore", 'Entra nella <span class="accent">stanza.</span>', "Inserisci il codice mostrato sulla TV.", false)}
    <section class="panel center-panel"><form id="code-form" class="stack">
      <div><label class="form-label" for="room-code">Codice stanza</label>
      <input id="room-code" class="field" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC234" value="${esc(s.codeDraft)}" required /></div>
      <button class="btn btn-primary" type="submit" ${s.busy ? "disabled" : ""}>Entra ${icon("arrow", 18)}</button></form>
      ${errorBox(s.error)}<div class="google-box">${button("open-tv", "Apri schermo TV", "tv", "btn-quiet btn-small")}</div>
    </section></main>`;
}
function join(s) {
  return `<main class="main join-main">${hero("Stanza " + s.code, 'Scegli il tuo <span class="accent">nome.</span>', "Il nome apparirà sulla TV durante la partita.", false)}
    <section class="panel center-panel"><form id="join-form" class="stack">
      <div><label class="form-label" for="player-name">Nome giocatore</label>
      <input id="player-name" class="field" name="name" maxlength="18" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(s.nameDraft)}" required /></div>
      <button class="btn btn-primary" type="submit" ${s.busy ? "disabled" : ""}>Entra nella stanza ${icon("arrow", 18)}</button>
      ${button("enter-code", "Cambia codice", null)}</form>${errorBox(s.error)}${driveBox()}</section></main>`;
}
function waiting(s) {
  const g = s.state;
  return `<main class="main join-main"><section class="result-hero waiting">
    <div class="result-trophy">${icon(g.phase === "preparing" ? "sparkle" : "users", 35)}</div>
    <h1>${g.phase === "preparing" ? "Prepariamo l’arena…" : "Sei nella stanza!"}</h1>
    <p class="panel-sub">Attendi l’avvio dalla TV.</p></section>
    <section class="panel center-panel"><div class="panel-heading"><h2>Giocatori</h2><span class="count-pill">${g.players.length} / ${g.capacity}</span></div>
      <div class="slots">${slots(g.players, g.capacity, false)}</div>${driveBox()}</section></main>`;
}
function ranks(players) {
  return [...players].sort((a,b) => b.score - a.score).map((p,i) => `<div class="rank-row">
    <span class="rank-num">#${i + 1}</span><span class="rank-name">${esc(p.name)}</span><span class="rank-score">${points(p.score)}</span></div>`).join("");
}
function playing(s) {
  const tv = s.mode === "host";
  const me = s.state.players.find(p => p.id === s.state.you?.id);
  return `<main class="main ${tv ? "arena-main" : "controller-main"}">
    <div class="game-top"><span class="source-pill">${icon("sparkle", 17)} ${esc(findGame(s.state.gameChoice).name)} · ${s.state.round+1}/${s.state.totalRounds||1}</span>
      <span class="timer">${icon("clock", 19)} <span data-timer>—</span></span></div>
    <div class="time-track"><div class="time-fill" data-time-fill></div></div>
    ${tv ? `<div class="arena-layout"><div class="arena-stage"><canvas id="arena" width="1000" height="560" aria-label="Arena di gioco"></canvas></div>
      <aside class="panel live-ranks"><h2>Classifica</h2><div class="rank-list" data-ranks>${ranks(s.state.players)}</div>
      ${button("finish", "Termina partita", null, "btn-quiet btn-small")}</aside></div>
      <div class="rules-strip"><span>${esc(findGame(s.state.gameChoice).description)}</span><span>Urto: pausa di 2 secondi.</span></div>`
    : `<section class="panel controller-panel">
        <div class="controller-score"><span>Il tuo punteggio</span><strong data-my-score>${points(me?.score)}</strong></div>
        ${me?.respawning ? '<p class="respawn-note">Rientri tra poco…</p>' : ''}
        <div class="joystick" id="joystick" role="application" aria-label="Joystick, trascina per muovere il pianeta">
          <div class="joy-cross"></div><div class="joy-knob" id="joy-knob"></div></div>
        ${s.state.game?.split ? '<button id="pulse" class="pulse-btn" type="button">Impulso luminoso</button>' : ''}
        <p class="controller-hint">Trascina il joystick per muoverti</p></section>`}
  </main>`;
}
function results(s) {
  const g = s.state, tv = s.mode === "host";
  const me = g.players.find(p => p.id === g.you?.id);
  const top = Math.max(0, ...g.players.map(p => p.score));
  const winners = g.players.filter(p => p.score === top).map(p => p.name);
  return `<main class="main ${tv ? "" : "join-main"}"><section class="result-hero">
    <div class="result-trophy">${icon("trophy", 37)}</div><h1>${tv ? "Missione conclusa" : me?.score === top ? "Hai vinto!" : "Partita conclusa!"}</h1>
    <p class="panel-sub">${tv ? `Vincitori: ${esc(winners.join(", "))}` : `${points(me?.score)} punti`}</p></section>
    <section class="panel center-panel"><h2>Classifica finale</h2><div class="rank-list">${ranks(g.players)}</div>
      ${tv ? `<div class="start-row">${g.round+1<g.totalRounds?button("next","Prossimo gioco","arrow","btn-primary"):button("lobby", "Torna alla sala", "refresh", "btn-primary")}</div>
      <h3>Totale sessione</h3><div class="rank-list">${ranks(g.players.map(p=>({...p,score:p.total})))}</div>` : `<p class="panel-sub">Attendi la prossima partita dalla TV.</p>${driveBox()}`}
    </section></main>`;
}
export function renderPage(s) {
  let content;
  if (s.mode === "entry") content = entry(s);
  else if (s.mode === "join") content = join(s);
  else if (!s.state) content = `<main class="main"><section class="panel center-panel"><h2>${s.error ? "Stanza non disponibile" : "Apertura della stanza…"}</h2>
    ${errorBox(s.error)}${s.error ? button("retry", "Riprova", "refresh", "btn-primary") : ""}</section></main>`;
  else if (s.state.phase === "closed") content = `<main class="main"><section class="panel center-panel"><h2>Stanza chiusa</h2>
    ${button("enter-code", "Entra con codice", "arrow", "btn-primary")}</section></main>`;
  else if (s.state.phase === "lobby" && s.mode === "host") content = lobby(s);
  else if (["lobby", "preparing"].includes(s.state.phase)) content = waiting(s);
  else if (s.state.phase === "playing") content = playing(s);
  else if (s.state.phase === "results") content = results(s);
  else content = "";
  return header(s) + content + footer(s.mode === "host") +
    (s.toast ? `<div class="toast" role="status">${esc(s.toast)}</div>` : "");
}
export { ranks, points };
