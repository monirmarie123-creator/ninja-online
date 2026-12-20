'use strict';
/*
 * SHINOBI LEGENDS — server-authoritative online 2D anime RPG (existing project, upgraded).
 * Rooms in memory (v1). All battle math/validation here; clients send intentions only.
 * Teams of 3 (main + 2 companions), speed turn order, crit/dodge, status effects,
 * ultimates, combined team attacks, hand-seal ninjutsu. Original content only.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const meta = require('./meta');

const PORT = parseInt(process.env.PORT || '3000', 10);
const TURN_MS = Math.max(5, parseInt(process.env.TURN_SECONDS || '45', 10)) * 1000;
const ROOM_TTL_MS = Math.max(1, parseInt(process.env.ROOM_TTL_MINUTES || '30', 10)) * 60 * 1000;
const RECONNECT_GRACE_MS = 90 * 1000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Seeded RNG (deterministic when GAME_SEED set — used by tests; otherwise random seed).
let rngState = (parseInt(process.env.GAME_SEED || '', 10) >>> 0) || crypto.randomInt(1, 2 ** 31);
function rand() { // mulberry32
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = n => Math.floor(rand() * n);

const ELEMENTS = ['fire', 'water', 'lightning', 'earth', 'wind'];
const COLORS = ['#e63946', '#4361ee', '#2a9d8f', '#7209b7', '#f77f00', '#22223b', '#ef476f', '#06d6a0'];
const SEALS = ['tiger', 'dragon', 'snake', 'bird', 'ram', 'horse', 'monkey', 'rat', 'ox', 'boar'];

// Companion pool (original). Roles: attacker / support / defender.
const COMPANIONS = [
  { id: 'kaito', name: 'كايتو', nameEn: 'Kaito', role: 'attacker', element: 'lightning', gender: 'male', color: '#4361ee' },
  { id: 'yuna', name: 'يونا', nameEn: 'Yuna', role: 'support', element: 'water', gender: 'female', color: '#2a9d8f' },
  { id: 'goro', name: 'غورو', nameEn: 'Goro', role: 'defender', element: 'earth', gender: 'male', color: '#f77f00' },
  { id: 'hana', name: 'هانا', nameEn: 'Hana', role: 'attacker', element: 'fire', gender: 'female', color: '#e63946' },
  { id: 'ren', name: 'رين', nameEn: 'Ren', role: 'support', element: 'wind', gender: 'male', color: '#06d6a0' },
  { id: 'saki', name: 'ساكي', nameEn: 'Saki', role: 'defender', element: 'water', gender: 'female', color: '#7209b7' },
];

// Skills per element: 3 ninjutsu tiers (hand seals + status), taijutsu, genjutsu, ultimate.
const SKILLS = {
  fire: {
    ninjutsu: [
      { id: 'fire1', name: 'كرة اللهب', nameEn: 'Flame Orb', icon: '🔥', level: 1, cost: 12, cooldown: 1, power: 1.5, status: 'burn', seals: ['tiger', 'horse', 'dragon'] },
      { id: 'fire2', name: 'تنين النار', nameEn: 'Fire Dragon', icon: '🐉', level: 3, cost: 22, cooldown: 2, power: 2.1, status: 'burn', seals: ['snake', 'tiger', 'monkey', 'dragon'] },
      { id: 'fire3', name: 'انفجار الشمس', nameEn: 'Sun Burst', icon: '☀️', level: 6, cost: 36, cooldown: 3, power: 3.0, status: 'burn', seals: ['horse', 'tiger', 'ram', 'dragon', 'bird'] },
    ],
    taijutsu: { id: 'fire-tai', name: 'قبضة اللهب', nameEn: 'Flame Fist', icon: '👊', level: 1, cost: 6, cooldown: 1, power: 1.35, status: 'defDown' },
    genjutsu: { id: 'fire-gen', name: 'وهم الجمر', nameEn: 'Ember Illusion', icon: '👁️', level: 2, cost: 14, cooldown: 3, power: 0.5, status: 'atkDown', stunChance: 0.35 },
    ultimate: { id: 'fire-ult', name: 'قلب البركان', nameEn: 'Volcano Heart', icon: '🌋', level: 4, cost: 45, cooldown: 4, power: 4.2, status: 'burn', seals: ['tiger', 'dragon', 'horse', 'snake', 'ram', 'bird'] },
  },
  water: {
    ninjutsu: [
      { id: 'water1', name: 'موجة الماء', nameEn: 'Water Wave', icon: '🌊', level: 1, cost: 12, cooldown: 1, power: 1.5, status: 'poison', seals: ['ox', 'snake', 'bird'] },
      { id: 'water2', name: 'دوامة الأعماق', nameEn: 'Deep Vortex', icon: '🌀', level: 3, cost: 22, cooldown: 2, power: 2.1, status: 'poison', seals: ['rat', 'ox', 'snake', 'bird'] },
      { id: 'water3', name: 'تسونامي القمر', nameEn: 'Moon Tsunami', icon: '🌙', level: 6, cost: 36, cooldown: 3, power: 3.0, status: 'poison', seals: ['bird', 'ox', 'rat', 'snake', 'dragon'] },
    ],
    taijutsu: { id: 'water-tai', name: 'ركلة التيار', nameEn: 'Current Kick', icon: '🦵', level: 1, cost: 6, cooldown: 1, power: 1.35, status: 'defDown' },
    genjutsu: { id: 'water-gen', name: 'ضباب الأحلام', nameEn: 'Dream Mist', icon: '🌫️', level: 2, cost: 14, cooldown: 3, power: 0.5, status: 'atkDown', stunChance: 0.35 },
    ultimate: { id: 'water-ult', name: 'غضب المحيط', nameEn: 'Ocean Wrath', icon: '🐋', level: 4, cost: 45, cooldown: 4, power: 4.2, status: 'poison', seals: ['ox', 'bird', 'snake', 'rat', 'dragon', 'horse'] },
  },
  lightning: {
    ninjutsu: [
      { id: 'lightning1', name: 'صاعقة البرق', nameEn: 'Lightning Bolt', icon: '⚡', level: 1, cost: 12, cooldown: 1, power: 1.5, status: 'stun', statusChance: 0.3, seals: ['monkey', 'rat', 'tiger'] },
      { id: 'lightning2', name: 'عاصفة الرعد', nameEn: 'Thunder Storm', icon: '⛈️', level: 3, cost: 22, cooldown: 2, power: 2.1, status: 'stun', statusChance: 0.35, seals: ['rat', 'monkey', 'dragon', 'tiger'] },
      { id: 'lightning3', name: 'حكم السماء', nameEn: 'Sky Judgment', icon: '🌩️', level: 6, cost: 36, cooldown: 3, power: 3.0, status: 'stun', statusChance: 0.4, seals: ['dragon', 'rat', 'monkey', 'bird', 'tiger'] },
    ],
    taijutsu: { id: 'lightning-tai', name: 'لكمة البرق', nameEn: 'Bolt Punch', icon: '👊', level: 1, cost: 6, cooldown: 1, power: 1.35, status: 'defDown' },
    genjutsu: { id: 'lightning-gen', name: 'وميض العقل', nameEn: 'Mind Flash', icon: '✨', level: 2, cost: 14, cooldown: 3, power: 0.5, status: 'atkDown', stunChance: 0.4 },
    ultimate: { id: 'lightning-ult', name: 'إله الرعد', nameEn: 'Thunder God', icon: '🔱', level: 4, cost: 45, cooldown: 4, power: 4.2, status: 'stun', statusChance: 0.5, seals: ['monkey', 'dragon', 'rat', 'tiger', 'bird', 'snake'] },
  },
  earth: {
    ninjutsu: [
      { id: 'earth1', name: 'أشواك الصخر', nameEn: 'Rock Spikes', icon: '🪨', level: 1, cost: 12, cooldown: 1, power: 1.5, status: 'defDown', seals: ['boar', 'ox', 'snake'] },
      { id: 'earth2', name: 'زلزال الأرض', nameEn: 'Earthquake', icon: '🌋', level: 3, cost: 22, cooldown: 2, power: 2.1, status: 'defDown', seals: ['snake', 'boar', 'ox', 'ram'] },
      { id: 'earth3', name: 'قبضة الجبل', nameEn: 'Mountain Fist', icon: '⛰️', level: 6, cost: 36, cooldown: 3, power: 3.0, status: 'defDown', seals: ['ox', 'boar', 'snake', 'dragon', 'ram'] },
    ],
    taijutsu: { id: 'earth-tai', name: 'ضربة الصخرة', nameEn: 'Boulder Strike', icon: '👊', level: 1, cost: 6, cooldown: 1, power: 1.35, status: 'defDown' },
    genjutsu: { id: 'earth-gen', name: 'ثقل الوهم', nameEn: 'Illusion Weight', icon: '🗿', level: 2, cost: 14, cooldown: 3, power: 0.5, status: 'atkDown', stunChance: 0.35 },
    ultimate: { id: 'earth-ult', name: 'انهيار القارة', nameEn: 'Continent Collapse', icon: '🌍', level: 4, cost: 45, cooldown: 4, power: 4.2, status: 'defDown', seals: ['boar', 'snake', 'ox', 'ram', 'dragon', 'tiger'] },
  },
  wind: {
    ninjutsu: [
      { id: 'wind1', name: 'شفرة الريح', nameEn: 'Wind Blade', icon: '🌪️', level: 1, cost: 12, cooldown: 1, power: 1.5, status: 'atkDown', seals: ['bird', 'horse', 'monkey'] },
      { id: 'wind2', name: 'إعصار السماء', nameEn: 'Sky Cyclone', icon: '🍃', level: 3, cost: 22, cooldown: 2, power: 2.1, status: 'atkDown', seals: ['horse', 'bird', 'ram', 'monkey'] },
      { id: 'wind3', name: 'رقصة العاصفة', nameEn: 'Storm Dance', icon: '💨', level: 6, cost: 36, cooldown: 3, power: 3.0, status: 'atkDown', seals: ['monkey', 'bird', 'horse', 'dragon', 'ram'] },
    ],
    taijutsu: { id: 'wind-tai', name: 'ركلة الإعصار', nameEn: 'Cyclone Kick', icon: '🦵', level: 1, cost: 6, cooldown: 1, power: 1.35, status: 'defDown' },
    genjutsu: { id: 'wind-gen', name: 'همس الريح', nameEn: 'Wind Whisper', icon: '🎐', level: 2, cost: 14, cooldown: 3, power: 0.5, status: 'atkDown', stunChance: 0.35 },
    ultimate: { id: 'wind-ult', name: 'عين الإعصار الأبدي', nameEn: 'Eternal Cyclone Eye', icon: '🌀', level: 4, cost: 45, cooldown: 4, power: 4.2, status: 'atkDown', seals: ['bird', 'monkey', 'horse', 'ram', 'dragon', 'snake'] },
  },
};

const STATUS_META = {
  burn: { icon: '🔥', name: 'حرق', nameEn: 'Burn', turns: 2, dot: 0.06 },
  poison: { icon: '☠️', name: 'سم', nameEn: 'Poison', turns: 3, dot: 0.045 },
  stun: { icon: '💫', name: 'صعق', nameEn: 'Stun', turns: 1 },
  shield: { icon: '🛡️', name: 'درع', nameEn: 'Shield', turns: 2 },
  atkUp: { icon: '⬆️', name: 'هجوم+', nameEn: 'ATK+', turns: 2 },
  atkDown: { icon: '⬇️', name: 'هجوم-', nameEn: 'ATK-', turns: 2 },
  defUp: { icon: '🧱', name: 'دفاع+', nameEn: 'DEF+', turns: 2 },
  defDown: { icon: '💔', name: 'دفاع-', nameEn: 'DEF-', turns: 2 },
};

const COOP_ENEMIES = [
  { key: 'minion', name: 'ذئب الظلال', nameEn: 'Shadow Wolf', icon: '🐺', role: 'attacker', gender: 'male', color: '#343a40', hp: 300, attack: 15, defense: 4, speed: 12, element: 'wind' },
  { key: 'elite', name: 'قائد الظلال', nameEn: 'Shadow Captain', icon: '🗡️', role: 'defender', gender: 'female', color: '#495057', hp: 420, attack: 18, defense: 7, speed: 10, element: 'earth' },
  { key: 'boss', name: 'ملك الظلال زاروث', nameEn: 'Zaroth, Shadow King', icon: '👹', role: 'attacker', gender: 'male', color: '#3a0ca3', hp: 780, attack: 23, defense: 6, speed: 11, element: 'fire' },
];

const rooms = new Map();
function randCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars[crypto.randomInt(chars.length)];
  return rooms.has(code) ? randCode() : code;
}
function uid() { return crypto.randomBytes(8).toString('hex'); }
function clampLevel(v) { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(20, Math.max(1, n)) : 1; }

function sanitizePlayer(input) {
  const p = input || {};
  const name = String(p.name || 'نينجا').trim().slice(0, 16) || 'نينجا';
  let team = Array.isArray(p.team) ? p.team.filter(id => COMPANIONS.some(c => c.id === id)) : [];
  team = [...new Set(team)].slice(0, 2);
  for (const c of COMPANIONS) { if (team.length >= 2) break; if (!team.includes(c.id)) team.push(c.id); }
  return {
    id: uid(), name,
    gender: p.gender === 'female' ? 'female' : 'male',
    element: ELEMENTS.includes(p.element) ? p.element : 'fire',
    color: COLORS.includes(p.color) ? p.color : COLORS[0],
    level: clampLevel(p.level),
    team, ready: false, connected: true, ws: null, disconnectTimer: null,
    combinedCooldown: 0,
  };
}

function statsFor(level, role) {
  const base = { maxHp: 110 + level * 14, maxChakra: 55 + level * 6, attack: 13 + level * 2, defense: 3 + Math.floor(level / 2), speed: 10 + Math.floor(level / 3), crit: 0.15, dodge: 0.08 };
  if (role === 'attacker') { base.attack = Math.round(base.attack * 1.15); base.speed += 3; base.crit = 0.2; }
  if (role === 'support') { base.maxHp = Math.round(base.maxHp * 0.92); base.maxChakra = Math.round(base.maxChakra * 1.25); base.speed += 1; }
  if (role === 'defender') { base.maxHp = Math.round(base.maxHp * 1.3); base.defense += 5; base.speed -= 2; base.dodge = 0.05; }
  return base;
}

function makeFighter(owner, def) {
  const s = statsFor(owner.level, def.role);
  return {
    id: def.id, ownerId: owner.id, side: owner.side, isMain: !!def.isMain,
    name: def.name, nameEn: def.nameEn || def.name, icon: def.icon || null,
    gender: def.gender, element: def.element, color: def.color, role: def.role,
    level: owner.level,
    maxHp: s.maxHp, hp: s.maxHp, maxChakra: s.maxChakra, chakra: Math.floor(s.maxChakra * 0.7),
    attackPower: s.attack, defense: s.defense, speed: s.speed, crit: s.crit, dodge: s.dodge,
    potions: 3, defending: false, chargeBonus: false, cooldowns: {}, statuses: {}, alive: true,
  };
}
function applyEquipBonuses(fighter, owner) {
  const b = owner && owner.equipBonuses;
  if (!b || !fighter.isMain) return fighter;
  fighter.maxHp += b.hp || 0; fighter.hp = fighter.maxHp;
  fighter.maxChakra += b.chakra || 0; fighter.chakra = Math.floor(fighter.maxChakra * 0.7);
  fighter.attackPower += b.attack || 0; fighter.defense += b.defense || 0;
  fighter.speed += b.speed || 0; fighter.crit += b.crit || 0; fighter.dodge += b.dodge || 0;
  return fighter;
}

function buildTeams(room) {
  room.fighters = [];
  room.players.forEach((p, i) => {
    p.side = (room.mode === 'coop' || room.mode === 'solo') ? 'players' : 'side' + i;
    p.combinedCooldown = 0;
    room.fighters.push(applyEquipBonuses(makeFighter(p, { id: p.id, name: p.name, gender: p.gender, element: p.element, color: p.color, role: 'attacker', isMain: true }), p));
    p.team.forEach((cid, j) => {
      const c = COMPANIONS.find(x => x.id === cid);
      room.fighters.push(makeFighter(p, { id: p.id + '-c' + (j + 1), name: c.name, nameEn: c.nameEn, gender: c.gender, element: c.element, color: c.color, role: c.role }));
    });
  });
  if (room.mode === 'coop' || room.mode === 'solo') {
    const lvlBonus = room.players.reduce((s, p) => s + p.level, 0);
    for (const e of COOP_ENEMIES) {
      const f = makeFighter({ id: 'enemies', level: Math.round(lvlBonus / 2), side: 'enemies' },
        { id: 'enemy-' + e.key, name: e.name, nameEn: e.nameEn, icon: e.icon, gender: e.gender, element: e.element, color: e.color, role: e.role });
      f.maxHp = e.hp + lvlBonus * 10;
      f.attackPower = e.attack + Math.floor(lvlBonus / 2); f.defense = e.defense; f.speed = e.speed;
      if (room.mode === 'solo') { const st = room.stage || 1; f.maxHp = Math.round(f.maxHp * (0.30 + st * 0.10)); f.attackPower = Math.max(6, Math.round(e.attack * (0.55 + st * 0.12))); }
      f.hp = f.maxHp;
      f.ownerId = null; f.isEnemy = true;
      room.fighters.push(f);
    }
  }
}

function publicFighter(f) {
  return {
    id: f.id, ownerId: f.ownerId, side: f.side, isMain: f.isMain, isEnemy: !!f.isEnemy,
    name: f.name, nameEn: f.nameEn, icon: f.icon, gender: f.gender, element: f.element,
    color: f.color, role: f.role, level: f.level,
    hp: f.hp, maxHp: f.maxHp, chakra: f.chakra, maxChakra: f.maxChakra,
    attack: f.attackPower, defense: f.defense, speed: f.speed,
    potions: f.potions, defending: f.defending, chargeBonus: f.chargeBonus,
    cooldowns: f.cooldowns, alive: f.alive,
    statuses: Object.entries(f.statuses).map(([key, v]) => ({ key, icon: STATUS_META[key].icon, name: STATUS_META[key].name, nameEn: STATUS_META[key].nameEn, turns: v.turns, amount: v.amount || 0 })),
  };
}
function publicPlayer(p) {
  return { id: p.id, name: p.name, gender: p.gender, element: p.element, color: p.color, level: p.level, team: p.team, ready: p.ready, connected: p.connected, combinedCooldown: p.combinedCooldown || 0, title: p.title || null, rating: p.rating || null, summon: p.summon || null, summonUsed: !!p.summonUsed, accountId: p.accountId || null };
}
function publicState(room) {
  return {
    code: room.code, mode: room.mode, stage: room.stage || 1, phase: room.phase, battleId: room.battleId,
    players: room.players.map(publicPlayer),
    fighters: (room.fighters || []).map(publicFighter),
    enemies: (room.fighters || []).filter(f => f.isEnemy).map(publicFighter),
    turnFighterId: room.turnFighterId, turnOwnerId: room.turnOwnerId,
    turnOrder: room.turnOrder || [], round: room.round || 1,
    turnDeadline: room.turnDeadline, winner: room.winner, rewards: room.rewards,
    log: room.log.slice(-10), logEn: (room.logEn || []).slice(-10), ranked: !!room.ranked, events: room.pendingEvents || [], lastEvent: room.lastEvent,
    skills: SKILLS, companions: COMPANIONS, statusMeta: STATUS_META,
  };
}
function send(ws, obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function broadcast(room) {
  const msg = JSON.stringify({ type: 'state', state: publicState(room) });
  room.pendingEvents = [];
  for (const p of room.players) if (p.ws && p.ws.readyState === 1) p.ws.send(msg);
}
function fail(ws, message) { send(ws, { type: 'error', message }); }
function log(room, text, textEn) { room.log.push(text); (room.logEn = room.logEn || []).push(textEn || text); if (room.log.length > 60) { room.log.shift(); room.logEn.shift(); } }
function setEvent(room, ev) {
  room.eventSeq = (room.eventSeq || 0) + 1;
  const full = Object.assign({ seq: room.eventSeq }, ev);
  room.lastEvent = full;
  (room.pendingEvents = room.pendingEvents || []).push(full);
}
function clearTurnTimer(room) {
  if (room.turnTimer) { clearTimeout(room.turnTimer); room.turnTimer = null; }
  room.turnDeadline = null;
}
function armTurnTimer(room) {
  clearTurnTimer(room);
  if (room.phase !== 'battle' || !room.turnOwnerId) return;
  room.turnDeadline = Date.now() + TURN_MS;
  room.turnTimer = setTimeout(() => {
    if (room.phase !== 'battle') return;
    const fighter = room.fighters.find(f => f.id === room.turnFighterId);
    const owner = room.players.find(p => p.id === room.turnOwnerId);
    if (fighter && fighter.alive && owner) {
      log(room, `⏰ انتهى وقت ${fighter.name}، فاتخذ وضعية الدفاع.`, `⏰ ${fighter.nameEn || fighter.name} ran out of time and defended.`);
      applyAction(room, owner, { type: 'defend' }, true);
    }
  }, TURN_MS);
  if (room.turnTimer.unref) room.turnTimer.unref();
}

function startBattle(room) {
  room.phase = 'battle';
  room.battleId = uid();
  room.winner = null; room.rewards = null; room.log = []; room.logEn = []; room.rewardApplied = false; room.round = 1;
  room.players.forEach(p => { p.summonUsed = false; });
  buildTeams(room);
  log(room, room.mode === 'solo' ? '⚔️ بدأت مغامرتك الفردية! فريقك ضد الظلال.' : room.mode === 'coop' ? '⚔️ بدأت المهمة المشتركة! فريقاكما ضد الظلال.' : '⚔️ بدأت معركة الأرينا! فريق ضد فريق.', room.mode === 'solo' ? '⚔️ Your solo adventure started! Your team vs the shadows.' : room.mode === 'coop' ? '⚔️ Co-op mission started! Your teams vs the shadows.' : '⚔️ Arena battle started! Team vs team.');
  setEvent(room, { kind: 'start' });
  beginRound(room);
  advanceToHuman(room);
  broadcast(room);
}
function beginRound(room) {
  room.turnOrder = room.fighters.filter(f => f.alive)
    .sort((a, b) => b.speed - a.speed || (a.id < b.id ? -1 : 1))
    .map(f => f.id);
  room.turnPtr = 0;
  room.players.forEach(p => { if (p.combinedCooldown > 0) p.combinedCooldown -= 1; });
}
function finishBattle(room, winner) {
  room.phase = 'finished'; room.winner = winner;
  room.turnFighterId = null; room.turnOwnerId = null;
  clearTurnTimer(room);
  room.players.forEach(p => { p.ready = false; });
  if (room.mode === 'coop' || room.mode === 'solo') {
    room.rewards = winner === 'players' ? (room.mode === 'solo' ? { xp: 60, gold: 80 } : { xp: 80, gold: 110 }) : { xp: 12, gold: 8 };
    log(room, winner === 'players' ? '🏆 انتصر فريقك على الظلال!' : '💀 سقط فريقك... حاول مجددًا.', winner === 'players' ? '🏆 Your team defeated the shadows!' : '💀 Your team fell... try again.');
  } else {
    const champ = room.players.find(p => p.id === winner);
    room.rewards = { xp: 50, gold: 60 };
    log(room, champ ? `🏆 الفائز: فريق ${champ.name}!` : 'انتهت المعركة.', champ ? `🏆 Winner: team ${champ.name}!` : 'Battle over.');
  }
  const dow = new Date().getDay();
  if (dow === 5 || dow === 6 || dow === 0) { room.rewards = { xp: room.rewards.xp * 2, gold: room.rewards.gold * 2, weekend: true }; }
  setEvent(room, { kind: 'finish', winner });
  room.lastActivity = Date.now();
  meta.onBattleFinish(room, META_CTX);
  broadcast(room);
}
function checkEnd(room) {
  const sides = [...new Set(room.fighters.map(f => f.side))];
  const aliveSides = sides.filter(s => room.fighters.some(f => f.side === s && f.alive));
  if (aliveSides.length > 1) return false;
  if (room.mode === 'coop' || room.mode === 'solo') finishBattle(room, aliveSides[0] === 'players' ? 'players' : 'enemies');
  else {
    const champ = room.players.find(p => p.side === aliveSides[0]);
    finishBattle(room, champ ? champ.id : null);
  }
  return true;
}

function atkMul(f) { return (f.statuses.atkUp ? 1.25 : 1) * (f.statuses.atkDown ? 0.75 : 1); }
function defVal(f) { return Math.max(0, f.defense + (f.statuses.defUp ? 6 : 0) - (f.statuses.defDown ? 5 : 0)); }

function applyStatus(room, target, key) {
  if (!STATUS_META[key] || !target.alive) return;
  target.statuses[key] = { turns: STATUS_META[key].turns, amount: key === 'shield' ? Math.round(target.maxHp * 0.25) : 0 };
  log(room, `${STATUS_META[key].icon} ${target.name} أصيب بـ«${STATUS_META[key].name}».`, `${STATUS_META[key].icon} ${target.nameEn || target.name} is afflicted with ${STATUS_META[key].nameEn}.`);
}

function dealDamage(room, attacker, target, base, opts = {}) {
  if (!opts.noDodge && rand() < target.dodge) {
    log(room, `💨 ${target.name} تفادى هجوم ${attacker.name}!`, `💨 ${target.nameEn || target.name} dodged ${attacker.nameEn || attacker.name}'s attack!`);
    return { amount: 0, dodged: true, crit: false };
  }
  const crit = rand() < attacker.crit;
  let amount = base * atkMul(attacker) * (0.85 + rand() * 0.3);
  amount = Math.max(1, Math.round(amount - defVal(target)));
  if (crit) amount = Math.round(amount * 1.6);
  if (target.defending) amount = Math.max(1, Math.round(amount / 2));
  if (target.statuses.shield && target.statuses.shield.amount > 0) {
    const absorbed = Math.min(target.statuses.shield.amount, amount);
    target.statuses.shield.amount -= absorbed;
    amount -= absorbed;
    if (target.statuses.shield.amount <= 0) delete target.statuses.shield;
    if (absorbed) log(room, `🛡️ درع ${target.name} امتص ${absorbed} ضرر.`, `🛡️ ${target.nameEn || target.name}'s shield absorbed ${absorbed} damage.`);
  }
  target.hp = Math.max(0, target.hp - amount);
  if (target.hp <= 0) { target.alive = false; target.statuses = {}; log(room, `💀 سقط ${target.name}!`, `💀 ${target.nameEn || target.name} fell!`); }
  return { amount, dodged: false, crit };
}

function startFighterTurn(room, f) {
  f.defending = false;
  f.chakra = Math.min(f.maxChakra, f.chakra + 6);
  for (const k of Object.keys(f.cooldowns)) if (f.cooldowns[k] > 0) f.cooldowns[k] -= 1;
  // DoT ticks
  for (const key of ['burn', 'poison']) {
    if (f.statuses[key] && f.alive) {
      const dmg = Math.max(1, Math.round(f.maxHp * STATUS_META[key].dot));
      f.hp = Math.max(0, f.hp - dmg);
      log(room, `${STATUS_META[key].icon} ${f.name} تلقّى ${dmg} ضرر ${STATUS_META[key].name}.`, `${STATUS_META[key].icon} ${f.nameEn || f.name} took ${dmg} ${STATUS_META[key].nameEn} damage.`);
      setEvent(room, { kind: 'dot', actorId: f.id, targetId: f.id, amount: dmg, status: key });
      if (f.hp <= 0) { f.alive = false; f.statuses = {}; log(room, `💀 سقط ${f.name}!`, `💀 ${f.nameEn || f.name} fell!`); }
    }
  }
}
function endFighterTurn(room, f) {
  for (const key of Object.keys(f.statuses)) {
    f.statuses[key].turns -= 1;
    if (f.statuses[key].turns <= 0) delete f.statuses[key];
  }
}

// Advance pointer until a human-controlled fighter's turn (enemies act automatically).
function advanceToHuman(room) {
  let guard = 0;
  while (room.phase === 'battle' && guard++ < 200) {
    if (checkEnd(room)) return;
    if (room.turnPtr >= room.turnOrder.length) { room.round += 1; beginRound(room); continue; }
    const f = room.fighters.find(x => x.id === room.turnOrder[room.turnPtr]);
    if (!f || !f.alive) { room.turnPtr += 1; continue; }
    startFighterTurn(room, f);
    if (!f.alive) { endFighterTurn(room, f); room.turnPtr += 1; continue; }
    if (f.statuses.stun) {
      log(room, `💫 ${f.name} مصعوق وخسر دوره!`, `💫 ${f.nameEn || f.name} is stunned and lost the turn!`);
      setEvent(room, { kind: 'stun', actorId: f.id });
      endFighterTurn(room, f); room.turnPtr += 1; continue;
    }
    if (f.isEnemy) {
      enemyAct(room, f);
      endFighterTurn(room, f); room.turnPtr += 1; continue;
    }
    room.turnFighterId = f.id;
    room.turnOwnerId = f.ownerId;
    armTurnTimer(room);
    return;
  }
}

function enemyAct(room, enemy) {
  const targets = room.fighters.filter(f => f.alive && f.side !== enemy.side);
  if (!targets.length) return;
  const target = targets[randInt(targets.length)];
  const skills = SKILLS[enemy.element].ninjutsu.filter(s => enemy.chakra >= s.cost && !(enemy.cooldowns[s.id] > 0));
  if (skills.length && rand() < 0.45) {
    const skill = skills[skills.length - 1];
    enemy.chakra -= skill.cost;
    enemy.cooldowns[skill.id] = skill.cooldown + 1;
    const res = dealDamage(room, enemy, target, enemy.attackPower * skill.power);
    log(room, `${skill.icon} ${enemy.name} استخدم «${skill.name}» على ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `${skill.icon} ${enemy.nameEn || enemy.name} used ${skill.nameEn} on ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: 'skill', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, element: enemy.element, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon, seals: skill.seals });
    if (!res.dodged && target.alive && skill.status && rand() < (skill.statusChance || 1)) applyStatus(room, target, skill.status);
  } else {
    const res = dealDamage(room, enemy, target, enemy.attackPower);
    log(room, `${enemy.icon || '🗡️'} ${enemy.name} ضرب ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `${enemy.icon || '🗡️'} ${enemy.nameEn || enemy.name} hit ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: 'attack', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, element: enemy.element });
  }
}

function skillFor(fighter, action) {
  const cat = SKILLS[fighter.element];
  if (action.type === 'ninjutsu') return cat.ninjutsu.find(s => s.id === action.skillId) || null;
  if (action.type === 'taijutsu') return cat.taijutsu;
  if (action.type === 'genjutsu') return cat.genjutsu;
  if (action.type === 'ultimate') return cat.ultimate;
  return null;
}

function applyAction(room, player, action, forced) {
  if (room.phase !== 'battle') return 'المعركة لم تبدأ بعد.';
  if (room.turnOwnerId !== player.id) return 'ليس دورك الآن.';
  const fighter = room.fighters.find(f => f.id === room.turnFighterId);
  if (!fighter || !fighter.alive) return 'المقاتل سقط.';
  const type = action && action.type;
  const foes = room.fighters.filter(f => f.alive && f.side !== fighter.side);
  const allies = room.fighters.filter(f => f.alive && f.side === fighter.side);
  let target = foes.find(f => f.id === action.targetId) || foes[0] || null;
  let allyTarget = allies.find(f => f.id === action.targetId) || fighter;

  if (type === 'attack') {
    if (!target) return 'لا يوجد هدف.';
    const res = dealDamage(room, fighter, target, fighter.attackPower);
    log(room, `🗡️ ${fighter.name} هاجم ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `🗡️ ${fighter.nameEn || fighter.name} attacked ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: 'attack', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, element: fighter.element });
  } else if (['ninjutsu', 'taijutsu', 'genjutsu', 'ultimate'].includes(type)) {
    const skill = skillFor(fighter, action);
    if (!skill) return 'مهارة غير معروفة.';
    if (fighter.level < skill.level) return `هذه المهارة تُفتح في المستوى ${skill.level}.`;
    if ((fighter.cooldowns[skill.id] || 0) > 0) return 'المهارة في فترة تهدئة.';
    if (fighter.chakra < skill.cost) return 'شاكرا غير كافية! اشحن الشاكرا أولًا.';
    if (!target) return 'لا يوجد هدف.';
    fighter.chakra -= skill.cost;
    fighter.cooldowns[skill.id] = skill.cooldown + 1;
    let base = fighter.attackPower * skill.power;
    if (fighter.chargeBonus && type !== 'taijutsu') { base *= 1.35; fighter.chargeBonus = false; }
    const res = dealDamage(room, fighter, target, base);
    log(room, `${skill.icon} ${fighter.name} استخدم «${skill.name}» على ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}!`, `${skill.icon} ${fighter.nameEn || fighter.name} used ${skill.nameEn} on ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: type === 'ultimate' ? 'ultimate' : 'skill', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, element: fighter.element, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon, seals: skill.seals || null, category: type });
    if (!res.dodged && target.alive) {
      if (skill.status && rand() < (skill.statusChance || 1)) applyStatus(room, target, skill.status);
      if (skill.stunChance && rand() < skill.stunChance) applyStatus(room, target, 'stun');
    }
  } else if (type === 'combined') {
    if (!fighter.isMain) return 'الهجوم المشترك يقوده النينجا الرئيسي.';
    const companions = room.fighters.filter(f => f.ownerId === player.id && !f.isMain && f.alive);
    if (companions.length < 2) return 'الهجوم المشترك يحتاج رفيقين على قيد الحياة.';
    if (player.combinedCooldown > 0) return 'الهجوم المشترك في فترة تهدئة.';
    if (fighter.chakra < 30) return 'الهجوم المشترك يحتاج 30 شاكرا.';
    if (!target) return 'لا يوجد هدف.';
    fighter.chakra -= 30;
    player.combinedCooldown = 4;
    const teamAtk = room.fighters.filter(f => f.ownerId === player.id && f.alive).reduce((s, f) => s + f.attackPower, 0);
    const res = dealDamage(room, fighter, target, teamAtk * 1.5, { noDodge: true });
    log(room, `🌟 هجوم مشترك! فريق ${player.name} ضرب ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}!`, `🌟 Combined attack! Team ${player.name} hit ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}!`);
    setEvent(room, { kind: 'combined', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, element: fighter.element, skillName: 'الهجوم المشترك', skillNameEn: 'Combined Attack', icon: '🌟', teamIds: room.fighters.filter(f => f.ownerId === player.id && f.alive).map(f => f.id) });
    applyStatus(room, target, 'defDown');
  } else if (type === 'support') {
    if (fighter.role !== 'support') return 'مهارة الدعم للرفيق الداعم فقط.';
    if (fighter.chakra < 16) return 'شاكرا غير كافية للدعم.';
    fighter.chakra -= 16;
    if (action.mode === 'shield') {
      applyStatus(room, allyTarget, 'shield');
      applyStatus(room, allyTarget, 'defUp');
      log(room, `🛡️ ${fighter.name} منح ${allyTarget.name} درعًا ودفاعًا إضافيًا.`, `🛡️ ${fighter.nameEn || fighter.name} shielded ${allyTarget.nameEn || allyTarget.name}.`);
      setEvent(room, { kind: 'support', actorId: fighter.id, targetId: allyTarget.id, amount: 0, mode: 'shield', icon: '🛡️', skillName: 'درع الحليف', skillNameEn: 'Ally Shield' });
    } else {
      const heal = Math.round(allyTarget.maxHp * 0.32);
      allyTarget.hp = Math.min(allyTarget.maxHp, allyTarget.hp + heal);
      applyStatus(room, allyTarget, 'atkUp');
      log(room, `💚 ${fighter.name} عالج ${allyTarget.name} واستعاد ${heal} صحة وقوّى هجومه.`, `💚 ${fighter.nameEn || fighter.name} healed ${allyTarget.nameEn || allyTarget.name} for ${heal} HP and boosted attack.`);
      setEvent(room, { kind: 'support', actorId: fighter.id, targetId: allyTarget.id, amount: heal, mode: 'heal', icon: '💚', skillName: 'علاج الحليف', skillNameEn: 'Ally Heal' });
    }
  } else if (type === 'defend') {
    fighter.defending = true;
    fighter.chakra = Math.min(fighter.maxChakra, fighter.chakra + 8);
    log(room, `🛡️ ${fighter.name} اتخذ وضعية الدفاع.`, `🛡️ ${fighter.nameEn || fighter.name} took a defensive stance.`);
    setEvent(room, { kind: 'defend', actorId: fighter.id });
  } else if (type === 'item') {
    if (fighter.potions <= 0) return 'لا جرعات متبقية.';
    fighter.potions -= 1;
    const heal = Math.round(fighter.maxHp * 0.35);
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + heal);
    log(room, `🧪 ${fighter.name} شرب جرعة واستعاد ${heal} صحة.`, `🧪 ${fighter.nameEn || fighter.name} drank a potion and recovered ${heal} HP.`);
    setEvent(room, { kind: 'potion', actorId: fighter.id, targetId: fighter.id, amount: heal });
  } else if (type === 'charge') {
    const gain = Math.round(fighter.maxChakra * 0.45);
    fighter.chakra = Math.min(fighter.maxChakra, fighter.chakra + gain);
    fighter.chargeBonus = true;
    log(room, `💪 ${fighter.name} شحن الشاكرا بهالة زرقاء قوية (+${gain})! مهارته القادمة أقوى.`, `💪 ${fighter.nameEn || fighter.name} charged chakra with a blue aura (+${gain})! Next skill is stronger.`);
    setEvent(room, { kind: 'charge', actorId: fighter.id, amount: gain, element: fighter.element });
  } else if (type === 'summon') {
    const err = meta.summonAction(room, player, fighter, target, allies, { dealDamage, applyStatus, setEvent, log });
    if (err) return err;
  } else {
    return 'حركة غير معروفة.';
  }

  room.lastActivity = Date.now();
  endFighterTurn(room, fighter);
  room.turnPtr += 1;
  if (checkEnd(room)) return null;
  advanceToHuman(room);
  if (room.phase === 'battle') broadcast(room);
  return null;
}

function createRoom(mode, player, stage) {
  const room = {
    code: randCode(), mode: ['coop','solo'].includes(mode) ? mode : 'arena', stage: Math.min(3, Math.max(1, stage|0 || 1)), phase: 'lobby',
    players: [player], fighters: [], turnFighterId: null, turnOwnerId: null,
    turnOrder: [], turnPtr: 0, round: 1, turnTimer: null, turnDeadline: null,
    winner: null, rewards: null, battleId: null, log: [], logEn: [], ranked: false, rewardApplied: false, lastEvent: null,
    pendingEvents: [], eventSeq: 0, lastActivity: Date.now(),
  };
  rooms.set(room.code, room);
  return room;
}
function cleanupRooms() {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (!room.players.some(p => p.connected) && now - room.lastActivity > ROOM_TTL_MS) {
      clearTurnTimer(room); rooms.delete(code);
    }
  }
}
setInterval(cleanupRooms, 60 * 1000).unref();

const META_CTX = { send, fail, createRoom, sanitizePlayer, broadcast, publicState, log };
function handleMessage(ws, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return fail(ws, 'رسالة غير صالحة.'); }
  if (meta.handle(ws, msg, META_CTX)) return;
  const session = ws.session || {};

  if (msg.type === 'create_room') {
    const player = sanitizePlayer(msg.player);
    meta.attachToPlayer(ws, player);
    player.ws = ws;
    const room = createRoom(msg.mode, player, msg.stage);
    ws.session = { code: room.code, playerId: player.id };
    log(room, `👋 ${player.name} أنشأ الغرفة بفريقه. شارك الرمز مع صديقك!`, `👋 ${player.name} created the room. Share the code with your friend!`);
    send(ws, { type: 'room_created', code: room.code, playerId: player.id, state: publicState(room) });
    if (room.mode === 'solo') startBattle(room);
    return;
  }
  if (msg.type === 'join_room') {
    const code = String(msg.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return fail(ws, 'الغرفة غير موجودة. تأكد من الرمز.');
    if (room.players.length >= 2) return fail(ws, 'الغرفة ممتلئة (لاعبان كحد أقصى).');
    if (room.phase === 'battle') return fail(ws, 'المعركة بدأت بالفعل في هذه الغرفة.');
    const player = sanitizePlayer(msg.player);
    meta.attachToPlayer(ws, player);
    player.ws = ws;
    room.players.push(player);
    room.lastActivity = Date.now();
    ws.session = { code: room.code, playerId: player.id };
    log(room, `👋 ${player.name} انضم بفريقه إلى الغرفة!`, `👋 ${player.name} joined the room with their team!`);
    send(ws, { type: 'joined', code: room.code, playerId: player.id, state: publicState(room) });
    broadcast(room);
    return;
  }
  if (msg.type === 'reconnect') {
    const code = String(msg.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return fail(ws, 'الغرفة لم تعد موجودة.');
    const player = room.players.find(p => p.id === msg.playerId);
    if (!player) return fail(ws, 'لم يتم العثور على شخصيتك في الغرفة.');
    if (player.disconnectTimer) { clearTimeout(player.disconnectTimer); player.disconnectTimer = null; }
    player.ws = ws; player.connected = true;
    ws.session = { code: room.code, playerId: player.id };
    log(room, `🔌 ${player.name} عاد إلى اللعبة.`, `🔌 ${player.name} reconnected.`);
    send(ws, { type: 'joined', code: room.code, playerId: player.id, state: publicState(room) });
    broadcast(room);
    return;
  }

  const room = rooms.get(session.code);
  if (!room) return fail(ws, 'أنت لست في غرفة.');
  const player = room.players.find(p => p.id === session.playerId);
  if (!player) return fail(ws, 'جلسة غير صالحة.');

  if (msg.type === 'ready') {
    player.ready = !!msg.ready;
    room.lastActivity = Date.now();
    if (room.players.length === 2 && room.players.every(p => p.ready) && room.phase !== 'battle') startBattle(room);
    else broadcast(room);
    return;
  }
  if (msg.type === 'action') {
    const err = applyAction(room, player, msg.action || {});
    if (err) fail(ws, err);
    return;
  }
  if (msg.type === 'rematch') {
    if (room.phase !== 'finished') return fail(ws, 'المعركة لم تنتهِ بعد.');
    player.ready = true;
    log(room, `🔁 ${player.name} يريد مباراة أخرى!`, `🔁 ${player.name} wants a rematch!`);
    if (room.mode === 'solo' || (room.players.length === 2 && room.players.every(p => p.ready))) startBattle(room);
    else broadcast(room);
    return;
  }
  if (msg.type === 'leave') {
    room.players = room.players.filter(p => p.id !== player.id);
    ws.session = {};
    if (room.phase === 'battle') finishBattle(room, (room.mode === 'coop' || room.mode === 'solo') ? 'enemies' : (room.players[0] ? room.players[0].id : null));
    else broadcast(room);
    return;
  }
  if (msg.type === 'ping') { send(ws, { type: 'pong' }); return; }
  fail(ws, 'طلب غير معروف.');
}

function handleDisconnect(ws) {
  meta.onDisconnect(ws);
  const session = ws.session || {};
  const room = rooms.get(session.code);
  if (!room) return;
  const player = room.players.find(p => p.id === session.playerId);
  if (!player || player.ws !== ws) return;
  player.connected = false; player.ws = null;
  room.lastActivity = Date.now();
  log(room, `📴 انقطع اتصال ${player.name}. بانتظار عودته...`, `📴 ${player.name} disconnected. Waiting for return...`);
  broadcast(room);
  player.disconnectTimer = setTimeout(() => {
    if (player.connected) return;
    room.players = room.players.filter(p => p.id !== player.id);
    if (room.phase === 'battle') finishBattle(room, (room.mode === 'coop' || room.mode === 'solo') ? 'enemies' : (room.players[0] ? room.players[0].id : null));
    else broadcast(room);
  }, RECONNECT_GRACE_MS);
  if (player.disconnectTimer.unref) player.disconnectTimer.unref();
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, game: 'SHINOBI LEGENDS', rooms: rooms.size, accounts: Object.keys(meta._db().accounts).length, uptime: Math.round(process.uptime()) }));
    return;
  }
  let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  filePath = path.normalize(path.join(PUBLIC_DIR, filePath));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('غير موجود'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  ws.session = {};
  ws.on('message', raw => {
    try { handleMessage(ws, raw.toString()); }
    catch (e) { console.error(e); fail(ws, 'حدث خطأ في الخادم.'); }
  });
  ws.on('close', () => handleDisconnect(ws));
  ws.on('error', () => {});
});
if (require.main === module) {
  server.listen(PORT, () => console.log(`🥷 SHINOBI LEGENDS listening on http://localhost:${PORT}`));
}
module.exports = { server, rooms, SKILLS, COMPANIONS };
