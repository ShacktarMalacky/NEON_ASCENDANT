import { NPCS } from '../data/content.js';

export const ENEMY_DEFS = [
  { kind: 'scout', name: 'Drone explorador', hp: 34, damage: 8, xp: 22, credits: 8, scrap: 1, range: 105, speed: 30, color: '#ff3e88' },
  { kind: 'striker', name: 'Drone de asalto', hp: 58, damage: 13, xp: 38, credits: 15, scrap: 1, range: 118, speed: 22, color: '#ff8a43' },
  { kind: 'elite', name: 'Centinela corporativo', hp: 125, damage: 20, xp: 90, credits: 48, scrap: 2, range: 145, speed: 15, color: '#bd68ff' }
];
const STREET_Y = [-390, -160, 70, 300, 530];
const STREET_X = [-420, -190, 40, 270, 500];
const CLOTHES = ['#ff4f9a', '#39e8f5', '#ffc44d', '#a56aff', '#91f05c', '#ff764d'];

export function createWorld(seed = 73021) {
  let r = seed >>> 0;
  const rand = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  const buildings = [];
  for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) {
    if (Math.abs(x) < 2 && Math.abs(y) < 2) continue;
    buildings.push({ x: x * 230 + 155 + (rand() - .5) * 10, y: y * 230 + 185 + (rand() - .5) * 10,
      w: 76 + rand() * 12, h: 64 + rand() * 18, hue: rand() < .5 ? '#ff3d91' : '#37d9ee', seed: rand() });
  }
  const enemies = [];
  for (let i = 0; i < 15; i++) {
    const d = ENEMY_DEFS[i % 6 === 0 ? 2 : i % 3 === 0 ? 1 : 0];
    let ex = 0, ey = 0, attempts = 0;
    do { ex = (rand() - .5) * 1100; ey = (rand() - .5) * 900; attempts++; } while (Math.hypot(ex, ey) < 275 && attempts < 20);
    enemies.push({ ...d, id: 'drone-' + i, x: ex, y: ey,
      hp: d.hp, maxHp: d.hp, alive: true, respawn: 0, phase: rand() * 10, alert: false });
  }
  const crowd = [];
  for (let i = 0; i < 64; i++) {
    const horizontal = rand() < .68;
    const road = Math.floor(rand() * 19) - 9;
    crowd.push({ x: horizontal ? (rand() - .5) * 4300 : 40 + road * 230 + (rand() - .5) * 62,
      y: horizontal ? 70 + road * 230 + (rand() - .5) * 86 : (rand() - .5) * 4300,
      color: CLOTHES[Math.floor(rand() * CLOTHES.length)], scale: .75 + rand() * .45, phase: rand() * 9, kind: rand() < .18 ? 'vendor' : 'walker', axis: horizontal ? 'x' : 'y', direction: rand() < .5 ? -1 : 1, speed: 5 + rand() * 9 });
  }
  const vehicles = Array.from({ length: 12 }, (_, i) => ({
    lane: 70 + (Math.floor(rand() * 19) - 9) * 230 + (i % 2 ? -28 : 28),
    offset: (rand() - .5) * 2600, speed: 38 + rand() * 72, hue: CLOTHES[Math.floor(rand() * CLOTHES.length)],
    direction: i % 2 ? 1 : -1, size: .75 + rand() * .6, phase: rand() * 5
  }));
  const stalls = [];
  for (let i = 0; i < 12; i++) stalls.push({
    x: (Math.floor(i / 2) - 3) * 230 + (i % 2 ? 88 : -88),
    y: STREET_Y[(i * 2 + 1) % STREET_Y.length] + (i % 3 - 1) * 51,
    color: CLOTHES[i % CLOTHES.length], label: ['RAMEN', 'NIGHT MART', 'NEON TEA', 'CHROME'][i % 4]
  });
  const props = Array.from({ length: 88 }, (_, i) => ({ x: (rand() - .5) * 4300, y: (rand() - .5) * 4300,
    w: 14 + rand() * 38, h: 2 + rand() * 5, color: i % 2 ? '#49dbee' : '#ff3d91' }));
  return { buildings, enemies, crowd, vehicles, stalls, npcs: NPCS.map(n => ({ ...n })), props, seed, effects: [], rivals: [] };
}

export function blockedAt(world, x, y, radius = 10) {
  return world.buildings.some(b => x + radius > b.x - b.w / 2 && x - radius < b.x + b.w / 2 && y + radius > b.y - b.h / 2 && y - radius < b.y + b.h / 2);
}
function drawNeon(ctx, x, y, w, color, label = '') {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 13; ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 2); ctx.shadowBlur = 0;
  if (label) { ctx.font = 'bold 7px monospace'; ctx.fillText(label, x, y - 3); }
  ctx.restore();
}
function drawBuilding(ctx, b, x, y) {
  ctx.save();
  ctx.fillStyle = '#172033'; ctx.fillRect(x, y, b.w, b.h);
  ctx.fillStyle = '#202d45'; ctx.fillRect(x + 5, y + 6, b.w - 10, 15);
  ctx.strokeStyle = b.hue + 'dd'; ctx.lineWidth = 1.4; ctx.strokeRect(x, y, b.w, b.h);
  drawNeon(ctx, x + 8, y + 11, b.w - 16, b.hue, ['KAI NET', 'SYNTH CLUB', 'NIGHT MART', 'RAMEN 88'][Math.floor(b.seed * 4)]);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const lit = (row * 7 + col * 3 + Math.floor(b.seed * 30)) % 5;
    ctx.fillStyle = lit < 2 ? (lit ? '#ffe177' : '#56f4ff') : '#33445d';
    ctx.fillRect(x + 11 + col * ((b.w - 28) / 3), y + 30 + row * 17, 8, 10);
  }
  ctx.fillStyle = '#f7bdff'; ctx.fillRect(x + b.w - 7, y + 28, 2, b.h - 42);
  ctx.fillStyle = '#ccecff'; ctx.font = 'bold 7px monospace'; ctx.fillText('OPEN 24H', x + 8, y + b.h - 9);
  ctx.restore();
}
function drawPerson(ctx, x, y, person, time) {
  const bob = Math.sin(time * 5 + person.phase) * 1.8, s = person.scale;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = '#090d17'; ctx.beginPath(); ctx.ellipse(0, 3, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = person.color; ctx.shadowBlur = 10; ctx.fillStyle = person.color;
  ctx.beginPath(); ctx.arc(0, -9, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-4, -5, 8, 10); ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe4ca'; ctx.fillRect(-2, -11, 4, 2);
  ctx.fillStyle = person.color; ctx.fillRect(-6, 4, 4, 5); ctx.fillRect(2, 4, 4, 5);
  if (person.kind === 'vendor') { ctx.fillStyle = '#ffd166'; ctx.fillRect(-9, -16, 18, 2); }
  ctx.restore();
}
function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r); ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height); ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r); ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function drawVehicle(ctx, x, y, vehicle, time) {
  const s = vehicle.size;
  ctx.save(); ctx.translate(x, y + Math.sin(time * 4 + vehicle.phase) * 2); ctx.scale(s, s);
  ctx.shadowColor = vehicle.hue; ctx.shadowBlur = 14;
  ctx.fillStyle = '#171c30'; roundedRect(ctx, -19, -8, 38, 16, 7); ctx.fill();
  ctx.strokeStyle = vehicle.hue; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#bafaff'; ctx.fillRect(vehicle.direction > 0 ? 14 : -18, -4, 4, 3);
  ctx.fillStyle = '#ff487e'; ctx.fillRect(vehicle.direction > 0 ? -18 : 14, 2, 4, 3);
  ctx.shadowBlur = 20; ctx.globalAlpha = .46; ctx.fillStyle = vehicle.hue;
  ctx.fillRect(vehicle.direction > 0 ? -48 : 18, -1, 30, 2); ctx.globalAlpha = 1; ctx.restore();
}
function drawStall(ctx, stall, x, y, time) {
  ctx.save(); ctx.fillStyle = '#172238'; ctx.fillRect(x - 24, y - 10, 48, 24);
  ctx.fillStyle = stall.color; ctx.shadowColor = stall.color; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(x - 29, y - 10); ctx.lineTo(x - 22, y - 23); ctx.lineTo(x + 24, y - 23); ctx.lineTo(x + 30, y - 10); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = '#fff6d4'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText(stall.label, x, y - 3);
  ctx.fillStyle = '#ffd166'; for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 10, y + 1, 5, 4);
  ctx.fillStyle = '#65f5ff'; ctx.globalAlpha = .55 + Math.sin(time * 5) * .25; ctx.fillRect(x - 18, y + 16, 36, 2);
  ctx.restore();
}
function roadLines(center, extent, offset) {
  const first = Math.floor((center - extent / 2 - offset) / 230) - 1;
  const last = Math.ceil((center + extent / 2 - offset) / 230) + 1;
  const lines = [];
  for (let i = first; i <= last; i++) lines.push(offset + i * 230);
  return lines;
}
function drawRoads(ctx, W, H, sx, sy, time, player) {
  const horizontal = roadLines(player.y, H, 70), vertical = roadLines(player.x, W, 40);
  ctx.fillStyle = '#25283a';
  for (const y of horizontal) ctx.fillRect(0, sy(y) - 68, W, 136);
  for (const x of vertical) ctx.fillRect(sx(x) - 62, 0, 124, H);
  ctx.fillStyle = '#343246';
  for (const y of horizontal) { ctx.fillRect(0, sy(y) - 69, W, 5); ctx.fillRect(0, sy(y) + 64, W, 5); }
  for (const x of vertical) { ctx.fillRect(sx(x) - 63, 0, 5, H); ctx.fillRect(sx(x) + 58, 0, 5, H); }
  ctx.setLineDash([17, 21]); ctx.lineWidth = 2; ctx.strokeStyle = '#ffe57a88';
  for (const y of horizontal) { ctx.beginPath(); ctx.moveTo(0, sy(y)); ctx.lineTo(W, sy(y)); ctx.stroke(); }
  for (const x of vertical) { ctx.beginPath(); ctx.moveTo(sx(x), 0); ctx.lineTo(sx(x), H); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.globalAlpha = .55; ctx.lineWidth = 1;
  for (let i = 0; i < 11; i++) {
    const x = ((i * 113 + time * 28) % (W + 70)) - 35;
    ctx.strokeStyle = i % 2 ? '#ff4caa' : '#46efff'; ctx.beginPath(); ctx.moveTo(x, sy(70) - 45 - i % 3 * 12); ctx.lineTo(x + 52, sy(70) - 45 - i % 3 * 12); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
export function renderWorld(ctx, canvas, world, state, dt = 0) {
  const W = canvas.clientWidth, H = canvas.clientHeight, p = state.player, time = state.world.minute / 60;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#10182b'); bg.addColorStop(.55, '#1c142b'); bg.addColorStop(1, '#101e2e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const sx = x => W / 2 + x - p.x, sy = y => H / 2 + y - p.y;
  drawRoads(ctx, W, H, sx, sy, time, p);
  for (const b of world.buildings) {
    const x = sx(b.x) - b.w / 2, y = sy(b.y) - b.h / 2;
    if (x < -150 || x > W + 150 || y < -190 || y > H + 190) continue;
    drawBuilding(ctx, b, x, y);
  }
  for (const prop of world.props) {
    const x = sx(prop.x), y = sy(prop.y);
    if (x > -30 && x < W + 30 && y > -30 && y < H + 30) {
      ctx.save(); ctx.shadowColor = prop.color; ctx.shadowBlur = 9; ctx.fillStyle = prop.color + 'bd'; ctx.fillRect(x, y, prop.w, prop.h); ctx.restore();
    }
  }
  for (const stall of world.stalls || []) {
    const x = sx(stall.x), y = sy(stall.y); if (x > -60 && x < W + 60 && y > -50 && y < H + 50) drawStall(ctx, stall, x, y, time);
  }
  for (const v of world.vehicles || []) {
    const wx = ((time * v.speed * v.direction + v.offset + 3000) % 6000) - 3000;
    const x = sx(wx), y = sy(v.lane); if (x > -80 && x < W + 80 && y > -30 && y < H + 30) drawVehicle(ctx, x, y, v, time);
  }
  for (const person of world.crowd || []) {
    const x = sx(person.x), y = sy(person.y); if (x > -35 && x < W + 35 && y > -35 && y < H + 35) drawPerson(ctx, x, y, person, time);
  }
  for (const npc of world.npcs) {
    const x = sx(npc.x), y = sy(npc.y); ctx.save(); ctx.shadowColor = npc.color; ctx.shadowBlur = 20;
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(x, y - 17, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe5d1'; ctx.fillRect(x - 3, y - 21, 6, 5); ctx.fillStyle = npc.color; ctx.fillRect(x - 8, y - 12, 16, 23);
    ctx.fillStyle = '#202338'; ctx.fillRect(x - 7, y + 8, 5, 9); ctx.fillRect(x + 2, y + 8, 5, 9);
    ctx.shadowBlur = 0; ctx.fillStyle = '#f4fbff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillText(npc.name, x, y - 34);
    ctx.fillStyle = npc.color; ctx.font = 'bold 18px sans-serif'; ctx.fillText('✦', x, y - 39); ctx.restore();
  }
  if (!state.combat?.onlineArena) for (const e of world.enemies) {
    if (!e.alive) continue; const x = sx(e.x), y = sy(e.y); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    ctx.save(); ctx.translate(x, y); ctx.shadowColor = e.color; ctx.shadowBlur = 16; ctx.fillStyle = '#26243b';
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(14, -5); ctx.lineTo(11, 10); ctx.lineTo(0, 15); ctx.lineTo(-11, 10); ctx.lineTo(-14, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-6, -4, 12, 3); ctx.fillStyle = e.color; ctx.fillRect(-5, -3, 10, 2);
    ctx.shadowBlur = 0; ctx.fillStyle = '#28182b'; ctx.fillRect(-13, -23, 26, 4); ctx.fillStyle = e.color; ctx.fillRect(-13, -23, 26 * e.hp / e.maxHp, 4); ctx.restore();
  }
  for (const rival of world.rivals || []) {
    const x=sx(rival.x),y=sy(rival.y);if(x < -50||x > W+50||y < -55||y > H+55)continue;
    ctx.save();ctx.translate(x,y);ctx.shadowColor='#ff4c9d';ctx.shadowBlur=22;ctx.fillStyle='#32132e';ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(15,-6);ctx.lineTo(11,12);ctx.lineTo(0,19);ctx.lineTo(-11,12);ctx.lineTo(-15,-6);ctx.closePath();ctx.fill();ctx.strokeStyle='#ff4c9d';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(-7,-5,14,3);ctx.shadowBlur=0;ctx.fillStyle='#260f20';ctx.fillRect(-19,-31,38,5);ctx.fillStyle='#ff4c9d';ctx.fillRect(-19,-31,38*Math.max(0,rival.hp/rival.maxHp),5);ctx.fillStyle='#fff2fb';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText(`${rival.name} · ${rival.kills} bajas`,0,-38);ctx.restore();
  }
  for (const ev of world.effects || []) {
    ctx.save(); ctx.globalAlpha = Math.max(0, ev.life / ev.max); ctx.strokeStyle = ev.color; ctx.shadowColor = ev.color; ctx.shadowBlur = 15; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx(ev.x), sy(ev.y), ev.radius * (1 - ev.life / ev.max + .3), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  const px = W / 2, py = H / 2, bob = Math.sin(time * 5) * 1.5;
  ctx.save(); ctx.translate(px, py + bob); ctx.shadowColor = '#54f4ff'; ctx.shadowBlur = 24;
  ctx.fillStyle = '#17283a'; ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(13, -7); ctx.lineTo(10, 12); ctx.lineTo(0, 19); ctx.lineTo(-10, 12); ctx.lineTo(-13, -7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b6fbff'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#ff3d91'; ctx.fillRect(-8, -5, 16, 4);
  ctx.fillStyle = '#ffe4ca'; ctx.fillRect(-4, -15, 8, 5); ctx.fillStyle = '#63f5ff'; ctx.fillRect(-13, 8, 5, 8); ctx.fillRect(8, 8, 5, 8);
  ctx.fillStyle = '#fa4b9e'; ctx.globalAlpha = .85; ctx.beginPath(); ctx.moveTo(-10, -7); ctx.lineTo(-24, 2 + Math.sin(time * 8) * 4); ctx.lineTo(-12, 1); ctx.fill(); ctx.restore();
  const aura = ctx.createRadialGradient(px, py, 12, px, py, Math.max(W, H) * .7); aura.addColorStop(0, 'transparent'); aura.addColorStop(1, '#10081338'); ctx.fillStyle = aura; ctx.fillRect(0, 0, W, H);
  if (state.world.weather === 'acidRain') {
    ctx.strokeStyle = '#8ff6ff66'; ctx.lineWidth = 1;
    for (let i = 0; i < 78; i++) { const x = (i * 97 + state.world.minute * 17) % W, y = (i * 67 + state.world.minute * 49) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14); ctx.stroke(); }
  }
}
export function renderMinimap(ctx, world, state) {
  const w = ctx.canvas.width, h = ctx.canvas.height; ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#142338'); bg.addColorStop(1, '#29152f'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const scale = .072, cx = w / 2, cy = h / 2; ctx.fillStyle = '#546074';
  for (const b of world.buildings) { const x = cx + (b.x - state.player.x) * scale, y = cy + (b.y - state.player.y) * scale; if (x > -20 && x < w + 20 && y > -20 && y < h + 20) ctx.fillRect(x - b.w * scale / 2, y - b.h * scale / 2, b.w * scale, b.h * scale); }
  for (const n of world.npcs) { const x = cx + (n.x - state.player.x) * scale, y = cy + (n.y - state.player.y) * scale; ctx.fillStyle = n.color; ctx.shadowColor = n.color; ctx.shadowBlur = 6; ctx.fillRect(x - 2, y - 2, 5, 5); }
  if (!state.combat?.onlineArena) for (const e of world.enemies) if (e.alive) { const x = cx + (e.x - state.player.x) * scale, y = cy + (e.y - state.player.y) * scale; ctx.fillStyle = e.color; ctx.fillRect(x - 1, y - 1, 3, 3); }
  for (const rival of world.rivals || []) { const x=cx+(rival.x-state.player.x)*scale,y=cy+(rival.y-state.player.y)*scale;ctx.fillStyle='#ff4c9d';ctx.fillRect(x-2,y-2,5,5); }
  ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
}
export function worldUpdate(world, state, dt) {
  for (const person of world.crowd || []) {
    const field = person.axis === 'x' ? 'x' : 'y';
    person[field] += person.direction * person.speed * dt;
    if (person[field] > 2150) person[field] = -2150;
    if (person[field] < -2150) person[field] = 2150;
  }
  if (!state.combat?.onlineArena) for (const e of world.enemies) {
    if (!e.alive) { if (e.arenaRunId) continue; e.respawn -= dt; if (e.respawn <= 0) { e.alive = true; e.hp = e.maxHp; e.x += (Math.random() - .5) * 180; e.y += (Math.random() - .5) * 180; } continue; }
    const p = state.player, d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < 230) { e.alert = true; if (d > 28) { e.x += (p.x - e.x) / Math.max(d, 1) * e.speed * dt; e.y += (p.y - e.y) / Math.max(d, 1) * e.speed * dt; }
      else if (state.combat.invulnerable <= 0) { const damage = Math.max(1, e.damage - p.stats.defense); p.stats.hp = Math.max(0, p.stats.hp - damage * dt);
        if (p.stats.hp <= 0) { p.stats.hp = Math.max(1, p.stats.maxHp * .6); p.x = 0; p.y = 0; p.credits = Math.max(0, p.credits - 20); state.combat.invulnerable = 3; state.log.unshift('Reinicio de emergencia: perdiste 20 créditos.'); }
      }
    } else e.alert = false;
  }
  world.effects = (world.effects || []).filter(e => (e.life -= dt) > 0);
  state.combat.cooldown = Math.max(0, state.combat.cooldown - dt); state.combat.invulnerable = Math.max(0, state.combat.invulnerable - dt);
  state.player.stats.energy = Math.min(state.player.stats.maxEnergy, state.player.stats.energy + 7 * dt);
  state.world.minute = (state.world.minute + dt * 3) % 1440; state.world.weatherTimer += dt;
  if (state.world.weatherTimer > 110) { state.world.weatherTimer = 0; state.world.weather = state.world.weather === 'acidRain' ? 'clear' : 'acidRain'; state.log.unshift(state.world.weather === 'clear' ? 'La lluvia ácida cede; las calles se despejan.' : 'La lluvia ácida vuelve a cubrir el distrito.'); }
}
