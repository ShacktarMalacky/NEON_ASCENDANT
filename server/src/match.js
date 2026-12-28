export const ROUND_SECONDS=120;
export const TARGET_KILLS=3;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const byId=(room,id)=>room.players.find(p=>p.id===id);
export function createRoom(id,a,b){return{id,status:'active',timeLeft:ROUND_SECONDS,players:[{...a,x:-220,y:0,spawnX:-220,spawnY:0,faceX:1,faceY:0,hp:100,maxHp:100,energy:100,maxEnergy:100,kills:0,alive:true,respawn:0,invulnerable:0,attackCooldown:0,dodgeCooldown:0,pendingAttack:false,moveX:0,moveY:0,lastInputAt:Date.now()},{...b,x:220,y:0,spawnX:220,spawnY:0,faceX:-1,faceY:0,hp:100,maxHp:100,energy:100,maxEnergy:100,kills:0,alive:true,respawn:0,invulnerable:0,attackCooldown:0,dodgeCooldown:0,pendingAttack:false,moveX:0,moveY:0,lastInputAt:Date.now()}]};}
export function setMovement(room,id,x,y){const p=byId(room,id);if(!p||room.status!=='active'||!p.alive)return false;let mx=clamp(Number(x)||0,-1,1),my=clamp(Number(y)||0,-1,1),length=Math.hypot(mx,my);if(length>1){mx/=length;my/=length}p.moveX=mx;p.moveY=my;p.lastInputAt=Date.now();const direction=Math.hypot(mx,my);if(direction>.08){p.faceX=mx/direction;p.faceY=my/direction}return true}
export function performAction(room,id,action){const p=byId(room,id);if(!p||room.status!=='active'||!p.alive)return false;if(action==='attack'){if(p.attackCooldown>0||p.energy<12)return false;p.energy-=12;p.attackCooldown=.48;p.pendingAttack=true;return true}if(action==='dodge'){if(p.dodgeCooldown>0||p.energy<20)return false;p.energy-=20;p.dodgeCooldown=1.25;p.invulnerable=.48;p.x=clamp(p.x+p.faceX*72,-350,350);p.y=clamp(p.y+p.faceY*72,-240,240);return true}return false}
function resolveAttack(room,attacker){if(!attacker.pendingAttack)return;attacker.pendingAttack=false;const target=room.players.find(p=>p.id!==attacker.id);if(!target?.alive||target.invulnerable>0)return;const dx=target.x-attacker.x,dy=target.y-attacker.y,distance=Math.hypot(dx,dy);if(distance>92||distance<1)return;const alignment=(dx*attacker.faceX+dy*attacker.faceY)/distance;if(alignment<.25)return;target.hp=Math.max(0,target.hp-24);if(target.hp===0){target.alive=false;target.respawn=1.4;attacker.kills++}}
export function publicPlayers(room){return room.players.map(p=>({id:p.id,name:p.name,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,hp:p.hp,maxHp:p.maxHp,energy:Math.round(p.energy),kills:p.kills,alive:p.alive,invulnerable:p.invulnerable>0}))}
export function tickRoom(room,dt){if(room.status!=='active')return{finished:room.status==='finished',snapshot:publicPlayers(room)};const step=Math.min(.1,Math.max(0,Number(dt)||0));room.timeLeft=Math.max(0,room.timeLeft-step);
  for(const p of room.players){p.energy=Math.min(p.maxEnergy,p.energy+16*step);p.attackCooldown=Math.max(0,p.attackCooldown-step);p.dodgeCooldown=Math.max(0,p.dodgeCooldown-step);p.invulnerable=Math.max(0,p.invulnerable-step);
    if(!p.alive){p.respawn=Math.max(0,p.respawn-step);if(p.respawn===0){p.alive=true;p.hp=p.maxHp;p.energy=p.maxEnergy;p.x=p.spawnX;p.y=p.spawnY;p.invulnerable=1.15}continue}
    if(Date.now()-p.lastInputAt>300){p.moveX=0;p.moveY=0}
    p.x=clamp(p.x+p.moveX*175*step,-350,350);p.y=clamp(p.y+p.moveY*175*step,-240,240);resolveAttack(room,p);
  }
  let result=null;if(room.players.some(p=>p.kills>=TARGET_KILLS)||room.timeLeft<=0){room.status='finished';const [a,b]=room.players;result={winnerId:a.kills===b.kills?null:a.kills>b.kills?a.id:b.id,score:{[a.id]:a.kills,[b.id]:b.kills},reason:room.timeLeft<=0?'time':'target'};room.result=result}
  return{finished:room.status==='finished',result,snapshot:publicPlayers(room)};
}
