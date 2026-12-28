import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, performAction, publicPlayers, setMovement, tickRoom } from '../src/match.js';
const room=()=>createRoom('test',{id:'a',name:'A'},{id:'b',name:'B'});
function closePlayers(r){r.players[0].x=-40;r.players[0].y=0;r.players[0].faceX=1;r.players[0].faceY=0;r.players[1].x=40;r.players[1].y=0;r.players[1].faceX=-1;r.players[1].faceY=0}

test('server clamps and normalizes movement to the arena bounds',()=>{
  const r=room();assert.equal(setMovement(r,'a',5,5),true);assert.ok(Math.abs(Math.hypot(r.players[0].moveX,r.players[0].moveY)-1)<1e-9);
  r.players[0].x=349;setMovement(r,'a',1,0);tickRoom(r,.1);assert.equal(r.players[0].x,350);
});

test('server rejects invalid actions and enforces attack energy/cooldown',()=>{
  const r=room(),p=r.players[0];assert.equal(performAction(r,'a','teleport'),false);p.energy=11;assert.equal(performAction(r,'a','attack'),false);assert.equal(p.pendingAttack,false);
  p.energy=100;assert.equal(performAction(r,'a','attack'),true);assert.equal(p.energy,88);assert.equal(performAction(r,'a','attack'),false);
});

test('an invulnerable opponent cannot be hit and dodge spends energy',()=>{
  const r=room();closePlayers(r);r.players[1].invulnerable=1;performAction(r,'a','attack');tickRoom(r,.01);assert.equal(r.players[1].hp,100);
  const energy=r.players[0].energy;assert.equal(performAction(r,'a','dodge'),true);assert.equal(r.players[0].energy,energy-20);assert.ok(r.players[0].invulnerable>0);
});

test('three confirmed knockouts finish the match with server-calculated winner',()=>{
  const r=room();closePlayers(r);let result;
  for(let kill=0;kill<3;kill++){
    const target=r.players[1];target.hp=24;target.alive=true;target.invulnerable=0;target.respawn=0;
    closePlayers(r);r.players[0].energy=100;r.players[0].attackCooldown=0;setMovement(r,'a',1,0);performAction(r,'a','attack');result=tickRoom(r,.01);
    assert.equal(target.hp,0);
  }
  assert.equal(result.finished,true);assert.equal(result.result.winnerId,'a');assert.deepEqual(result.result.score,{a:3,b:0});
  assert.equal(publicPlayers(r)[1].alive,false);
});
