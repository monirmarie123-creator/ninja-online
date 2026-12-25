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
// Element advantage cycle: fire>wind>lightning>earth>water>fire (+20% / -20%)
const ELEMENT_BEATS = { fire: 'wind', wind: 'lightning', lightning: 'earth', earth: 'water', water: 'fire' };
function elementAdvantage(atkEl, defEl) {
  if (ELEMENT_BEATS[atkEl] === defEl) return { mul: 1.2, kind: 'super' };
  if (ELEMENT_BEATS[defEl] === atkEl) return { mul: 0.8, kind: 'resisted' };
  return { mul: 1, kind: null };
}
const ARENA_BY_MISSION = { training:'dojo', teacher:'dojo', bandit:'grass', scout:'grass', thief:'festival', wolf:'grass', guard:'temple', captain:'rocky', pirate:'rocky', assassin:'festival', oni:'rocky', dragon:'festival', zaroth:'temple', 'hunt-wolf':'grass', 'hunt-oni':'rocky', 'hunt-dragon':'festival', 'hunt-duo':'temple' };
const COLORS = ['#e63946', '#4361ee', '#2a9d8f', '#7209b7', '#f77f00', '#22223b', '#ef476f', '#06d6a0'];
const SEALS = ['rat','ox','tiger','hare','dragon','snake','horse','ram','monkey','bird','dog','boar']; // 12 zodiac seals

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

const SOLO_MISSIONS = [
  { stage: 0, id: 'training', key: 'dummy', kind: 'dummy', name: 'دمية التدريب الثابتة', nameEn: 'Training Dummy', icon: '🎯', role: 'defender', gender: 'male', color: '#8d6e63', hp: 95, attack: 0, defense: 1, speed: 1, element: 'earth', reward: { xp: 30, gold: 40 } },
  { stage: 0, id: 'teacher', key: 'teacher', kind: 'teacher', name: 'المعلم رينجي', nameEn: 'Teacher Renji', icon: '🏫', role: 'support', gender: 'male', color: '#2a9d8f', hp: 150, attack: 6, defense: 3, speed: 8, element: 'wind', reward: { xp: 45, gold: 55 } },
  { stage: 1, id: 'bandit', key: 'bandit', name: 'زعيم قطاع الطرق', nameEn: 'Bandit Chief', icon: '🪓', role: 'attacker', gender: 'male', color: '#7f4f24', hp: 125, attack: 10, defense: 3, speed: 11, element: 'earth', reward: { xp: 55, gold: 85 } },
  { stage: 2, id: 'thief', key: 'thief', name: 'لص الفوانيس', nameEn: 'Lantern Thief', icon: '🏮', role: 'attacker', gender: 'female', color: '#7209b7', hp: 145, attack: 12, defense: 3, speed: 16, element: 'wind', reward: { xp: 70, gold: 110 } },
  { stage: 4, id: 'pirate', key: 'pirate', name: 'قبطانة القراصنة', nameEn: 'Pirate Captain', icon: '🏴‍☠️', role: 'attacker', gender: 'female', color: '#023e8a', hp: 255, attack: 16, defense: 6, speed: 12, element: 'water', reward: { xp: 115, gold: 175 } },
  { stage: 5, id: 'assassin', key: 'assassin', name: 'مغتال عشيرة الظلال', nameEn: 'Shadow Assassin', icon: '🌑', role: 'attacker', gender: 'male', color: '#22223b', hp: 285, attack: 19, defense: 5, speed: 17, element: 'lightning', reward: { xp: 145, gold: 200 } },
  { stage: 6, id: 'dragon', key: 'dragon', kind: 'legendary', name: 'تنين القمر الأسطوري', nameEn: 'Legendary Moon Dragon', icon: '🐉', role: 'attacker', gender: 'male', color: '#9d0208', hp: 520, attack: 21, defense: 8, speed: 10, element: 'fire', reward: { xp: 210, gold: 300 } },
  { stage: 1, id: 'scout', key: 'scout', name: 'كشاف الظلال', nameEn: 'Shadow Scout', icon: '🥷', role: 'attacker', gender: 'male', color: '#2d6a4f', hp: 110, attack: 9, defense: 3, speed: 13, element: 'wind', reward: { xp: 45, gold: 60 } },
  { stage: 2, id: 'wolf', key: 'minion', name: 'ذئب الظلال', nameEn: 'Shadow Wolf', icon: '🐺', role: 'attacker', gender: 'male', color: '#343a40', hp: 155, attack: 12, defense: 4, speed: 14, element: 'wind', reward: { xp: 60, gold: 80 } },
  { stage: 3, id: 'guard', key: 'guard', name: 'حارس الظلال', nameEn: 'Shadow Guard', icon: '🛡️', role: 'defender', gender: 'male', color: '#495057', hp: 215, attack: 13, defense: 8, speed: 9, element: 'earth', reward: { xp: 80, gold: 105 } },
  { stage: 4, id: 'captain', key: 'elite', name: 'قائد الظلال', nameEn: 'Shadow Captain', icon: '🗡️', role: 'defender', gender: 'female', color: '#6a040f', hp: 265, attack: 16, defense: 7, speed: 11, element: 'fire', reward: { xp: 105, gold: 140 } },
  { stage: 5, id: 'oni', key: 'oni', name: 'أوني الظلال', nameEn: 'Shadow Oni', icon: '👹', role: 'attacker', gender: 'male', color: '#9d0208', hp: 345, attack: 19, defense: 6, speed: 9, element: 'earth', reward: { xp: 135, gold: 180 } },
  { stage: 6, id: 'zaroth', key: 'boss', name: 'ملك الظلال زاروث', nameEn: 'Zaroth, Shadow King', icon: '👑', role: 'attacker', gender: 'female', color: '#3a0ca3', hp: 465, attack: 22, defense: 8, speed: 12, element: 'fire', reward: { xp: 180, gold: 250 } },
  // Hunting House boss ladder (graded, huge monsters, double-boss finale)
  { stage: 3, id: 'hunt-wolf', key: 'minion', kind: 'legendary', hunt: 1, name: 'ذئب الصيد العملاق', nameEn: 'Giant Hunt Wolf', icon: '🐺', role: 'attacker', gender: 'male', color: '#343a40', hp: 340, attack: 15, defense: 5, speed: 13, element: 'wind', reward: { xp: 150, gold: 220 } },
  { stage: 5, id: 'hunt-oni', key: 'oni', kind: 'legendary', hunt: 2, name: 'أوني بيت الصيد', nameEn: 'Hunting House Oni', icon: '👹', role: 'attacker', gender: 'male', color: '#9d0208', hp: 520, attack: 20, defense: 8, speed: 9, element: 'earth', reward: { xp: 230, gold: 340 } },
  { stage: 6, id: 'hunt-dragon', key: 'dragon', kind: 'legendary', hunt: 3, name: 'تنين بيت الصيد الأسطوري', nameEn: 'Legendary Hunting Dragon', icon: '🐉', role: 'attacker', gender: 'male', color: '#9d0208', hp: 720, attack: 24, defense: 9, speed: 10, element: 'fire', reward: { xp: 340, gold: 520 } },
  { stage: 6, id: 'hunt-duo', key: 'boss', kind: 'legendary', hunt: 4, duo: 'oni', name: 'زاروث والأوني معًا', nameEn: 'Zaroth & the Oni (Double Boss)', icon: '👑', role: 'attacker', gender: 'female', color: '#3a0ca3', hp: 560, attack: 22, defense: 8, speed: 12, element: 'fire', reward: { xp: 460, gold: 700 } },
];
const NPC_TEAM_ENEMIES = [
  { key: 'bandit', name: 'قاطع طريق', nameEn: 'Road Bandit', icon: '🪓', role: 'attacker', gender: 'male', color: '#7f4f24', element: 'earth' },
  { key: 'thief', name: 'لصة الظلال', nameEn: 'Shadow Thief', icon: '🏮', role: 'attacker', gender: 'female', color: '#7209b7', element: 'wind' },
  { key: 'pirate', name: 'قرصان الساحل', nameEn: 'Coast Pirate', icon: '🏴‍☠️', role: 'defender', gender: 'male', color: '#023e8a', element: 'water' },
  { key: 'assassin', name: 'مغتال صامت', nameEn: 'Silent Assassin', icon: '🌑', role: 'attacker', gender: 'female', color: '#22223b', element: 'lightning' },
  { key: 'scout', name: 'كشاف الظلال', nameEn: 'Shadow Scout', icon: '🥷', role: 'attacker', gender: 'male', color: '#2d6a4f', element: 'wind' },
  { key: 'guard', name: 'حارس الظلال', nameEn: 'Shadow Guard', icon: '🛡️', role: 'defender', gender: 'male', color: '#495057', element: 'earth' },
  { key: 'captain', name: 'قائدة الظلال', nameEn: 'Shadow Captain', icon: '🗡️', role: 'defender', gender: 'female', color: '#6a040f', element: 'fire' },
  { key: 'wolf', name: 'ذئب الظلال', nameEn: 'Shadow Wolf', icon: '🐺', role: 'attacker', gender: 'male', color: '#343a40', element: 'wind' },
];
const DIFFICULTIES = {
  easy: { hp: 0.75, attack: 0.8, reward: 0.8 },
  normal: { hp: 1, attack: 1, reward: 1 },
  hard: { hp: 1.35, attack: 1.22, reward: 1.6 },
};

const rooms = new Map();
const errorLog = []; // ring buffer for connection/battle diagnostics (order 9)
function logError(where, message) { errorLog.push({ at: Date.now(), where, message: String(message).slice(0, 200) }); if (errorLog.length > 100) errorLog.shift(); console.error('[shinobi]', where, message); }
// Open-world real presence (server-validated, zone interest management)
const WORLD_W = 2600;
const worldPlayers = new Map(); // ws -> presence
const worldParties = new Map(); // partyId -> {id, leaderWs, members:Set<ws>}
const worldObjects = [
  { id:'herb-v1', zone:'village', x:760, kind:'herb', icon:'🌿', name:'عشبة الشاكرا', nameEn:'Chakra Herb', gold:25, xp:10, availableAt:0 },
  { id:'chest-v1', zone:'village', x:2050, kind:'chest', icon:'🎁', name:'صندوق القرية', nameEn:'Village Chest', gold:90, xp:25, availableAt:0 },
  { id:'herb-f1', zone:'forest', x:520, kind:'herb', icon:'🌿', name:'عشبة الغابة', nameEn:'Forest Herb', gold:35, xp:15, availableAt:0 },
  { id:'herb-f2', zone:'forest', x:1780, kind:'herb', icon:'🍄', name:'فطر القمر', nameEn:'Moon Mushroom', gold:45, xp:20, availableAt:0 },
  { id:'chest-f1', zone:'forest', x:2380, kind:'chest', icon:'💎', name:'كنز الغابة', nameEn:'Forest Treasure', gold:160, xp:45, availableAt:0 },
];
let worldDirty = new Set();
function aiTierFor(room, fighter) {
  if (fighter && (fighter.kind === 'legendary' || ['boss','dragon','oni'].includes(fighter.artKey))) return 'boss';
  return (room && room.difficulty) || 'normal'; // easy | normal | hard
}
function bossPhaseFor(fighter) { const r = fighter.hp / Math.max(1, fighter.maxHp); return r <= 0.3 ? 3 : r <= 0.6 ? 2 : 1; }
function isBossFighter(f) { return !!(f && f.isEnemy && (f.kind === 'legendary' || ['boss','dragon','oni'].includes(f.artKey))); }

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
    loadout: Array.isArray(p.loadout) ? [...new Set(p.loadout.filter(x => typeof x === 'string'))].slice(0, 3) : [],
    soloCompanion: !!p.soloCompanion,
    soloCompanionId: COMPANIONS.some(c => c.id === p.soloCompanionId) ? p.soloCompanionId : team[0],
    elementPoints: (() => { const raw = p.elementPoints || {}; const out = {}; let total = 0; for (const el of ELEMENTS) { out[el] = Math.min(30, Math.max(0, parseInt(raw[el], 10) || 0)); total += out[el]; } const cap = Math.max(0, (clampLevel(p.level) - 1) * 3); if (total > cap) { let excess = total - cap; for (const el of ELEMENTS) { const cut = Math.min(out[el], excess); out[el] -= cut; excess -= cut; if (!excess) break; } } return out; })(),
    petEnabled: !!p.petEnabled, petLevel: Math.min(20, Math.max(1, parseInt(p.petLevel, 10) || 1)),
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
    loadout: def.isMain ? (owner.loadout || []) : [], isPet: !!def.isPet, petStage: def.petStage || null, isNpc: !!def.isNpc, artKey: def.artKey || null, kind: def.kind || null, potions: 3, defending: false, chargeBonus: false, cooldowns: {}, statuses: {}, alive: true, lastAiAction: null, bossPhase: 1, telegraph: false, aiTier: null,
  };
}
function applyEquipBonuses(fighter, owner) {
  if (fighter.isMain && owner && owner.elementPoints) {
    const pts = owner.elementPoints;
    fighter.attackPower += pts.fire || 0;
    fighter.maxHp += (pts.water || 0) * 8 + (pts.earth || 0) * 6; fighter.hp = fighter.maxHp;
    fighter.maxChakra += (pts.water || 0) * 2; fighter.chakra = Math.floor(fighter.maxChakra * 0.7);
    fighter.speed += Math.floor((pts.lightning || 0) / 2) + Math.floor((pts.wind || 0) / 3);
    fighter.crit += (pts.lightning || 0) * 0.004;
    fighter.defense += Math.floor((pts.earth || 0) / 2);
    fighter.dodge += (pts.wind || 0) * 0.004;
  }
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
    p.side = (room.mode === 'coop' || room.mode === 'solo' || room.mode === 'team') ? 'players' : 'side' + i;
    p.combinedCooldown = 0;
    room.fighters.push(applyEquipBonuses(makeFighter(p, { id: p.id, name: p.name, gender: p.gender, element: p.element, color: p.color, role: 'attacker', isMain: true }), p));
    let companionIds;
    if (room.mode === 'solo') companionIds = p.soloCompanion ? [p.soloCompanionId || p.team[0]] : [];
    else if (room.mode === 'team') {
      // Offline team: 2 RANDOM NPC teammates, auto-selected (not the player's online team picks).
      const pool = [...COMPANIONS];
      companionIds = [];
      while (companionIds.length < 2 && pool.length) companionIds.push(pool.splice(randInt(pool.length), 1)[0].id);
      room.npcTeam = companionIds;
    } else companionIds = p.team;
    companionIds.forEach((cid, j) => {
      const c = COMPANIONS.find(x => x.id === cid);
      if (c) room.fighters.push(makeFighter(p, { id: p.id + '-c' + (j + 1), name: c.name, nameEn: c.nameEn, gender: c.gender, element: c.element, color: c.color, role: c.role, isNpc: room.mode === 'team', artKey: c.id }));
    });
  });
  if (room.mode === 'solo' && room.players[0] && room.players[0].petEnabled && room.players[0].level >= 5) {
    const owner = room.players[0];
    const petLevel = owner.petLevel || 1;
    const petStage = petLevel >= 10 ? 3 : petLevel >= 5 ? 2 : 1;
    const pet = makeFighter(owner, { id: owner.id + '-pet', name: 'لوما ثعلب القمر', nameEn: 'Luma, Moon Fox', icon: '🦊', gender: 'female', element: 'wind', color: '#2a9d8f', role: 'support', isPet: true, petStage });
    pet.level = petLevel;
    pet.maxHp = 75 + petLevel * 17; pet.hp = pet.maxHp;
    pet.attackPower = 8 + petLevel * 2; pet.defense = 3 + Math.floor(petLevel / 2); pet.speed = 15;
    room.fighters.push(pet);
  }
  if (room.mode === 'solo') {
    const mission = SOLO_MISSIONS.find(m => m.id === room.missionId) || SOLO_MISSIONS[Math.min(6, Math.max(1, room.stage || 1)) - 1];
    const diff = DIFFICULTIES[room.difficulty] || DIFFICULTIES.normal;
    const playerLevel = room.players[0] ? room.players[0].level : 1;
    const f = makeFighter({ id: 'enemies', level: playerLevel, side: 'enemies' },
      { id: 'enemy-' + mission.key, name: mission.name, nameEn: mission.nameEn, icon: mission.icon, gender: mission.gender, element: mission.element, color: mission.color, role: mission.role, artKey: mission.key, kind: mission.kind || null });
    f.maxHp = Math.round((mission.hp + playerLevel * 9) * diff.hp * (1 + Math.max(0, room.players.length - 1) * 0.65)); f.aiTier = aiTierFor(room, f); f.bossPhase = 1;
    f.attackPower = Math.max(5, Math.round((mission.attack + Math.floor(playerLevel / 2)) * diff.attack));
    f.defense = mission.defense; f.speed = mission.speed; f.hp = f.maxHp;
    f.ownerId = null; f.isEnemy = true;
    room.fighters.push(f);
    if (mission.duo) { // double-boss fight: second huge boss joins
      const d = makeFighter({ id: 'enemies', level: playerLevel, side: 'enemies' },
        { id: 'enemy-duo-' + mission.duo, name: 'أوني الظلال', nameEn: 'Shadow Oni', icon: '👹', gender: 'male', element: 'earth', color: '#9d0208', role: 'attacker', artKey: mission.duo, kind: 'legendary' });
      d.maxHp = Math.round((380 + playerLevel * 9) * diff.hp); d.hp = d.maxHp; d.aiTier = 'boss';
      d.attackPower = Math.max(5, Math.round((18 + Math.floor(playerLevel / 2)) * diff.attack));
      d.defense = 7; d.speed = 9; d.ownerId = null; d.isEnemy = true;
      room.fighters.push(d);
    }
  } else if (room.mode === 'coop') {
    const lvlBonus = room.players.reduce((sum, p) => sum + p.level, 0);
    for (const e of COOP_ENEMIES) {
      const f = makeFighter({ id: 'enemies', level: Math.round(lvlBonus / 2), side: 'enemies' },
        { id: 'enemy-' + e.key, name: e.name, nameEn: e.nameEn, icon: e.icon, gender: e.gender, element: e.element, color: e.color, role: e.role, artKey: e.key });
      f.maxHp = e.hp + lvlBonus * 10;
      f.attackPower = e.attack + Math.floor(lvlBonus / 2); f.defense = e.defense; f.speed = e.speed;
      f.hp = f.maxHp; f.aiTier = aiTierFor(room, f);
      f.ownerId = null; f.isEnemy = true;
      room.fighters.push(f);
    }
  } else if (room.mode === 'team') {
    // Offline team: random NPC enemy team of 3, scaled to the player.
    const playerLevel = room.players[0] ? room.players[0].level : 1;
    const pool = [...NPC_TEAM_ENEMIES];
    const picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice(randInt(pool.length), 1)[0]);
    room.npcEnemies = picks.map(e => e.key);
    picks.forEach((e, j) => {
      const f = makeFighter({ id: 'enemies', level: playerLevel, side: 'enemies' },
        { id: 'enemy-npc-' + j + '-' + e.key, name: e.name, nameEn: e.nameEn, icon: e.icon, gender: e.gender, element: e.element, color: e.color, role: e.role, artKey: e.key });
      f.maxHp = Math.round((150 + playerLevel * 16) * (e.role === 'defender' ? 1.25 : 1));
      f.attackPower = 10 + Math.floor(playerLevel * 1.2);
      f.hp = f.maxHp; f.aiTier = aiTierFor(room, f);
      f.ownerId = null; f.isEnemy = true;
      room.fighters.push(f);
    });
  }
}

function publicFighter(f) {
  return {
    id: f.id, ownerId: f.ownerId, side: f.side, isMain: f.isMain, isEnemy: !!f.isEnemy, isNpc: !!f.isNpc, artKey: f.artKey || null, kind: f.kind || null,
    name: f.name, nameEn: f.nameEn, icon: f.icon, isPet: !!f.isPet, petStage: f.petStage || null, gender: f.gender, element: f.element,
    color: f.color, role: f.role, level: f.level,
    hp: f.hp, maxHp: f.maxHp, chakra: f.chakra, maxChakra: f.maxChakra,
    attack: f.attackPower, defense: f.defense, speed: f.speed,
    potions: f.potions, defending: f.defending, chargeBonus: f.chargeBonus, isBoss: isBossFighter(f), bossPhase: isBossFighter(f) ? bossPhaseFor(f) : null, telegraph: !!f.telegraph, aiTier: f.aiTier || null,
    cooldowns: f.cooldowns, alive: f.alive,
    statuses: Object.entries(f.statuses).map(([key, v]) => ({ key, icon: STATUS_META[key].icon, name: STATUS_META[key].name, nameEn: STATUS_META[key].nameEn, turns: v.turns, amount: v.amount || 0 })),
  };
}
function publicPlayer(p) {
  return { id: p.id, name: p.name, gender: p.gender, element: p.element, color: p.color, level: p.level, team: p.team, loadout: p.loadout || [], soloCompanion: !!p.soloCompanion, soloCompanionId: p.soloCompanionId || null, elementPoints: (() => { const raw = p.elementPoints || {}; const out = {}; let total = 0; for (const el of ELEMENTS) { out[el] = Math.min(30, Math.max(0, parseInt(raw[el], 10) || 0)); total += out[el]; } const cap = Math.max(0, (clampLevel(p.level) - 1) * 3); if (total > cap) { let excess = total - cap; for (const el of ELEMENTS) { const cut = Math.min(out[el], excess); out[el] -= cut; excess -= cut; if (!excess) break; } } return out; })(),
    petEnabled: !!p.petEnabled, petLevel: p.petLevel || 1, elementPoints: p.elementPoints || {}, ready: p.ready, connected: p.connected, combinedCooldown: p.combinedCooldown || 0, title: p.title || null, rating: p.rating || null, summon: p.summon || null, summonUsed: !!p.summonUsed, accountId: p.accountId || null };
}
function publicState(room) {
  return {
    code: room.code, mode: room.mode, hostId: room.hostId || (room.players[0] && room.players[0].id) || null, maxPlayers: room.maxPlayers || 2, arena: room.arena || 'dojo', elementBeats: ELEMENT_BEATS, npcTeam: room.npcTeam || null, npcEnemies: room.npcEnemies || null, stage: room.stage || 1, missionId: room.missionId || null, difficulty: room.difficulty || 'normal', soloMissions: SOLO_MISSIONS, phase: room.phase, battleId: room.battleId,
    players: room.players.map(publicPlayer),
    fighters: (room.fighters || []).map(publicFighter),
    enemies: (room.fighters || []).filter(f => f.isEnemy).map(publicFighter),
    turnFighterId: room.turnFighterId, turnOwnerId: room.turnOwnerId,
    turnOrder: room.turnOrder || [], round: room.round || 1,
    turnDeadline: room.turnDeadline, winner: room.winner, rewards: room.rewards,
    log: room.log.slice(-10), logEn: (room.logEn || []).slice(-10), ranked: !!room.ranked, events: room.pendingEvents || [], lastEvent: room.lastEvent,
    skills: SKILLS, companions: COMPANIONS, statusMeta: STATUS_META, seals: SEALS, sealChallenge: room.sealChallenge ? { id: room.sealChallenge.id, ownerId: room.sealChallenge.ownerId, fighterId: room.sealChallenge.fighterId, skillId: room.sealChallenge.skillId, skillName: room.sealChallenge.skillName, skillNameEn: room.sealChallenge.skillNameEn, icon: room.sealChallenge.icon, sequence: room.sealChallenge.sequence, progress: room.sealChallenge.progress, errors: room.sealChallenge.errors, deadline: room.sealChallenge.deadline, durationMs: room.sealChallenge.durationMs, lastResult: room.sealChallenge.lastResult || null } : null,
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
  log(room, room.mode === 'solo' ? '⚔️ بدأت مواجهة فردية 1 ضد 1! أنت وحدك ضد عدوك.' : room.mode === 'team' ? '👥 بدأ قتال الفريق دون أونلاين! رفيقان NPC عشوائيان معك ضد فريق أعداء NPC.' : room.mode === 'coop' ? '⚔️ بدأت المهمة المشتركة! فريقاكما ضد الظلال.' : '⚔️ بدأت معركة الأرينا! فريق ضد فريق.', room.mode === 'solo' ? '⚔️ Solo 1v1 started! You alone against your enemy.' : room.mode === 'team' ? '👥 Offline team battle started! Two random NPC teammates with you vs an NPC enemy team.' : room.mode === 'coop' ? '⚔️ Co-op mission started! Your teams vs the shadows.' : '⚔️ Arena battle started! Team vs team.');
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
  if (room.sealChallenge) { clearTimeout(room.sealChallenge.timer); room.sealChallenge = null; }
  room.phase = 'finished'; room.winner = winner;
  room.turnFighterId = null; room.turnOwnerId = null;
  clearTurnTimer(room);
  room.players.forEach(p => { p.ready = false; });
  if (room.mode === 'coop' || room.mode === 'solo' || room.mode === 'team') {
    if ((room.mode === 'solo' || room.mode === 'team') && winner === 'fled') {
      room.rewards = { xp: 5, gold: 0, fled: true };
      log(room, '🏃 انسحبت من المواجهة وعدت إلى القرية.', '🏃 You fled the duel and returned to the village.');
    } else if (room.mode === 'solo') {
      const mission = SOLO_MISSIONS.find(m => m.id === room.missionId) || SOLO_MISSIONS[0];
      const diff = DIFFICULTIES[room.difficulty] || DIFFICULTIES.normal;
      room.rewards = winner === 'players'
        ? { xp: Math.round(mission.reward.xp * diff.reward), gold: Math.round(mission.reward.gold * diff.reward) }
        : { xp: 12, gold: 8 };
      log(room, winner === 'players' ? '🏆 انتصرت في المواجهة الفردية!' : '💀 سقطت في المواجهة... حاول مجددًا أو اختر مهمة أخرى.', winner === 'players' ? '🏆 You won the solo duel!' : '💀 You fell in the duel... retry or choose another mission.');
    } else if (room.mode === 'team') {
      room.rewards = winner === 'players' ? { xp: 95, gold: 130 } : { xp: 14, gold: 10 };
      log(room, winner === 'players' ? '🏆 انتصر فريقك على فريق الأعداء!' : '💀 سقط فريقك... حاول مجددًا بفريق عشوائي جديد.', winner === 'players' ? '🏆 Your team beat the enemy team!' : '💀 Your team fell... retry with a new random team.');
    } else {
      room.rewards = winner === 'players' ? { xp: 80, gold: 110 } : { xp: 12, gold: 8 };
      log(room, winner === 'players' ? '🏆 انتصر فريقك على الظلال!' : '💀 سقط فريقك... حاول مجددًا.', winner === 'players' ? '🏆 Your team defeated the shadows!' : '💀 Your team fell... try again.');
    }
  } else {
    const champ = room.players.find(p => p.id === winner);
    room.rewards = { xp: 50, gold: 60 };
    log(room, champ ? `🏆 الفائز: فريق ${champ.name}!` : 'انتهت المعركة.', champ ? `🏆 Winner: team ${champ.name}!` : 'Battle over.');
  }
  const dow = new Date().getDay();
  if (dow === 5 || dow === 6 || dow === 0) { room.rewards = { ...room.rewards, xp: room.rewards.xp * 2, gold: room.rewards.gold * 2, weekend: true }; }
  setEvent(room, { kind: 'finish', winner });
  room.lastActivity = Date.now();
  meta.onBattleFinish(room, META_CTX);
  broadcast(room);
}
function checkEnd(room) {
  const sides = [...new Set(room.fighters.map(f => f.side))];
  const aliveSides = sides.filter(s => room.fighters.some(f => f.side === s && f.alive));
  if (aliveSides.length > 1) return false;
  if (room.mode === 'coop' || room.mode === 'solo' || room.mode === 'team') finishBattle(room, aliveSides[0] === 'players' ? 'players' : 'enemies');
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
    return { amount: 0, dodged: true, crit: false, advantage: null };
  }
  const crit = rand() < attacker.crit;
  const adv = opts.noElement ? { mul: 1, kind: null } : elementAdvantage(attacker.element, target.element);
  let amount = base * atkMul(attacker) * adv.mul * (0.85 + rand() * 0.3);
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
  if (adv.kind) log(room, adv.kind === 'super' ? '🔥 ضربة فعّالة جدًا! تفوق عنصري +20٪' : '🧊 الضربة مقاوَمة... عنصر الهدف أقوى -20٪', adv.kind === 'super' ? '🔥 SUPER EFFECTIVE! Element advantage +20%' : '🧊 RESISTED... target element wins -20%');
  return { amount, dodged: false, crit, advantage: adv.kind };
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
    if (f.isPet) {
      petAct(room, f);
      endFighterTurn(room, f); room.turnPtr += 1; continue;
    }
    if (f.isNpc) {
      npcAct(room, f);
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

function petAct(room, pet) {
  const owner = room.fighters.find(f => f.id === pet.ownerId && f.alive);
  const foes = room.fighters.filter(f => f.alive && f.side !== pet.side);
  if (owner && owner.hp <= owner.maxHp * 0.45) {
    const heal = Math.round(owner.maxHp * (0.14 + pet.level * 0.008));
    owner.hp = Math.min(owner.maxHp, owner.hp + heal);
    log(room, `🦊 ${pet.name} عالجك واستعدت ${heal} صحة!`, `🦊 ${pet.nameEn} healed you for ${heal} HP!`);
    setEvent(room, { kind: 'pet-heal', actorId: pet.id, targetId: owner.id, amount: heal, icon: '💚', skillName: 'علاج لوما', skillNameEn: 'Luma Heal', element: 'wind' });
  } else if (foes.length) {
    const target = foes[0];
    const res = dealDamage(room, pet, target, pet.attackPower);
    log(room, `🦊 ${pet.name} هاجم ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}!`, `🦊 ${pet.nameEn} attacked ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}!`);
    setEvent(room, { kind: 'pet-attack', actorId: pet.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, icon: '🦊', skillName: 'مخالب القمر', skillNameEn: 'Moon Claws', element: 'wind' });
  }
}
function npcAct(room, npc) {
  const foes = room.fighters.filter(f => f.alive && f.side !== npc.side);
  const allies = room.fighters.filter(f => f.alive && f.side === npc.side);
  if (!foes.length) return;
  const hurt = allies.filter(f => f.hp <= f.maxHp * 0.45).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (npc.role === 'support' && hurt && npc.chakra >= 16) {
    npc.chakra -= 16;
    const heal = Math.round(hurt.maxHp * 0.3);
    hurt.hp = Math.min(hurt.maxHp, hurt.hp + heal);
    log(room, `💚 ${npc.name} (NPC) عالج ${hurt.name} واستعاد ${heal} صحة.`, `💚 ${npc.nameEn} (NPC) healed ${hurt.nameEn || hurt.name} for ${heal} HP.`);
    setEvent(room, { kind: 'support', actorId: npc.id, targetId: hurt.id, amount: heal, mode: 'heal', icon: '💚', skillName: 'علاج الرفيق', skillNameEn: 'Ally Heal', element: npc.element });
    return;
  }
  const target = foes[randInt(foes.length)];
  const cat = SKILLS[npc.element];
  const nin = cat.ninjutsu.filter(sk => npc.level >= sk.level && npc.chakra >= sk.cost && !(npc.cooldowns[sk.id] > 0));
  const roll = rand();
  if (nin.length && roll < 0.4) {
    const skill = nin[nin.length - 1];
    npc.chakra -= skill.cost; npc.cooldowns[skill.id] = skill.cooldown + 1;
    const res = dealDamage(room, npc, target, npc.attackPower * skill.power);
    log(room, `${skill.icon} ${npc.name} (NPC) استخدم «${skill.name}» على ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `${skill.icon} ${npc.nameEn} (NPC) used ${skill.nameEn} on ${target.nameEn || target.name} for ${res.amount}.`);
    setEvent(room, { kind: 'skill', category: 'ninjutsu', actorId: npc.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: npc.element, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon, seals: skill.seals });
    if (!res.dodged && target.alive && skill.status && rand() < (skill.statusChance || 1)) applyStatus(room, target, skill.status);
  } else if (roll < 0.75 && npc.chakra >= cat.taijutsu.cost && !(npc.cooldowns[cat.taijutsu.id] > 0)) {
    const skill = cat.taijutsu;
    npc.chakra -= skill.cost; npc.cooldowns[skill.id] = skill.cooldown + 1;
    const res = dealDamage(room, npc, target, npc.attackPower * skill.power);
    log(room, `👊 ${npc.name} (NPC) ضرب ${target.name} بـ«${skill.name}» بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `👊 ${npc.nameEn} (NPC) struck ${target.nameEn || target.name} with ${skill.nameEn} for ${res.amount}.`);
    setEvent(room, { kind: 'skill', category: 'taijutsu', actorId: npc.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: npc.element, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon });
  } else {
    const res = dealDamage(room, npc, target, npc.attackPower);
    log(room, `🗡️ ${npc.name} (NPC) هاجم ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `🗡️ ${npc.nameEn} (NPC) attacked ${target.nameEn || target.name} for ${res.amount}.`);
    setEvent(room, { kind: 'attack', category: 'taijutsu', actorId: npc.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: npc.element });
  }
}
function enemyAct(room, enemy) {
  const targets = room.fighters.filter(f => f.alive && f.side !== enemy.side);
  if (!targets.length) return;
  if (enemy.kind === 'dummy') {
    // Static training target: never moves, never attacks back.
    log(room, '🎯 دمية التدريب ثابتة في مكانها ولا ترد الضربات. تدرّب بحرية!', '🎯 The training dummy stands still and never strikes back. Practice freely!');
    setEvent(room, { kind: 'defend', actorId: enemy.id, dummy: true });
    return;
  }
  let target = targets[randInt(targets.length)];
  if (enemy.kind === 'teacher') {
    // Teacher fights back gently: light strikes, encouragement, never finishes a weak student.
    if (target.hp <= target.maxHp * 0.3) {
      const heal = Math.round(target.maxHp * 0.18);
      target.hp = Math.min(target.maxHp, target.hp + heal);
      log(room, `🏫 المعلم رينجي: «أحسنت! خذ نفسًا» — عالجك ${heal} صحة وتابع التدريب.`, `🏫 Teacher Renji: "Well done! Catch your breath" — healed you ${heal} HP. Keep training.`);
      setEvent(room, { kind: 'support', actorId: enemy.id, targetId: target.id, amount: heal, mode: 'heal', icon: '💚', skillName: 'تشجيع المعلم', skillNameEn: 'Teacher Encouragement', element: 'wind' });
      return;
    }
    if (rand() < 0.3) {
      log(room, '🏫 المعلم رينجي يراقب وقفتك: «ركّز على أختام اليد ثم أطلق النينجتسو!»', '🏫 Teacher Renji watches your stance: "Focus on the hand seals, then release the ninjutsu!"');
      setEvent(room, { kind: 'defend', actorId: enemy.id, teacher: true });
      return;
    }
    const res = dealDamage(room, enemy, target, enemy.attackPower * 0.8, { noDodge: false });
    log(room, `👊 المعلم رينجي ضربك ضربة تدريبية خفيفة بقوة ${res.amount}${res.dodged ? ' (تفاديتها! أحسنت)' : ''}.`, `👊 Teacher Renji landed a light training strike for ${res.amount}${res.dodged ? ' (you dodged it! Well done)' : ''}.`);
    setEvent(room, { kind: 'attack', category: 'taijutsu', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: false, dodged: res.dodged, element: enemy.element, teacher: true });
    return;
  }
  // ---- Enemy AI tiers (order 8/15): easy/normal/hard/boss, no hidden-info cheating.
  // Decisions use only visible battle state: HP, chakra, elements, statuses, cooldowns.
  const tier = enemy.aiTier || aiTierFor(room, enemy);
  const allies = room.fighters.filter(f => f.alive && f.side === enemy.side);
  const hpRatio = enemy.hp / enemy.maxHp;
  if (tier === 'boss') {
    const phase = bossPhaseFor(enemy);
    if (phase !== (enemy.bossPhase || 1)) {
      enemy.bossPhase = phase;
      log(room, `👹 ${enemy.name} دخل المرحلة ${phase}! ${phase === 2 ? 'ازدادت سرعته وغضبه.' : 'حالة حرجة — تقنية نهائية قادمة!'}`, `👹 ${enemy.nameEn || enemy.name} entered phase ${phase}! ${phase === 2 ? 'Faster and angrier.' : 'Critical — a final technique is coming!'}`);
      setEvent(room, { kind: 'boss-phase', actorId: enemy.id, phase, icon: '👹', skillName: 'مرحلة الزعيم ' + phase, skillNameEn: 'Boss Phase ' + phase, element: enemy.element });
      if (phase >= 2) { enemy.speed += 2; applyStatus(room, enemy, 'atkUp'); }
      if (phase === 3) enemy.chakra = enemy.maxChakra;
    }
    // Telegraph: warn one full turn before the huge hit so player can defend/dodge (defend halves it).
    if (enemy.telegraph) {
      enemy.telegraph = false;
      const ult = SKILLS[enemy.element].ultimate;
      const res = dealDamage(room, enemy, target, enemy.attackPower * 2.6);
      log(room, `💥 ${enemy.name} أطلق تقنيته النهائية «${ult.name}» على ${target.name} بقوة ${res.amount}${res.dodged ? ' (تفاداها!)' : ''}!`, `💥 ${enemy.nameEn || enemy.name} unleashed the final technique ${ult.nameEn} on ${target.nameEn || target.name} for ${res.amount}${res.dodged ? ' (dodged!)' : ''}!`);
      setEvent(room, { kind: 'ultimate', category: 'ultimate', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: enemy.element, skillId: ult.id, skillName: ult.name, skillNameEn: ult.nameEn, icon: ult.icon, boss: true });
      enemy.lastAiAction = 'boss-ultimate';
      return;
    }
    if (phase === 3 && enemy.lastAiAction !== 'boss-warn') {
      enemy.telegraph = true; enemy.lastAiAction = 'boss-warn';
      log(room, `⚠️ تحذير! ${enemy.name} يجمع طاقة هائلة — هجوم نهائي في دوره القادم! دافع أو اشحن أو عالج الآن.`, `⚠️ Warning! ${enemy.nameEn || enemy.name} gathers huge energy — final attack next turn! Defend, charge or heal now.`);
      setEvent(room, { kind: 'boss-warn', actorId: enemy.id, icon: '⚠️', skillName: 'تحذير: هجوم نهائي قادم', skillNameEn: 'Warning: final attack incoming', element: enemy.element });
      return;
    }
  }
  // Target selection by tier
  let chosen = target;
  if (tier === 'normal' || tier === 'hard' || tier === 'boss') {
    const sorted = [...targets].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    if (tier === 'normal') chosen = rand() < 0.55 ? sorted[0] : targets[randInt(targets.length)];
    else {
      // hard/boss: exploit element advantage + finish weak targets (visible info only)
      chosen = [...targets].sort((a, b) => {
        const score = f => (f.hp / f.maxHp) - (elementAdvantage(enemy.element, f.element).kind === 'super' ? 0.35 : 0) - (f.defending ? 0.15 : 0) + (f.statuses.shield ? 0.2 : 0);
        return score(a) - score(b);
      })[0];
    }
  } else if (rand() < 0.3) chosen = targets[randInt(targets.length)]; // easy: tactical mistakes
  target = chosen;
  // Heal a hurt ally if support-capable (visible HP only)
  const hurtAlly = allies.filter(f => f.hp <= f.maxHp * 0.4).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (enemy.role === 'support' && hurtAlly && enemy.chakra >= 16 && tier !== 'easy') {
    enemy.chakra -= 16;
    const heal = Math.round(hurtAlly.maxHp * 0.28);
    hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + heal);
    log(room, `💚 ${enemy.name} عالج ${hurtAlly.name} واستعاد ${heal} صحة.`, `💚 ${enemy.nameEn || enemy.name} healed ${hurtAlly.nameEn || hurtAlly.name} for ${heal} HP.`);
    setEvent(room, { kind: 'support', actorId: enemy.id, targetId: hurtAlly.id, amount: heal, mode: 'heal', icon: '💚', skillName: 'علاج العدو', skillNameEn: 'Enemy Heal', element: enemy.element });
    enemy.lastAiAction = 'heal'; return;
  }
  // Defend when low (normal+), charge when chakra-starved
  if (tier !== 'easy' && hpRatio <= 0.28 && enemy.lastAiAction !== 'defend' && rand() < (tier === 'boss' ? 0.35 : 0.55)) {
    enemy.defending = true; enemy.chakra = Math.min(enemy.maxChakra, enemy.chakra + 10);
    log(room, `🛡️ ${enemy.name} اتخذ وضعية الدفاع.`, `🛡️ ${enemy.nameEn || enemy.name} took a defensive stance.`);
    setEvent(room, { kind: 'defend', actorId: enemy.id, element: enemy.element });
    enemy.lastAiAction = 'defend'; return;
  }
  const skills = SKILLS[enemy.element].ninjutsu.filter(sk => enemy.chakra >= sk.cost && !(enemy.cooldowns[sk.id] > 0) && enemy.level >= sk.level - 2);
  const tai = SKILLS[enemy.element].taijutsu;
  if (!skills.length && enemy.chakra < tai.cost && enemy.lastAiAction !== 'charge' && tier !== 'easy') {
    const gain = Math.round(enemy.maxChakra * 0.45);
    enemy.chakra = Math.min(enemy.maxChakra, enemy.chakra + gain); enemy.chargeBonus = true;
    log(room, `💪 ${enemy.name} شحن الشاكرا (+${gain}).`, `💪 ${enemy.nameEn || enemy.name} charged chakra (+${gain}).`);
    setEvent(room, { kind: 'charge', actorId: enemy.id, amount: gain, element: enemy.element });
    enemy.lastAiAction = 'charge'; return;
  }
  // Action choice, avoiding repeating the same action consecutively
  const options = [];
  if (skills.length) options.push({ kind: 'ninjutsu', w: tier === 'easy' ? 0.3 : tier === 'normal' ? 0.5 : 0.65 });
  if (enemy.chakra >= tai.cost && !(enemy.cooldowns[tai.id] > 0)) options.push({ kind: 'taijutsu', w: 0.3 });
  options.push({ kind: 'attack', w: tier === 'easy' ? 0.55 : 0.25 });
  let pool = options.filter(o => o.kind !== enemy.lastAiAction);
  if (!pool.length) pool = options;
  const totalW = pool.reduce((sum, o) => sum + o.w, 0);
  let roll = rand() * totalW, pick = pool[pool.length - 1];
  for (const o of pool) { roll -= o.w; if (roll <= 0) { pick = o; break; } }
  enemy.lastAiAction = pick.kind;
  if (pick.kind === 'taijutsu') {
    enemy.chakra -= tai.cost; enemy.cooldowns[tai.id] = tai.cooldown + 1;
    const res = dealDamage(room, enemy, target, enemy.attackPower * tai.power);
    log(room, `👊 ${enemy.name} ضرب ${target.name} بـ«${tai.name}» بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `👊 ${enemy.nameEn || enemy.name} struck ${target.nameEn || target.name} with ${tai.nameEn} for ${res.amount}.`);
    setEvent(room, { kind: 'skill', category: 'taijutsu', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: enemy.element, skillId: tai.id, skillName: tai.name, skillNameEn: tai.nameEn, icon: tai.icon });
  } else if (pick.kind === 'ninjutsu') {
    // hard/boss pick strongest affordable; easy picks weakest (mistake)
    const skill = tier === 'easy' ? skills[0] : skills[skills.length - 1];
    enemy.chakra -= skill.cost; enemy.cooldowns[skill.id] = skill.cooldown + 1;
    const res = dealDamage(room, enemy, target, enemy.attackPower * skill.power * (enemy.chargeBonus ? 1.25 : 1));
    enemy.chargeBonus = false;
    log(room, `${skill.icon} ${enemy.name} استخدم «${skill.name}» على ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `${skill.icon} ${enemy.nameEn || enemy.name} used ${skill.nameEn} on ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: 'skill', category: 'ninjutsu', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: enemy.element, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon, seals: skill.seals });
    if (!res.dodged && target.alive && skill.status && rand() < (skill.statusChance || 1)) applyStatus(room, target, skill.status);
  } else {
    const res = dealDamage(room, enemy, target, enemy.attackPower);
    log(room, `${enemy.icon || '🗡️'} ${enemy.name} ضرب ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `${enemy.icon || '🗡️'} ${enemy.nameEn || enemy.name} hit ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: 'attack', category: 'taijutsu', actorId: enemy.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: enemy.element });
  }
}
function skillFor(fighter, action) {
  const cat = SKILLS[fighter.element];
  if (action.type === 'ninjutsu') { const skill = cat.ninjutsu.find(s => s.id === action.skillId) || null; if (skill && fighter.loadout && fighter.loadout.length && !fighter.loadout.includes(skill.id)) return null; return skill; }
  if (action.type === 'taijutsu') return cat.taijutsu;
  if (action.type === 'genjutsu') return cat.genjutsu;
  if (action.type === 'ultimate') return cat.ultimate;
  return null;
}


// ---- Interactive hand seals (phase 1): server generates a random sequence,
// validates every input + timing, and rates execution. Client never decides damage.
function randomSealSequence(skill, fighter) {
  const len = Math.min(7, Math.max(3, (skill.seals ? skill.seals.length : 3) + (skill.power >= 4 ? 1 : 0)));
  const seq = []; let guard = 0;
  while (seq.length < len && guard++ < 100) { const x = SEALS[randInt(SEALS.length)]; if (seq[seq.length-1] !== x) seq.push(x); }
  return seq;
}
function sealRating(errors, elapsedMs, durationMs, completed) {
  if (!completed) return { rating: 'Failed', multiplier: 0.6 };
  if (errors === 0 && elapsedMs <= durationMs * 0.75) return { rating: 'Perfect', multiplier: 1.25 };
  if (errors <= 1) return { rating: 'Great', multiplier: 1.1 };
  if (errors <= 3) return { rating: 'Good', multiplier: 1.0 };
  return { rating: 'Failed', multiplier: 0.7 };
}
function resolveSealChallenge(room, completed) {
  const ch = room.sealChallenge; if (!ch) return;
  clearTimeout(ch.timer); room.sealChallenge = null;
  const owner = room.players.find(p => p.id === ch.ownerId);
  if (!owner || room.phase !== 'battle') return;
  const r = sealRating(ch.errors, Date.now() - ch.startedAt, ch.durationMs, completed); if (r.rating === 'Perfect') room.sealPerfect = (room.sealPerfect || 0) + 1;
  log(room, `👐 أختام ${ch.skillName}: ${r.rating} (أخطاء ${ch.errors}) — قوة ×${r.multiplier}`, `👐 Seals for ${ch.skillNameEn}: ${r.rating} (${ch.errors} errors) — power x${r.multiplier}`);
  const err = applyAction(room, owner, { ...ch.action, sealResolved: true, sealRating: r.rating, sealMultiplier: r.multiplier }, true);
  if (err) { log(room, '⚠️ ' + err, '⚠️ ' + err); armTurnTimer(room); broadcast(room); }
}
function sealInput(room, player, msg) {
  const ch = room.sealChallenge;
  if (!ch || ch.ownerId !== player.id || (msg.challengeId && msg.challengeId !== ch.id)) return 'لا يوجد تحدّي أختام نشط لك.';
  if (!SEALS.includes(msg.seal)) return 'ختم غير معروف.';
  const now = Date.now();
  if (now > ch.deadline) { resolveSealChallenge(room, false); return null; }
  if (ch.lastSeal === msg.seal && now - ch.lastInputAt < 90) return null; // debounce double-tap
  ch.lastSeal = msg.seal; ch.lastInputAt = now;
  if (msg.seal === ch.sequence[ch.progress]) { ch.progress += 1; ch.lastResult = 'correct'; }
  else { ch.errors += 1; ch.lastResult = 'wrong'; }
  room.lastActivity = now;
  if (ch.progress >= ch.sequence.length) resolveSealChallenge(room, true);
  else broadcast(room);
  return null;
}

function applyAction(room, player, action, forced) {
  if (room.phase !== 'battle') return 'المعركة لم تبدأ بعد.';
  if (room.turnOwnerId !== player.id) return 'ليس دورك الآن.';
  const fighter = room.fighters.find(f => f.id === room.turnFighterId);
  if (!fighter || !fighter.alive) return 'المقاتل سقط.';
  const type = action && action.type;
  if (room.sealChallenge && !(action && action.sealResolved)) return 'أكمل أختام اليد أولًا أو ألغِها.';
  const foes = room.fighters.filter(f => f.alive && f.side !== fighter.side);
  const allies = room.fighters.filter(f => f.alive && f.side === fighter.side);
  let target = foes.find(f => f.id === action.targetId) || foes[0] || null;
  let allyTarget = allies.find(f => f.id === action.targetId) || fighter;

  if (type === 'flee') {
    if (room.mode !== 'solo' && room.mode !== 'team') return 'الهروب متاح في المهمات الفردية وفريق NPC فقط.';
    setEvent(room, { kind: 'flee', actorId: fighter.id });
    finishBattle(room, 'fled');
    return null;
  } else if (type === 'attack') {
    if (!target) return 'لا يوجد هدف.';
    const res = dealDamage(room, fighter, target, fighter.attackPower);
    log(room, `🗡️ ${fighter.name} هاجم ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}.`, `🗡️ ${fighter.nameEn || fighter.name} attacked ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: 'attack', category: 'taijutsu', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: fighter.element });
  } else if (['ninjutsu', 'taijutsu', 'genjutsu', 'ultimate'].includes(type)) {
    const skill = skillFor(fighter, action);
    if (!skill) return 'مهارة غير معروفة.';
    if (fighter.level < skill.level) return `هذه المهارة تُفتح في المستوى ${skill.level}.`;
    if ((fighter.cooldowns[skill.id] || 0) > 0) return 'المهارة في فترة تهدئة.';
    if (fighter.chakra < skill.cost) return 'شاكرا غير كافية! اشحن الشاكرا أولًا.';
    if (!target) return 'لا يوجد هدف.';
    if ((type === 'ninjutsu' || type === 'ultimate') && skill.seals && !(action && action.sealResolved)) {
      const sequence = randomSealSequence(skill, fighter);
      const durationMs = Math.round((2600 + sequence.length * 1400) * (fighter.level >= 8 ? 0.9 : 1));
      clearTurnTimer(room);
      const ch = { id: uid(), ownerId: player.id, fighterId: fighter.id, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon, sequence, progress: 0, errors: 0, startedAt: Date.now(), durationMs, deadline: Date.now() + durationMs, action: { type, skillId: skill.id, targetId: target.id }, lastSeal: null, lastInputAt: 0, lastResult: null, timer: null };
      ch.timer = setTimeout(() => resolveSealChallenge(room, false), durationMs + 400);
      if (ch.timer.unref) ch.timer.unref();
      room.sealChallenge = ch;
      log(room, `👐 ${fighter.name} يبدأ أختام «${skill.name}» — نفّذ الترتيب بسرعة!`, `👐 ${fighter.nameEn || fighter.name} begins the seals for ${skill.nameEn} — input the sequence fast!`);
      broadcast(room);
      return null;
    }
    fighter.chakra -= skill.cost;
    fighter.cooldowns[skill.id] = skill.cooldown + 1;
    let base = fighter.attackPower * skill.power * ((action && action.sealMultiplier) || 1);
    if (fighter.chargeBonus && type !== 'taijutsu') { base *= 1.35; fighter.chargeBonus = false; }
    const res = dealDamage(room, fighter, target, base);
    log(room, `${skill.icon} ${fighter.name} استخدم «${skill.name}» على ${target.name} بقوة ${res.amount}${res.crit ? ' (نقدي!)' : ''}${res.dodged ? ' (تفادى)' : ''}!`, `${skill.icon} ${fighter.nameEn || fighter.name} used ${skill.nameEn} on ${target.nameEn || target.name} for ${res.amount}${res.crit ? ' (CRIT!)' : ''}${res.dodged ? ' (dodged)' : ''}.`);
    setEvent(room, { kind: type === 'ultimate' ? 'ultimate' : 'skill', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, dodged: res.dodged, advantage: res.advantage || null, element: fighter.element, skillId: skill.id, skillName: skill.name, skillNameEn: skill.nameEn, icon: skill.icon, seals: skill.seals || null, category: type, sealRating: (action && action.sealRating) || null, sealMultiplier: (action && action.sealMultiplier) || null });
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
    setEvent(room, { kind: 'combined', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, advantage: res.advantage || null, element: fighter.element, skillName: 'الهجوم المشترك', skillNameEn: 'Combined Attack', icon: '🌟', teamIds: room.fighters.filter(f => f.ownerId === player.id && f.alive).map(f => f.id) });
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
  } else if (type === 'skip' || type === 'pass') {
    fighter.chakra = Math.min(fighter.maxChakra, fighter.chakra + 4);
    log(room, `⏭️ ${fighter.name} تخطى دوره واستعاد قليلًا من الشاكرا.`, `⏭️ ${fighter.nameEn || fighter.name} skipped the turn and recovered a little chakra.`);
    setEvent(room, { kind: 'skip', actorId: fighter.id });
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

function createRoom(mode, player, stage, options = {}) {
  const room = {
    code: randCode(), mode: ['coop','solo','team'].includes(mode) ? mode : 'arena', stage: Math.min(6, Math.max(1, stage|0 || 1)), missionId: SOLO_MISSIONS.some(m => m.id === options.missionId) ? options.missionId : null, arena: ARENA_BY_MISSION[options.missionId] || (mode === 'coop' ? 'temple' : mode === 'team' ? 'grass' : 'dojo'), difficulty: DIFFICULTIES[options.difficulty] ? options.difficulty : 'normal', phase: 'lobby',
    players: [player], hostId: player.id, maxPlayers: 2, fighters: [], turnFighterId: null, turnOwnerId: null,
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


// ---- Open world presence / party / chat / exploration (server-authoritative) ----
function publicPresence(pr) { return { id: pr.id, name: pr.name, level: pr.level, element: pr.element, gender: pr.gender, color: pr.color, zone: pr.zone, x: Math.round(pr.x), y: Math.round(pr.y || 0), face: pr.face, state: pr.state, partyId: pr.partyId || null, accountId: pr.accountId || null }; }
function worldObjectsPublic(zone) { const now = Date.now(); return worldObjects.filter(o => o.zone === zone).map(o => ({ id: o.id, zone: o.zone, x: o.x, kind: o.kind, icon: o.icon, name: o.name, nameEn: o.nameEn, available: o.availableAt <= now })); }
function sendWorldState(zone) {
  const players = [...worldPlayers.values()].filter(pr => pr.zone === zone).map(publicPresence);
  const msg = { type: 'world_state', zone, players, objects: worldObjectsPublic(zone) };
  for (const [ws, pr] of worldPlayers) if (pr.zone === zone) send(ws, msg);
}
setInterval(() => { for (const zone of worldDirty) sendWorldState(zone); worldDirty.clear(); }, 120).unref();
function partyPublic(party) {
  if (!party) return null;
  return { id: party.id, leaderId: (worldPlayers.get(party.leaderWs) || {}).id || null,
    members: [...party.members].map(ws => worldPlayers.get(ws)).filter(Boolean).map(pr => ({ id: pr.id, name: pr.name, level: pr.level, zone: pr.zone, x: Math.round(pr.x) })) };
}
function sendParty(party) { const msg = { type: 'world_party', party: partyPublic(party) }; for (const ws of party.members) send(ws, msg); }
function leaveWorldParty(ws, notify) {
  const pr = worldPlayers.get(ws); if (!pr || !pr.partyId) return;
  const party = worldParties.get(pr.partyId); pr.partyId = null;
  if (!party) return;
  party.members.delete(ws);
  if (party.leaderWs === ws && party.members.size) party.leaderWs = [...party.members][0];
  if (party.members.size <= 1) { for (const m of party.members) { const mp = worldPlayers.get(m); if (mp) mp.partyId = null; send(m, { type: 'world_party', party: null }); } worldParties.delete(party.id); }
  else sendParty(party);
  if (notify) send(ws, { type: 'world_party', party: null });
  worldDirty.add(pr.zone);
}
function handleWorld(ws, msg) {
  if (!String(msg.type || '').startsWith('world_')) return false;
  if (msg.type === 'world_join') {
    const player = sanitizePlayer(msg.player || {});
    meta.attachToPlayer(ws, player);
    const pr = { id: uid(), name: player.name, level: player.level, element: player.element, gender: player.gender, color: player.color,
      zone: 'village', x: 200, y: 0, face: 1, state: 'idle', partyId: null, accountId: player.accountId || null,
      profile: msg.player || {}, lastMoveAt: Date.now(), lastChatAt: 0, muted: new Set() };
    const old = worldPlayers.get(ws); if (old) leaveWorldParty(ws, false);
    worldPlayers.set(ws, pr);
    send(ws, { type: 'world_joined', id: pr.id, zone: pr.zone, players: [...worldPlayers.values()].filter(x => x.zone === pr.zone).map(publicPresence), objects: worldObjectsPublic(pr.zone) });
    worldDirty.add(pr.zone);
    return true;
  }
  const pr = worldPlayers.get(ws);
  if (!pr) { fail(ws, 'ادخل العالم المفتوح أولًا.'); return true; }
  if (msg.type === 'world_leave') { const zone = pr.zone; leaveWorldParty(ws, false); worldPlayers.delete(ws); worldDirty.add(zone); return true; }
  if (msg.type === 'world_move') {
    const now = Date.now(); const dt = Math.max(16, now - pr.lastMoveAt); pr.lastMoveAt = now;
    const zone = ['village', 'forest'].includes(msg.zone) ? msg.zone : pr.zone;
    let x = Number(msg.x); if (!Number.isFinite(x)) return true;
    x = Math.max(40, Math.min(WORLD_W - 40, x));
    if (zone === pr.zone) { const maxDelta = 0.9 * dt + 60; x = Math.max(pr.x - maxDelta, Math.min(pr.x + maxDelta, x)); } // anti-teleport/speed
    else { // portal transfer only near gates
      const nearGate = (pr.zone === 'village' && pr.x > WORLD_W - 320) || (pr.zone === 'forest' && pr.x < 340);
      if (!nearGate) { logError('world_move', 'zone transfer away from portal rejected'); return true; }
      worldDirty.add(pr.zone);
    }
    pr.zone = zone; pr.x = x; pr.y = Math.max(0, Math.min(400, Number(msg.y) || 0));
    pr.face = msg.face === -1 ? -1 : 1;
    pr.state = ['idle', 'walk', 'run', 'jump', 'dash'].includes(msg.state) ? msg.state : 'idle';
    worldDirty.add(pr.zone);
    return true;
  }
  if (msg.type === 'world_chat') {
    const now = Date.now();
    if (now - pr.lastChatAt < 800) { fail(ws, 'تمهّل قبل إرسال رسالة أخرى.'); return true; }
    const text = String(msg.text || '').trim().slice(0, 200);
    if (!text) return true;
    pr.lastChatAt = now;
    const out = { type: 'world_chat', channel: msg.channel === 'party' ? 'party' : 'world', fromId: pr.id, fromName: pr.name, text, at: now };
    if (out.channel === 'party') {
      const party = pr.partyId && worldParties.get(pr.partyId);
      if (!party) { fail(ws, 'لست في فريق.'); return true; }
      for (const m of party.members) send(m, out);
    } else {
      for (const [ows, opr] of worldPlayers) if (opr.zone === pr.zone && !opr.muted.has(pr.id)) send(ows, out);
    }
    return true;
  }
  if (msg.type === 'world_mute') { if (msg.targetId) pr.muted.add(String(msg.targetId)); send(ws, { type: 'notify', text: '🔇 كُتم اللاعب', textEn: '🔇 Player muted' }); return true; }
  if (msg.type === 'world_party_invite') {
    const targetEntry = [...worldPlayers.entries()].find(([, x]) => x.id === msg.targetId);
    if (!targetEntry) { fail(ws, 'اللاعب غير موجود في العالم.'); return true; }
    const [tws, tpr] = targetEntry;
    if (tpr.partyId) { fail(ws, 'اللاعب في فريق بالفعل.'); return true; }
    let party = pr.partyId && worldParties.get(pr.partyId);
    if (!party) { party = { id: uid(), leaderWs: ws, members: new Set([ws]) }; worldParties.set(party.id, party); pr.partyId = party.id; }
    if (party.members.size >= 4) { fail(ws, 'الفريق ممتلئ (4 كحد أقصى).'); return true; }
    send(tws, { type: 'world_party_invite', partyId: party.id, fromId: pr.id, fromName: pr.name });
    send(ws, { type: 'notify', text: '📨 أُرسلت دعوة الفريق', textEn: '📨 Party invite sent' });
    sendParty(party); worldDirty.add(pr.zone);
    return true;
  }
  if (msg.type === 'world_party_accept') {
    const party = worldParties.get(String(msg.partyId || ''));
    if (!party) { fail(ws, 'الدعوة انتهت.'); return true; }
    if (party.members.size >= 4) { fail(ws, 'الفريق ممتلئ (4 كحد أقصى).'); return true; }
    leaveWorldParty(ws, false);
    party.members.add(ws); pr.partyId = party.id;
    sendParty(party); worldDirty.add(pr.zone);
    return true;
  }
  if (msg.type === 'world_party_reject') {
    const party = worldParties.get(String(msg.partyId || ''));
    if (party) send(party.leaderWs, { type: 'notify', text: `❌ ${pr.name} رفض دعوة الفريق`, textEn: `❌ ${pr.name} declined the party invite` });
    return true;
  }
  if (msg.type === 'world_party_leave') { leaveWorldParty(ws, true); return true; }
  if (msg.type === 'world_party_kick') {
    const party = pr.partyId && worldParties.get(pr.partyId);
    if (!party || party.leaderWs !== ws) { fail(ws, 'الطرد لقائد الفريق فقط.'); return true; }
    const entry = [...worldPlayers.entries()].find(([, x]) => x.id === msg.targetId);
    if (entry && party.members.has(entry[0])) leaveWorldParty(entry[0], true);
    return true;
  }
  if (msg.type === 'world_collect') {
    const obj = worldObjects.find(o => o.id === msg.objectId);
    if (!obj || obj.zone !== pr.zone || Math.abs(obj.x - pr.x) > 150) { fail(ws, 'اقترب من العنصر أولًا.'); return true; }
    if (obj.availableAt > Date.now()) { fail(ws, 'هذا العنصر جُمع مؤخرًا، سيعود لاحقًا.'); return true; }
    obj.availableAt = Date.now() + 60000;
    if (meta.grantWorldReward) meta.grantWorldReward(ws, { gold: obj.gold, xp: obj.xp });
    send(ws, { type: 'world_collected', objectId: obj.id, name: obj.name, nameEn: obj.nameEn, gold: obj.gold, xp: obj.xp });
    worldDirty.add(pr.zone);
    return true;
  }
  if (msg.type === 'world_party_battle') {
    const party = pr.partyId && worldParties.get(pr.partyId);
    if (!party || party.members.size < 2) { fail(ws, 'تحتاج فريقًا من لاعبين على الأقل لمعركة جماعية.'); return true; }
    const mission = SOLO_MISSIONS.find(m => m.id === msg.missionId) || SOLO_MISSIONS.find(m => m.id === 'wolf');
    const memberWs = [...party.members].filter(m => worldPlayers.has(m));
    const mk = mws => { const mp = worldPlayers.get(mws); const player = sanitizePlayer(mp.profile || {}); meta.attachToPlayer(mws, player); player.ws = mws; return player; };
    const leader = mk(memberWs[0]);
    const room = createRoom('solo', leader, mission.stage || 1, { missionId: mission.id });
    room.maxPlayers = 4; room.partyBattle = true;
    for (const mws of memberWs.slice(1)) room.players.push(mk(mws));
    memberWs.forEach((mws, i) => { mws.session = { code: room.code, playerId: room.players[i].id }; send(mws, { type: 'joined', code: room.code, playerId: room.players[i].id, state: publicState(room) }); });
    log(room, `👥 معركة فريق من العالم المفتوح ضد ${mission.name}!`, `👥 Open-world party battle vs ${mission.nameEn}!`);
    startBattle(room);
    return true;
  }
  fail(ws, 'طلب عالم غير معروف.'); return true;
}

const META_CTX = { send, fail, createRoom, sanitizePlayer, broadcast, publicState, log };
function handleMessage(ws, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { logError('ws', 'invalid JSON'); return fail(ws, 'رسالة غير صالحة.'); }
  const nowMs = Date.now();
  ws._msgTimes = (ws._msgTimes || []).filter(t => nowMs - t < 1000);
  if (ws._msgTimes.length >= 40) { logError('ws', 'rate limit'); return fail(ws, 'رسائل كثيرة بسرعة — تمهّل قليلًا.'); }
  ws._msgTimes.push(nowMs);
  if (handleWorld(ws, msg)) return;
  if (meta.handle(ws, msg, META_CTX)) return;
  const session = ws.session || {};

  if (msg.type === 'create_room') {
    const player = sanitizePlayer(msg.player);
    meta.attachToPlayer(ws, player);
    player.ws = ws;
    const room = createRoom(msg.mode, player, msg.stage, msg);
    ws.session = { code: room.code, playerId: player.id };
    log(room, `👋 ${player.name} أنشأ الغرفة بفريقه. شارك الرمز مع صديقك!`, `👋 ${player.name} created the room. Share the code with your friend!`);
    send(ws, { type: 'room_created', code: room.code, playerId: player.id, state: publicState(room) });
    if (room.mode === 'solo' || room.mode === 'team') startBattle(room);
    return;
  }
  if (msg.type === 'join_room') {
    const code = String(msg.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return fail(ws, 'الغرفة غير موجودة. تأكد من الرمز.');
    if (room.players.length >= (room.maxPlayers || 2)) return fail(ws, 'الغرفة ممتلئة.');
    if (room.players.some(p => p.ws === ws)) return fail(ws, 'أنت في هذه الغرفة بالفعل.');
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
    if (msg.actionId) {
      player.seenActions = player.seenActions || new Set();
      if (player.seenActions.has(String(msg.actionId))) { logError('action', 'duplicate actionId ignored'); return; }
      player.seenActions.add(String(msg.actionId));
      if (player.seenActions.size > 200) player.seenActions = new Set([...player.seenActions].slice(-100));
    }
    const err = applyAction(room, player, msg.action || {});
    if (err) fail(ws, err);
    return;
  }
  if (msg.type === 'seal_input') { const err = sealInput(room, player, msg); if (err) fail(ws, err); return; }
  if (msg.type === 'seal_cancel') {
    const ch = room.sealChallenge;
    if (ch && ch.ownerId === player.id) { clearTimeout(ch.timer); room.sealChallenge = null; log(room, '👐 أُلغيت الأختام — اختر حركة أخرى.', '👐 Seals cancelled — pick another move.'); armTurnTimer(room); broadcast(room); }
    return;
  }
  if (msg.type === 'rematch') {
    if (room.phase !== 'finished') return fail(ws, 'المعركة لم تنتهِ بعد.');
    player.ready = true;
    log(room, `🔁 ${player.name} يريد مباراة أخرى!`, `🔁 ${player.name} wants a rematch!`);
    if (room.mode === 'solo' || room.mode === 'team' || (room.players.length === 2 && room.players.every(p => p.ready))) startBattle(room);
    else broadcast(room);
    return;
  }
  if (msg.type === 'leave' || msg.type === 'flee_room') {
    if (room.phase === 'battle' && (room.mode === 'solo' || room.mode === 'team')) finishBattle(room, 'fled');
    room.players = room.players.filter(p => p.id !== player.id);
    if (room.hostId === player.id && room.players.length) { room.hostId = room.players[0].id; log(room, `👑 أصبح ${room.players[0].name} مضيف الغرفة.`, `👑 ${room.players[0].name} is now the room host.`); }
    ws.session = {};
    if (room.phase === 'battle') finishBattle(room, (room.mode === 'coop' || room.mode === 'team') ? 'enemies' : (room.players[0] ? room.players[0].id : null));
    else if (room.players.length) broadcast(room);
    return;
  }
  if (msg.type === 'ping') { send(ws, { type: 'pong' }); return; }
  fail(ws, 'طلب غير معروف.');
}

function handleDisconnect(ws) {
  meta.onDisconnect(ws);
  const wpr = worldPlayers.get(ws);
  if (wpr) { const zone = wpr.zone; leaveWorldParty(ws, false); worldPlayers.delete(ws); worldDirty.add(zone); }
  const session = ws.session || {};
  const room = rooms.get(session.code);
  if (!room) return;
  const player = room.players.find(p => p.id === session.playerId);
  if (!player || player.ws !== ws) return;
  player.connected = false; player.ws = null;
  if (room.sealChallenge && room.sealChallenge.ownerId === player.id) { clearTimeout(room.sealChallenge.timer); room.sealChallenge = null; armTurnTimer(room); }
  room.lastActivity = Date.now();
  log(room, `📴 انقطع اتصال ${player.name}. بانتظار عودته...`, `📴 ${player.name} disconnected. Waiting for return...`);
  broadcast(room);
  player.disconnectTimer = setTimeout(() => {
    if (player.connected) return;
    room.players = room.players.filter(p => p.id !== player.id);
    if (room.hostId === player.id && room.players.length) room.hostId = room.players[0].id;
    if (room.phase === 'battle') finishBattle(room, (room.mode === 'coop' || room.mode === 'solo' || room.mode === 'team') ? 'enemies' : (room.players[0] ? room.players[0].id : null));
    else broadcast(room);
  }, RECONNECT_GRACE_MS);
  if (player.disconnectTimer.unref) player.disconnectTimer.unref();
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, game: 'SHINOBI LEGENDS', rooms: rooms.size, accounts: Object.keys(meta._db().accounts).length, storage: meta.dbStatus(), worldPlayers: worldPlayers.size, errors: errorLog.length, uptime: Math.round(process.uptime()) }));
    return;
  }
  let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  filePath = path.normalize(path.join(PUBLIC_DIR, filePath));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('غير موجود'); return; }
    const ext = path.extname(filePath); const cache = ext === '.webp' || ext === '.png' ? 'public, max-age=604800, immutable' : (ext === '.js' || ext === '.css') ? 'public, max-age=3600' : 'no-cache'; res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache });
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
  meta.initDb().then(mode => {
    server.listen(PORT, () => console.log(`🥷 SHINOBI LEGENDS listening on http://localhost:${PORT} (storage: ${mode})`));
  });
}
module.exports = { server, rooms, worldPlayers, worldParties, worldObjects, errorLog, aiTierFor, bossPhaseFor, isBossFighter, SKILLS, COMPANIONS, SOLO_MISSIONS, DIFFICULTIES, NPC_TEAM_ENEMIES, ELEMENT_BEATS, elementAdvantage, ARENA_BY_MISSION, SEALS, sealRating, randomSealSequence };
