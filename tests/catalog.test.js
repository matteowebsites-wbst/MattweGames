import test from "node:test";
import assert from "node:assert/strict";
import {CATALOG,findGame} from "../src/worker/catalog.js";
import {createArena,stepArena,setInput,MODE} from "../src/worker/game.js";
test("100 modalità univoche, giocabili e finite",()=>{
  assert.equal(CATALOG.length,100);
  assert.equal(new Set(CATALOG.map(g=>g.id)).size,100);
  for(const spec of CATALOG){
    assert.equal(findGame(spec.id).id,spec.id);
    const players=[{id:"a"},{id:"b"}], g=createArena(players,{gameChoice:spec.id});
    setInput(players[0],1,0,10000,true);stepArena(g,players,.05,10000);
    assert.ok(players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.score)));
  }
});
test("posti e durata regolabili",()=>{
  assert.deepEqual(MODE.capacities,Array.from({length:12},(_,i)=>i+1));
  assert.ok(MODE.durations.includes(47));
});
test("urto sospende il giocatore per due secondi",()=>{
  const p={id:"a"}, g=createArena([p]);g.clouds=[{x:p.x,y:p.y,radius:30,vx:0,vy:0}];g.pattern="incrocio";
  stepArena(g,[p],.05,10000);assert.equal(p.deadUntil,12000);
});
