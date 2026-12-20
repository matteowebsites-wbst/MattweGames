import test from "node:test";
import assert from "node:assert/strict";
import { createArena, setInput, stepArena, WIDTH, HEIGHT, PLAYER_RADIUS } from "../src/worker/game.js";

test("l’arena contiene pianeti, stelle e nuvole", () => {
  const players = [{ id: "a" }, { id: "b" }];
  const game = createArena(players, { pattern: "onda", theme: "aurora" });
  assert.equal(game.pattern, "onda");
  assert.equal(game.theme, "aurora");
  assert.ok(game.stars.length > 0 && game.clouds.length > 0);
  assert.ok(players.every(p => Number.isFinite(p.x) && p.score === 0));
});
test("il joystick muove il pianeta entro i bordi", () => {
  const players = [{ id: "a" }], game = createArena(players);
  game.clouds = []; game.stars = [];
  const p = players[0]; p.x = WIDTH - PLAYER_RADIUS - 1; p.y = HEIGHT / 2;
  setInput(p, 1, 0, 1000); stepArena(game, players, .1, 1050);
  assert.equal(p.x, WIDTH - PLAYER_RADIUS);
  setInput(p, -1, 0, 1100); stepArena(game, players, .1, 1150);
  assert.ok(p.x < WIDTH - PLAYER_RADIUS);
});
test("raccogliere una stella assegna punti", () => {
  const players = [{ id: "a" }], game = createArena(players);
  game.clouds = []; game.stars = [{ id: 0, x: players[0].x, y: players[0].y }];
  stepArena(game, players, .05, 2000);
  assert.equal(players[0].score, 100);
});
