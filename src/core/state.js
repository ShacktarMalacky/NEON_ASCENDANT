import { ITEMS, QUESTS, FACTIONS, SKILLS, DISPATCHES } from '../data/content.js';

export const SAVE_KEY = 'neon-ascendant-spck-save-v1';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const number = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
};

export function createState() {
  return {
    version: 1,
    player: {
      name: 'GHOST', level: 1, xp: 0, skillPoints: 0, credits: 120,
      x: 0, y: 0, rotation: 0,
      stats: { hp: 100, maxHp: 100, energy: 60, maxEnergy: 60, baseAttack: 12, bonusAttack: 0, defense: 0, speed: 165, contractBonus: 0 },
      skills: [], equipment: { weapon: 'pulse', armor: null },
      inventory: { pulse: 0, medkit: 1, battery: 1, scrap: 0, chip: 0 },
      reputation: { ghosts: 0, helix: 0, free: 0 }, pledgedFaction: null, kills: 0, crafted: 0
    },
    world: { minute: 21 * 60, weather: 'acidRain', weatherTimer: 0, seed: 73021, events: [], zone: 'Distrito Cero' },
    quests: { active: 'ghost-package', progress: { 'ghost-package': 0, 'scrap-run': 0, 'district-patrol': 0 }, completed: [] },
    dispatch: { active: null, progress: {}, completed: [] },
    arena: { bestScore: 0, runs: 0, wins: 0, history: [] },
    combat: { cooldown: 0, invulnerable: 0 },
    settings: { sound: false, showTutorial: true, quality: 'auto' },
    log: [], session: { startedAt: Date.now() }
  };
}

export function normalizeState(raw) {
  const base = createState();
  if (!raw || raw.version !== 1 || typeof raw !== 'object') return base;
  try {
    const source = raw.player && typeof raw.player === 'object' ? raw.player : {};
    const srcStats = source.stats && typeof source.stats === 'object' ? source.stats : {};
    const stats = { ...base.player.stats };
    for (const key of Object.keys(stats)) stats[key] = number(srcStats[key], stats[key], key === 'contractBonus' ? 0 : 0, key === 'contractBonus' ? 2 : 1000000);
    stats.maxHp = clamp(stats.maxHp, 1, 1000000);
    stats.maxEnergy = clamp(stats.maxEnergy, 1, 1000000);
    stats.hp = clamp(stats.hp, 0, stats.maxHp);
    stats.energy = clamp(stats.energy, 0, stats.maxEnergy);

    const rawInventory = source.inventory && typeof source.inventory === 'object' ? source.inventory : {};
    const inventory = {};
    for (const id of Object.keys(ITEMS)) inventory[id] = number(rawInventory[id], 0, 0, 9999);
    const rawRep = source.reputation && typeof source.reputation === 'object' ? source.reputation : {};
    const reputation = Object.fromEntries(FACTIONS.map(f => [f.id, number(rawRep[f.id], 0, -10000, 10000)]));
    const rawEquipment = source.equipment && typeof source.equipment === 'object' ? source.equipment : {};
    const weapon = ITEMS[rawEquipment.weapon]?.type === 'arma' ? rawEquipment.weapon : 'pulse';
    const armor = ITEMS[rawEquipment.armor]?.type === 'armadura' ? rawEquipment.armor : null;
    const validFaction = FACTIONS.some(f => f.id === source.pledgedFaction) ? source.pledgedFaction : null;
    const skills = Array.isArray(source.skills) ? [...new Set(source.skills.filter(id => SKILLS.some(s => s.id === id)))].slice(0, SKILLS.length) : [];

    const knownQuests = new Set(QUESTS.map(q => q.id));
    const srcQuests = raw.quests && typeof raw.quests === 'object' ? raw.quests : {};
    const srcProgress = srcQuests.progress && typeof srcQuests.progress === 'object' ? srcQuests.progress : {};
    const completed = Array.isArray(srcQuests.completed) ? [...new Set(srcQuests.completed.filter(id => knownQuests.has(id)))].slice(0, QUESTS.length) : [];
    const active = knownQuests.has(srcQuests.active) && !completed.includes(srcQuests.active) ? srcQuests.active : null;
    const progress = Object.fromEntries(QUESTS.map(q => [q.id, number(srcProgress[q.id], 0, 0, 10000)]));
    progress.ghostKills = number(srcProgress.ghostKills, 0, 0, 10000);

    const knownDispatches = new Set(DISPATCHES.map(d => d.id));
    const srcDispatch = raw.dispatch && typeof raw.dispatch === 'object' ? raw.dispatch : {};
    const srcDispatchProgress = srcDispatch.progress && typeof srcDispatch.progress === 'object' ? srcDispatch.progress : {};
    const completedDispatches = Array.isArray(srcDispatch.completed) ? [...new Set(srcDispatch.completed.filter(id => knownDispatches.has(id)))].slice(0, DISPATCHES.length) : [];
    const activeDispatch = knownDispatches.has(srcDispatch.active) && !completedDispatches.includes(srcDispatch.active) ? srcDispatch.active : null;
    const dispatchProgress = Object.fromEntries(DISPATCHES.map(d => [d.id, number(srcDispatchProgress[d.id], 0, 0, d.objective.amount)]));

    const srcArena = raw.arena && typeof raw.arena === 'object' ? raw.arena : {};
    const arenaHistory = Array.isArray(srcArena.history) ? srcArena.history.filter(x => x && typeof x === 'object').map(x => ({
      score: number(x.score, 0, 0, 100000000), kills: number(x.kills, 0, 0, 1000), won: Boolean(x.won),
      date: typeof x.date === 'string' ? x.date.slice(0, 32) : ''
    })).sort((a, b) => b.score - a.score).slice(0, 10) : [];
    const srcWorld = raw.world && typeof raw.world === 'object' ? raw.world : {};
    const rawWeather = ['acidRain', 'clear'].includes(srcWorld.weather) ? srcWorld.weather : base.world.weather;
    const srcCombat = raw.combat && typeof raw.combat === 'object' ? raw.combat : {};
    const srcSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const srcSession = raw.session && typeof raw.session === 'object' ? raw.session : {};
    const srcLog = Array.isArray(raw.log) ? raw.log.filter(x => typeof x === 'string').slice(0, 30).map(x => x.slice(0, 500)) : [];

    return {
      version: 1,
      player: {
        name: typeof source.name === 'string' ? source.name.replace(/[<>]/g, '').trim().slice(0, 18) || 'GHOST' : 'GHOST',
        level: number(source.level, 1, 1, 10000), xp: number(source.xp, 0, 0, 100000000),
        skillPoints: number(source.skillPoints, 0, 0, 100000), credits: number(source.credits, 0, 0, 1000000000),
        x: number(source.x, 0, -1000000, 1000000), y: number(source.y, 0, -1000000, 1000000), rotation: number(source.rotation, 0, -Math.PI * 2, Math.PI * 2),
        stats, skills, equipment: { weapon, armor }, inventory, reputation, pledgedFaction: validFaction,
        kills: number(source.kills, 0, 0, 100000000), crafted: number(source.crafted, 0, 0, 100000000)
      },
      world: { ...base.world, minute: number(srcWorld.minute, base.world.minute, 0, 1440), weather: rawWeather,
        weatherTimer: number(srcWorld.weatherTimer, 0, 0, 110), seed: number(srcWorld.seed, base.world.seed, 0, 2147483647), zone: 'Distrito Cero', events: [] },
      quests: { active, progress, completed },
      dispatch: { active: activeDispatch, progress: dispatchProgress, completed: completedDispatches },
      arena: { bestScore: number(srcArena.bestScore, arenaHistory[0]?.score || 0, 0, 100000000), runs: number(srcArena.runs, 0, 0, 100000000), wins: number(srcArena.wins, 0, 0, 100000000), history: arenaHistory },
      combat: { cooldown: number(srcCombat.cooldown, 0, 0, 10), invulnerable: number(srcCombat.invulnerable, 0, 0, 10) },
      settings: { sound: Boolean(srcSettings.sound), showTutorial: srcSettings.showTutorial !== false,
        quality: ['auto', 'high', 'low'].includes(srcSettings.quality) ? srcSettings.quality : 'auto' },
      log: srcLog,
      session: { startedAt: number(srcSession.startedAt, Date.now(), 0, Number.MAX_SAFE_INTEGER) }
    };
  } catch {
    return base;
  }
}

export function loadState() {
  try { return normalizeState(JSON.parse(localStorage.getItem(SAVE_KEY))); }
  catch { return createState(); }
}
export function persist(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
export function itemCount(state, id) { return state.player.inventory[id] || 0; }
export function addItem(state, id, qty = 1) {
  if (!ITEMS[id] || !Number.isFinite(qty) || qty <= 0) return;
  state.player.inventory[id] = clamp((state.player.inventory[id] || 0) + Math.floor(qty), 0, 9999);
}
export function removeItem(state, id, qty = 1) {
  if (!Number.isInteger(qty) || qty <= 0 || itemCount(state, id) < qty) return false;
  state.player.inventory[id] -= qty;
  return true;
}
export function currentQuest(state) { return QUESTS.find(q => q.id === state.quests.active) || null; }
export function gainXp(state, amount) {
  const p = state.player;
  p.xp += Math.max(0, Math.floor(amount));
  let needed = p.level * 100;
  while (p.xp >= needed && p.level < 10000) {
    p.xp -= needed; p.level++; p.skillPoints++;
    p.stats.maxHp += 8; p.stats.hp = p.stats.maxHp;
    p.stats.maxEnergy += 4; p.stats.energy = p.stats.maxEnergy;
    needed = p.level * 100;
  }
}
export function completeQuest(state, id) {
  const q = QUESTS.find(x => x.id === id);
  if (!q || state.quests.completed.includes(id) || state.quests.active !== id) return false;
  state.quests.completed.push(id);
  state.player.credits += Math.round(q.reward.credits * (1 + state.player.stats.contractBonus));
  gainXp(state, q.reward.xp);
  for (const [item, count] of Object.entries(q.reward.items || {})) addItem(state, item, count);
  const next = QUESTS.find(x => !state.quests.completed.includes(x.id));
  state.quests.active = next?.id || null;
  return true;
}
export function factionData(state) {
  return FACTIONS.map(f => ({ ...f, rep: state.player.reputation[f.id] || 0 }));
}
