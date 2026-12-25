'use strict';
/*
 * SHINOBI LEGENDS — meta systems (Priority 4/5/6): accounts, persistence,
 * equipment/inventory/shop, world/quests/NPCs, summons, friends/clans/DMs,
 * mail/achievements/titles/daily/events, PvP matchmaking + rating.
 * Persistence: if DATABASE_URL is set, the whole state is stored as one
 * JSONB document in Postgres (table shinobi_state) via the `pg` driver —
 * durable across restarts/redeploys. Without DATABASE_URL it falls back to
 * the JSON file (data/db.json, gitignored), which on Render's free tier is
 * EPHEMERAL and resets on redeploy. scrypt via crypto for passwords.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_MS = 30 * 24 * 3600 * 1000;

// ---------------- catalogs (all original) ----------------
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
const RARITY_AR = { common: 'عادي', uncommon: 'غير شائع', rare: 'نادر', epic: 'ملحمي', legendary: 'أسطوري', mythic: 'خرافي' };
const ITEMS = [
  { id: 'katana-wood', slot: 'weapon', icon: '🗡️', name: 'كاتانا التدريب', nameEn: 'Training Katana', rarity: 'common', price: 60, stats: { attack: 3 } },
  { id: 'katana-steel', slot: 'weapon', icon: '⚔️', name: 'كاتانا الفولاذ', nameEn: 'Steel Katana', rarity: 'uncommon', price: 180, stats: { attack: 7, crit: 0.02 } },
  { id: 'kunai-flame', slot: 'weapon', icon: '🔥', name: 'كوناي اللهب', nameEn: 'Flame Kunai', rarity: 'rare', price: 420, stats: { attack: 12, crit: 0.04 } },
  { id: 'blade-moon', slot: 'weapon', icon: '🌙', name: 'نصل ضوء القمر', nameEn: 'Moonlight Blade', rarity: 'epic', price: 950, stats: { attack: 19, crit: 0.06, speed: 2 } },
  { id: 'fang-dragon', slot: 'weapon', icon: '🐉', name: 'ناب التنين', nameEn: 'Dragon Fang', rarity: 'legendary', price: 2200, stats: { attack: 28, crit: 0.09, speed: 3 } },
  { id: 'blade-eternal', slot: 'weapon', icon: '♾️', name: 'النصل الأبدي', nameEn: 'Eternal Blade', rarity: 'mythic', price: 5000, stats: { attack: 40, crit: 0.12, speed: 5, hp: 60 } },
  { id: 'armor-cloth', slot: 'armor', icon: '🥋', name: 'زي القماش', nameEn: 'Cloth Garb', rarity: 'common', price: 55, stats: { defense: 2, hp: 15 } },
  { id: 'armor-leather', slot: 'armor', icon: '🦺', name: 'درع الجلد', nameEn: 'Leather Armor', rarity: 'uncommon', price: 170, stats: { defense: 5, hp: 35 } },
  { id: 'armor-bamboo', slot: 'armor', icon: '🎋', name: 'درع البامبو', nameEn: 'Bamboo Armor', rarity: 'rare', price: 400, stats: { defense: 9, hp: 70, dodge: 0.02 } },
  { id: 'armor-shadow', slot: 'armor', icon: '🌑', name: 'درع الظلال', nameEn: 'Shadow Armor', rarity: 'epic', price: 900, stats: { defense: 14, hp: 120, dodge: 0.04 } },
  { id: 'armor-phoenix', slot: 'armor', icon: '🦅', name: 'درع العنقاء', nameEn: 'Phoenix Armor', rarity: 'legendary', price: 2100, stats: { defense: 20, hp: 200, dodge: 0.05 } },
  { id: 'amulet-chakra', slot: 'accessory', icon: '🔵', name: 'تميمة الشاكرا', nameEn: 'Chakra Amulet', rarity: 'uncommon', price: 150, stats: { chakra: 20 } },
  { id: 'ring-speed', slot: 'accessory', icon: '💍', name: 'خاتم السرعة', nameEn: 'Speed Ring', rarity: 'rare', price: 380, stats: { speed: 4, dodge: 0.03 } },
  { id: 'scroll-seal', slot: 'accessory', icon: '📜', name: 'لفافة الأختام', nameEn: 'Seal Scroll', rarity: 'epic', price: 850, stats: { attack: 8, chakra: 35 } },
  { id: 'crown-moon', slot: 'accessory', icon: '👑', name: 'تاج القمر', nameEn: 'Moon Crown', rarity: 'mythic', price: 4500, stats: { attack: 15, defense: 10, hp: 150, chakra: 50, speed: 4 } },
  { id: 'potion-hp', slot: 'consumable', icon: '🧪', name: 'جرعة صحة', nameEn: 'Health Potion', rarity: 'common', price: 25, stats: {} },
  { id: 'potion-chakra', slot: 'consumable', icon: '🔷', name: 'جرعة شاكرا', nameEn: 'Chakra Potion', rarity: 'common', price: 25, stats: {} },
  { id: 'mat-iron', slot: 'material', icon: '⛏️', name: 'خام الحديد', nameEn: 'Iron Ore', rarity: 'common', price: 30, stats: {} },
  { id: 'mat-crystal', slot: 'material', icon: '💎', name: 'بلورة الطاقة', nameEn: 'Energy Crystal', rarity: 'rare', price: 160, stats: {} },
  { id: 'mat-dragon', slot: 'material', icon: '🐲', name: 'حرشفة تنين', nameEn: 'Dragon Scale', rarity: 'epic', price: 500, stats: {} },
  // Original celebration set (Moonfang) — granted by redeem code, also in shop catalog
  { id: 'blade-moonfang', slot: 'weapon', icon: '🌙', name: 'نصل ناب القمر', nameEn: 'Moonfang Blade', rarity: 'epic', price: 1100, stats: { attack: 17, crit: 0.05, speed: 2 } },
  { id: 'armor-moonfang', slot: 'armor', icon: '🦉', name: 'عباءة ناب القمر', nameEn: 'Moonfang Cloak', rarity: 'epic', price: 1000, stats: { defense: 13, hp: 110, dodge: 0.03 } },
  { id: 'amulet-moonfang', slot: 'accessory', icon: '🔮', name: 'قلادة ناب القمر', nameEn: 'Moonfang Pendant', rarity: 'epic', price: 900, stats: { attack: 6, chakra: 30, speed: 2 } },
];
const SUMMONS = [
  { id: 'fox-ember', icon: '🦊', name: 'ثعلب الجمر', nameEn: 'Ember Fox', rarity: 'rare', kind: 'attack', element: 'fire', price: 600, power: 2.2 },
  { id: 'turtle-tide', icon: '🐢', name: 'سلحفاة المد', nameEn: 'Tide Turtle', rarity: 'rare', kind: 'shield', element: 'water', price: 600, power: 0.35 },
  { id: 'crane-mist', icon: '🦩', name: 'كركي الضباب', nameEn: 'Mist Crane', rarity: 'epic', kind: 'heal', element: 'water', price: 1200, power: 0.4 },
  { id: 'wolf-storm', icon: '🐺', name: 'ذئب العاصفة', nameEn: 'Storm Wolf', rarity: 'epic', kind: 'attack', element: 'lightning', price: 1300, power: 3.0 },
  { id: 'bear-mountain', icon: '🐻', name: 'دب الجبل', nameEn: 'Mountain Bear', rarity: 'legendary', kind: 'buff', element: 'earth', price: 2400, power: 1 },
  { id: 'dragon-sky', icon: '🐉', name: 'تنين السماء', nameEn: 'Sky Dragon', rarity: 'mythic', kind: 'attack', element: 'wind', price: 5000, power: 4.2 },
  { id: 'owl-moonlight', icon: '🦉', name: 'بومة ضوء القمر', nameEn: 'Moonlight Owl', rarity: 'epic', kind: 'heal', element: 'wind', price: 1400, power: 0.45 },
];
const REGIONS = [
  { id: 'village', icon: '🌙', name: 'قرية ضوء القمر', nameEn: 'Moonlight Village', level: 1, npc: 'elder' },
  { id: 'training', icon: '🎯', name: 'ساحة التدريب', nameEn: 'Training Grounds', level: 1, npc: 'coach' },
  { id: 'bamboo', icon: '🎋', name: 'غابة البامبو', nameEn: 'Bamboo Forest', level: 2, npc: 'herbalist' },
  { id: 'mountains', icon: '⛰️', name: 'جبال الضباب', nameEn: 'Mist Mountains', level: 4, npc: 'smith' },
  { id: 'desert', icon: '🏜️', name: 'صحراء الرمال الحمراء', nameEn: 'Red Sand Desert', level: 6, npc: 'merchant' },
  { id: 'dungeon', icon: '🕳️', name: 'زنزانة الظلال', nameEn: 'Shadow Dungeon', level: 8, npc: 'guardian' },
  { id: 'boss-arena', icon: '👹', name: 'حلبة الزعيم', nameEn: 'Boss Arena', level: 5, npc: 'herald' },
];
const NPCS = {
  elder: { icon: '👴', name: 'الحكيم ريو', nameEn: 'Elder Ryu', lines: ['أهلًا بك في قرية ضوء القمر يا بطل.', 'الظلال تقترب... درّب فريقك وكن مستعدًا.'], linesEn: ['Welcome to Moonlight Village, hero.', 'The shadows approach... train your team.'] },
  coach: { icon: '🥋', name: 'المدربة آيا', nameEn: 'Coach Aya', lines: ['السرعة تحسم الأدوار، والشاكرا تحسم المهارات!', 'اشحن شاكراك قبل الضربة القصوى.'], linesEn: ['Speed decides turns, chakra decides skills!', 'Charge chakra before your ultimate.'] },
  herbalist: { icon: '🌿', name: 'العشّابة ميو', nameEn: 'Herbalist Mio', lines: ['غابة البامبو تخفي أعشابًا نادرة.', 'اجمع المواد لترقية معداتك.'], linesEn: ['The bamboo forest hides rare herbs.', 'Gather materials to upgrade gear.'] },
  smith: { icon: '🔨', name: 'الحداد غين', nameEn: 'Smith Gen', lines: ['أفضل النصال تُصنع في الجبال.', 'أحضر لي خامًا وسأقوّي سلاحك.'], linesEn: ['The finest blades are forged in mountains.', 'Bring me ore and I will strengthen your weapon.'] },
  merchant: { icon: '🐪', name: 'التاجر سامي', nameEn: 'Merchant Sami', lines: ['بضاعة نادرة من وراء الرمال!', 'الذهب يفتح كل الأبواب... تقريبًا.'], linesEn: ['Rare goods from beyond the sands!', 'Gold opens every door... almost.'] },
  guardian: { icon: '🗿', name: 'حارس الزنزانة', nameEn: 'Dungeon Guardian', lines: ['لا يدخل إلا الأقوياء.', 'ملك الظلال ينتظر في العمق.'], linesEn: ['Only the strong may enter.', 'The Shadow King waits below.'] },
  herald: { icon: '📣', name: 'منادي الحلبة', nameEn: 'Arena Herald', lines: ['من يجرؤ على تحدي الزعيم؟', 'المجد لمن ينتصر مع فريقه!'], linesEn: ['Who dares challenge the boss?', 'Glory to the victorious team!'] },
};
// quest objective kinds: win_any, win_pvp, win_coop, boss_kill, battles, buy_item, summon_use, daily_login
const QUESTS = [
  { id: 'story-1', kind: 'main', region: 'village', icon: '📖', name: 'بداية الأسطورة', nameEn: 'Legend Begins', desc: 'انتصر في معركة واحدة', descEn: 'Win 1 battle', objective: 'win_any', target: 1, rewards: { xp: 40, gold: 80 } },
  { id: 'story-2', kind: 'main', region: 'bamboo', icon: '🎋', name: 'ظلال البامبو', nameEn: 'Bamboo Shadows', desc: 'العب 3 معارك', descEn: 'Play 3 battles', objective: 'battles', target: 3, rewards: { xp: 80, gold: 140, item: 'mat-iron' } },
  { id: 'story-3', kind: 'main', region: 'boss-arena', icon: '👹', name: 'سقوط ملك الظلال', nameEn: 'Fall of the Shadow King', desc: 'اهزم الزعيم في مهمة تعاونية', descEn: 'Defeat the boss in co-op', objective: 'boss_kill', target: 1, rewards: { xp: 200, gold: 400, item: 'mat-crystal' } },
  { id: 'side-arena', kind: 'side', region: 'training', icon: '⚔️', name: 'بطل الأرينا', nameEn: 'Arena Champion', desc: 'انتصر في معركتي أرينا', descEn: 'Win 2 arena battles', objective: 'win_pvp', target: 2, rewards: { xp: 90, gold: 180 } },
  { id: 'side-shop', kind: 'side', region: 'village', icon: '🛒', name: 'تجهيزات جديدة', nameEn: 'New Gear', desc: 'اشترِ غرضًا من المتجر', descEn: 'Buy an item from the shop', objective: 'buy_item', target: 1, rewards: { xp: 30, gold: 60 } },
  { id: 'side-summon', kind: 'side', region: 'mountains', icon: '🐉', name: 'نداء الوحش', nameEn: 'Call of the Beast', desc: 'استدعِ مخلوقك في معركة', descEn: 'Summon your creature in battle', objective: 'summon_use', target: 1, rewards: { xp: 70, gold: 150 } },
  { id: 'daily-win', kind: 'daily', region: 'village', icon: '☀️', name: 'انتصار اليوم', nameEn: 'Daily Victory', desc: 'انتصر مرة اليوم', descEn: 'Win once today', objective: 'win_any', target: 1, rewards: { xp: 50, gold: 100 } },
  { id: 'daily-battles', kind: 'daily', region: 'training', icon: '🎯', name: 'تدريب يومي', nameEn: 'Daily Training', desc: 'العب معركتين اليوم', descEn: 'Play 2 battles today', objective: 'battles', target: 2, rewards: { xp: 60, gold: 90 } },
  { id: 'weekly-coop', kind: 'weekly', region: 'boss-arena', icon: '🤝', name: 'أخوّة السلاح', nameEn: 'Brothers in Arms', desc: 'انتصر في مهمتين تعاونيتين هذا الأسبوع', descEn: 'Win 2 co-op missions this week', objective: 'win_coop', target: 2, rewards: { xp: 250, gold: 500, item: 'mat-crystal' } },
  { id: 'weekly-pvp', kind: 'weekly', region: 'training', icon: '🏆', name: 'سلسلة الانتصارات', nameEn: 'Win Streak', desc: 'انتصر في 5 معارك أرينا هذا الأسبوع', descEn: 'Win 5 arena battles this week', objective: 'win_pvp', target: 5, rewards: { xp: 300, gold: 600 } },
  { id: 'repeat-patrol', kind: 'repeatable', region: 'bamboo', icon: '🔁', name: 'دورية الغابة', nameEn: 'Forest Patrol', desc: 'العب معركة واحدة (قابلة للتكرار)', descEn: 'Play 1 battle (repeatable)', objective: 'battles', target: 1, rewards: { xp: 25, gold: 45 } },
  { id: 'train-1', kind: 'training', region: 'training', icon: '🏫', name: 'تدريب الأكاديمية', nameEn: 'Academy Training', desc: 'العب معركة تدريب واحدة', descEn: 'Play 1 training battle', objective: 'training', target: 1, rewards: { xp: 35, gold: 60 } },
  { id: 'online-1', kind: 'online', region: 'village', icon: '🌐', name: 'روح الأونلاين', nameEn: 'Online Spirit', desc: 'العب معركة أونلاين واحدة', descEn: 'Play 1 online battle', objective: 'online_battle', target: 1, rewards: { xp: 70, gold: 120 } },
  { id: 'clan-1', kind: 'clan', region: 'village', icon: '🛡️', name: 'وفاء العشيرة', nameEn: 'Clan Loyalty', desc: 'انتصر مرة وأنت في عشيرة', descEn: 'Win once while in a clan', objective: 'clan_win', target: 1, rewards: { xp: 80, gold: 150 } },
  { id: 'explore-1', kind: 'exploration', region: 'bamboo', icon: '🌿', name: 'مستكشف العالم', nameEn: 'World Explorer', desc: 'اجمع 3 عناصر من العالم المفتوح', descEn: 'Collect 3 open-world items', objective: 'world_collect', target: 3, rewards: { xp: 90, gold: 160 } },
  { id: 'seals-perfect', kind: 'training', region: 'training', icon: '👐', name: 'أختام مثالية', nameEn: 'Perfect Seals', desc: 'نفّذ سلسلة أختام بتقييم Perfect مرة', descEn: 'Execute a Perfect seal chain once', objective: 'perfect_seals', target: 1, rewards: { xp: 80, gold: 140 } },
  { id: 'boss-weekly', kind: 'boss', region: 'dungeon', icon: '💀', name: 'صياد الزعماء', nameEn: 'Boss Hunter', desc: 'اهزم الزعيم مرتين', descEn: 'Defeat the boss twice', objective: 'boss_kill', target: 2, rewards: { xp: 350, gold: 800, item: 'mat-dragon' } },
];
const ACHIEVEMENTS = [
  { id: 'first-win', icon: '🥇', name: 'أول انتصار', nameEn: 'First Victory', stat: 'wins', target: 1, rewards: { gold: 100 }, title: 'المنتصر الأول', titleEn: 'First Victor' },
  { id: 'wins-10', icon: '🏆', name: 'عشرة انتصارات', nameEn: 'Ten Victories', stat: 'wins', target: 10, rewards: { gold: 400 }, title: 'بطل الأرينا', titleEn: 'Arena Champion' },
  { id: 'boss-1', icon: '👹', name: 'قاتل الزعماء', nameEn: 'Boss Slayer', stat: 'bossKills', target: 1, rewards: { gold: 300 }, title: 'قاتل الظلال', titleEn: 'Shadow Slayer' },
  { id: 'coop-5', icon: '🤝', name: 'رفيق السلاح', nameEn: 'Battle Companion', stat: 'coopWins', target: 5, rewards: { gold: 350 }, title: 'رفيق موثوق', titleEn: 'Trusted Ally' },
  { id: 'pvp-5', icon: '⚔️', name: 'مبارز', nameEn: 'Duelist', stat: 'pvpWins', target: 5, rewards: { gold: 350 }, title: 'المبارز', titleEn: 'The Duelist' },
  { id: 'battles-25', icon: '🎖️', name: 'محارب مخضرم', nameEn: 'Veteran', stat: 'battles', target: 25, rewards: { gold: 500 }, title: 'المخضرم', titleEn: 'The Veteran' },
  { id: 'rich-1000', icon: '💰', name: 'ثري القرية', nameEn: 'Village Rich', stat: 'goldEarned', target: 1000, rewards: { gold: 200 }, title: 'الثري', titleEn: 'The Wealthy' },
  { id: 'perfect-seals', icon: '👐', name: 'أيدي البرق', nameEn: 'Lightning Hands', stat: 'perfectSeals', target: 1, rewards: { gold: 200 }, title: 'سيد الأختام', titleEn: 'Seal Master' },
  { id: 'clan-join', icon: '🛡️', name: 'ابن العشيرة', nameEn: 'Clan Member', stat: 'clanJoined', target: 1, rewards: { gold: 150 }, title: 'ابن العشيرة', titleEn: 'Clanborn' },
  { id: 'chapter-1', icon: '📖', name: 'أول فصل', nameEn: 'First Chapter', stat: 'chapters', target: 1, rewards: { gold: 150 }, title: 'راوي الأسطورة', titleEn: 'Legend Teller' },
  { id: 'explorer', icon: '🌍', name: 'المستكشف', nameEn: 'Explorer', stat: 'worldCollects', target: 5, rewards: { gold: 250 }, title: 'المستكشف', titleEn: 'The Explorer' },
  { id: 'summoner', icon: '🐉', name: 'المستدعي', nameEn: 'Summoner', stat: 'summonUses', target: 3, rewards: { gold: 250 }, title: 'سيد الوحوش', titleEn: 'Beast Master' },
];
const nowMs = Date.now();
const EVENTS = [
  { id: 'moon-festival', icon: '🌕', name: 'مهرجان ضوء القمر', nameEn: 'Moonlight Festival', desc: 'هدية احتفالية لكل نينجا', descEn: 'A festival gift for every ninja', startsAt: nowMs - 86400000, endsAt: nowMs + 30 * 86400000, rewards: { gold: 250, xp: 60 } },
  { id: 'shadow-hunt', icon: '🌑', name: 'صيد الظلال', nameEn: 'Shadow Hunt', desc: 'مكافأة لمن يهزم الزعيم', descEn: 'Reward for boss slayers', startsAt: nowMs - 86400000, endsAt: nowMs + 14 * 86400000, rewards: { gold: 400, item: 'mat-crystal' }, requiresStat: { stat: 'bossKills', target: 1 } },
];
const DAILY_REWARDS = [100, 150, 200, 250, 300, 400, 600]; // gold by streak day
// Original redeem codes for SHINOBI LEGENDS only (public promo codes, once per account)
const REDEEM_CODES = {
  'MOONLIGHT2026': { title: 'احتفال قرية ضوء القمر', titleEn: 'Moonlight Village Celebration',
    rewards: { gold: 500, gems: 50, xp: 100, items: ['blade-moonfang', 'armor-moonfang', 'amulet-moonfang'], summon: 'owl-moonlight' } },
  'SHINOBI-START': { title: 'هدية بداية الشينوبي', titleEn: 'Shinobi Starter Gift',
    rewards: { gold: 300, items: [{ id: 'potion-hp', qty: 3 }, { id: 'potion-chakra', qty: 2 }] } },
  'BAMBOO-FEST': { title: 'مهرجان البامبو', titleEn: 'Bamboo Festival',
    rewards: { gold: 250, xp: 100, items: [{ id: 'mat-crystal', qty: 2 }] } },
};
const normalizeCode = c => String(c || '').trim().toUpperCase().replace(/\s+/g, '');

// ---------------- DB ----------------
let db = { accounts: {}, sessions: {}, clans: {}, reports: [] };
let saveTimer = null;
let pgPool = null;
let dbMode = process.env.DATABASE_URL ? 'postgres-pending' : 'json-file';
let dbReady = null;
function pruneSessions() {
  const now = Date.now();
  for (const [tok, s] of Object.entries(db.sessions)) if (!s || s.expires < now) delete db.sessions[tok];
}
function loadDbFile() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object') db = Object.assign(db, parsed);
  } catch { /* fresh db */ }
  pruneSessions();
}
/* Call once at startup; server waits for this before listening so account
   data is loaded before any login is served. Never throws: on any Postgres
   failure it falls back to the JSON file and reports dbMode honestly. */
function initDb() {
  if (dbReady) return dbReady;
  dbReady = (async () => {
    if (!process.env.DATABASE_URL) { loadDbFile(); dbMode = 'json-file'; return dbMode; }
    try {
      const { Pool } = require('pg');
      pgPool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 3 });
      await pgPool.query('CREATE TABLE IF NOT EXISTS shinobi_state (id INT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now())');
      const r = await pgPool.query('SELECT data FROM shinobi_state WHERE id = 1');
      if (r.rows[0] && r.rows[0].data) db = Object.assign(db, r.rows[0].data);
      else { loadDbFile(); await persistPg(); } /* migrate existing JSON state up */
      pruneSessions();
      dbMode = 'postgres';
      console.log('🗄️ Persistent Postgres storage active (DATABASE_URL)');
    } catch (e) {
      console.error('Postgres unavailable, falling back to JSON file:', e.message);
      pgPool = null; loadDbFile(); dbMode = 'json-file-fallback';
    }
    return dbMode;
  })();
  return dbReady;
}
async function persistPg() {
  if (!pgPool) return;
  await pgPool.query(
    'INSERT INTO shinobi_state (id, data, updated_at) VALUES (1, $1::jsonb, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()',
    [JSON.stringify(db)]);
}
let lastBackupAt = 0;
function backupDb() {
  // Safe backup: file mode keeps a timestamped copy + .bak; Postgres keeps row id=2.
  try {
    if (pgPool) { pgPool.query('INSERT INTO shinobi_state (id, data, updated_at) VALUES (2, $1::jsonb, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()', [JSON.stringify(db)]).catch(e => console.error('backup failed', e.message)); }
    else {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const stamp = new Date().toISOString().slice(0, 10);
      fs.writeFileSync(path.join(DATA_DIR, 'db-backup-' + stamp + '.json'), JSON.stringify(db));
    }
    lastBackupAt = Date.now();
  } catch (e) { console.error('backup failed', e.message); }
}
setInterval(backupDb, 6 * 3600 * 1000).unref();
function saveDb() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (pgPool) { persistPg().catch(e => console.error('db save failed', e.message)); return; }
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      try { if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, DB_FILE + '.bak'); } catch {}
      const tmp = DB_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db));
      fs.renameSync(tmp, DB_FILE);
    } catch (e) { console.error('db save failed', e); }
  }, 150);
  if (saveTimer.unref) saveTimer.unref();
}
loadDbFile(); /* sync baseline; initDb() upgrades to Postgres when configured */

const uid = () => crypto.randomBytes(8).toString('hex');
const levelOf = xp => Math.min(20, 1 + Math.floor(Math.sqrt((xp || 0) / 50)));
const itemById = id => ITEMS.find(i => i.id === id);
const summonById = id => SUMMONS.find(s => s.id === id);
const questById = id => QUESTS.find(q => q.id === id);
const todayKey = () => new Date().toISOString().slice(0, 10);
const weekKey = () => { const d = new Date(); const onejan = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + '-W' + Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7); };

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}
function defaultAccount(username) {
  return {
    id: uid(), username, createdAt: Date.now(), lastSeen: Date.now(),
    character: { name: username, gender: 'male', element: 'fire', color: '#e63946', team: ['kaito', 'yuna'] },
    xp: 0, gold: 300, gems: 0, wins: 0, losses: 0,
    rating: 1000, rankedWins: 0, rankedLosses: 0, pvpHistory: [],
    inventory: [{ uid: uid(), itemId: 'potion-hp', qty: 3, level: 1 }, { uid: uid(), itemId: 'mat-iron', qty: 2, level: 1 }],
    equipment: { weapon: null, armor: null, accessory: null },
    skills: { points: 0, learned: [] },
    quests: { active: {}, completed: [], history: [] },
    friends: [], friendRequestsIn: [], friendRequestsOut: [], blocked: [],
    clanId: null, mail: [], achievements: {}, titles: [], equippedTitle: null,
    summons: { owned: {}, equipped: null },
    daily: { lastClaim: null, streak: 0 }, eventsClaimed: [],
    settings: { musicVol: 0.7, sfxVol: 0.9, muted: false, quality: 'high', animations: true, lang: 'ar', notifications: true },
    stats: { battles: 0, bossKills: 0, coopWins: 0, pvpWins: 0, goldEarned: 0, summonUses: 0, perfectSeals: 0, clanJoined: 0, chapters: 0, worldCollects: 0 },
    season: { key: null, wins: 0, points: 0, claimed: [] }, clanRewardClaims: [],
    rewardedBattles: [], redeemedCodes: [],
  };
}
function ensureAccount(a) {
  if (!a) return a;
  a.stats = Object.assign({ battles: 0, bossKills: 0, coopWins: 0, pvpWins: 0, goldEarned: 0, summonUses: 0, perfectSeals: 0, clanJoined: 0, chapters: 0, worldCollects: 0 }, a.stats || {});
  a.season = a.season || { key: null, wins: 0, points: 0, claimed: [] };
  a.clanRewardClaims = a.clanRewardClaims || [];
  a.quests = a.quests || { active: {}, completed: [], history: [] };
  a.rewardedBattles = a.rewardedBattles || [];
  return a;
}
const seasonKey = () => new Date().toISOString().slice(0, 7); // monthly season
function accountById(id) { return Object.values(db.accounts).find(a => a.id === id) || null; }
const online = new Map(); // accountId -> Set<ws>
function isOnline(id) { const s = online.get(id); return !!(s && s.size); }
function pushToAccount(id, obj, ctx) {
  const s = online.get(id);
  if (s) for (const ws of s) ctx.send(ws, obj);
}
function publicProfile(a) {
  return {
    id: a.id, username: a.username, name: a.character.name, gender: a.character.gender,
    element: a.character.element, color: a.character.color, team: a.character.team,
    level: levelOf(a.xp), xp: a.xp, wins: a.wins, losses: a.losses, rating: a.rating,
    title: a.equippedTitle, clanId: a.clanId, online: isOnline(a.id), lastSeen: a.lastSeen,
    equipment: a.equipment,
  };
}
function publicAccount(a) {
  const copy = JSON.parse(JSON.stringify(a));
  delete copy.passHash; delete copy.salt;
  copy.level = levelOf(a.xp);
  copy.friendsList = a.friends.map(id => { const f = accountById(id); return f ? publicProfile(f) : null; }).filter(Boolean);
  copy.requestsIn = a.friendRequestsIn.map(id => { const f = accountById(id); return f ? publicProfile(f) : null; }).filter(Boolean);
  copy.clan = a.clanId && db.clans[a.clanId] ? publicClan(db.clans[a.clanId]) : null;
  return copy;
}
function publicClan(c) {
  return {
    id: c.id, name: c.name, leaderId: c.leaderId, createdAt: c.createdAt, level: 1 + Math.floor((c.points || 0) / 500), points: c.points || 0,
    activity: (c.activity || []).slice(-20),
    members: c.members.map(m => { const a = accountById(m.id); return { id: m.id, role: m.role, name: a ? a.character.name : '?', username: a ? a.username : '?', level: a ? levelOf(a.xp) : 1, online: isOnline(m.id) }; }),
    chat: (c.chat || []).slice(-30),
  };
}
function catalogs() {
  return { items: ITEMS, summons: SUMMONS, regions: REGIONS, npcs: NPCS, quests: QUESTS, achievements: ACHIEVEMENTS, events: EVENTS, rarities: RARITIES, rarityAr: RARITY_AR, dailyRewards: DAILY_REWARDS };
}
function equipBonuses(a) {
  const bonus = { attack: 0, defense: 0, hp: 0, chakra: 0, speed: 0, crit: 0, dodge: 0 };
  if (!a) return bonus;
  for (const slot of ['weapon', 'armor', 'accessory']) {
    const entry = a.inventory.find(i => i.uid === a.equipment[slot]);
    if (!entry) continue;
    const item = itemById(entry.itemId);
    if (!item) continue;
    const mul = 1 + ((entry.level || 1) - 1) * 0.25;
    for (const [k, v] of Object.entries(item.stats)) bonus[k] = (bonus[k] || 0) + v * mul;
  }
  bonus.attack = Math.round(bonus.attack); bonus.defense = Math.round(bonus.defense);
  bonus.hp = Math.round(bonus.hp); bonus.chakra = Math.round(bonus.chakra); bonus.speed = Math.round(bonus.speed);
  return bonus;
}
function addItem(a, itemId, qty) {
  const item = itemById(itemId);
  if (!item || qty <= 0) return;
  if (item.slot === 'consumable' || item.slot === 'material') {
    const ex = a.inventory.find(i => i.itemId === itemId);
    if (ex) { ex.qty += qty; return; }
  }
  a.inventory.push({ uid: uid(), itemId, qty, level: 1 });
}
function grantRewards(a, rewards) {
  if (!rewards) return;
  if (rewards.xp) a.xp += rewards.xp;
  if (rewards.gold) { a.gold += rewards.gold; a.stats.goldEarned += rewards.gold; }
  if (rewards.gems) a.gems += rewards.gems;
  if (rewards.item) addItem(a, rewards.item, rewards.itemQty || 1);
  if (Array.isArray(rewards.items)) for (const it of rewards.items) {
    if (typeof it === 'string') addItem(a, it, 1); else if (it && it.id) addItem(a, it.id, it.qty || 1);
  }
  if (rewards.summon && summonById(rewards.summon)) {
    if (!a.summons.owned[rewards.summon]) a.summons.owned[rewards.summon] = { level: 1 };
    if (!a.summons.equipped) a.summons.equipped = rewards.summon;
  }
}
function redeemForAccount(a, rawCode) {
  const code = normalizeCode(rawCode);
  const def = REDEEM_CODES[code];
  if (!def) return { ok: false, error: 'الكود غير صحيح. تأكد من كتابته كما هو.' };
  if (!Array.isArray(a.redeemedCodes)) a.redeemedCodes = [];
  if (a.redeemedCodes.includes(code)) return { ok: false, error: 'استعملت هذا الكود من قبل على هذا الحساب.' };
  a.redeemedCodes.push(code);
  grantRewards(a, def.rewards);
  sendMail(a, { kind: 'redeem', title: `🎁 كود مكافأة: ${def.title}`, titleEn: `🎁 Redeem code: ${def.titleEn}`,
    body: 'أُضيفت المكافآت إلى حسابك وحقيبتك واستدعاءاتك.', bodyEn: 'Rewards were added to your account, bag and summons.' });
  return { ok: true, code, title: def.title, titleEn: def.titleEn, rewards: def.rewards };
}
function sendMail(a, mail) {
  a.mail.unshift(Object.assign({ id: uid(), at: Date.now(), read: false, claimed: false }, mail));
  a.mail = a.mail.slice(0, 60);
}
function checkAchievements(a, ctx) {
  for (const ach of ACHIEVEMENTS) {
    if (a.achievements[ach.id]) continue;
    const val = ach.stat === 'wins' ? a.wins : (a.stats[ach.stat] || 0);
    if (val >= ach.target) {
      a.achievements[ach.id] = Date.now();
      if (!a.titles.includes(ach.title)) a.titles.push(ach.title);
      sendMail(a, { kind: 'achievement', title: `🏅 إنجاز: ${ach.name}`, titleEn: `🏅 Achievement: ${ach.nameEn}`, body: `حصلت على لقب «${ach.title}»`, bodyEn: `You earned the title "${ach.titleEn}"`, rewards: ach.rewards });
      if (ctx) pushToAccount(a.id, { type: 'notify', text: `🏅 ${ach.name}`, textEn: `🏅 ${ach.nameEn}` }, ctx);
    }
  }
}
function questProgress(a, objective, amount) {
  for (const [qid, prog] of Object.entries(a.quests.active)) {
    const q = questById(qid);
    if (!q || q.objective !== objective) continue;
    prog.progress = Math.min(q.target, (prog.progress || 0) + amount);
  }
}

// ---------------- matchmaking ----------------
const queues = { casual: [], ranked: [] };
const clampLevelSafe = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(20, Math.max(1, n)) : 1; };

// ---------------- main handler ----------------
// ctx: { send, fail, createRoom, sanitizePlayer, broadcast, publicState, log }
function handle(ws, msg, ctx) {
  const type = msg && msg.type;
  const metaTypes = ['auth_register', 'auth_login', 'auth_logout', 'auth_resume', 'meta', 'matchmake', 'matchmake_cancel'];
  if (!metaTypes.includes(type)) return false;
  const err = m => { ctx.fail(ws, m); return true; };
  const me = () => (ws.accountId ? ensureAccount(accountById(ws.accountId)) : null);
  const replyAccount = (extra) => {
    const a = me();
    ctx.send(ws, Object.assign({ type: 'account', account: a ? publicAccount(a) : null, catalogs: catalogs() }, extra || {}));
    return true;
  };
  const bindSession = (a) => {
    const token = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = { accountId: a.id, expires: Date.now() + SESSION_MS };
    ws.accountId = a.id;
    if (!online.has(a.id)) online.set(a.id, new Set());
    online.get(a.id).add(ws);
    a.lastSeen = Date.now();
    saveDb();
    return token;
  };

  if (type === 'auth_register') {
    const username = String(msg.username || '').trim();
    const password = String(msg.password || '');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return err('اسم المستخدم: 3-20 حرفًا إنجليزيًا/رقمًا/_.');
    if (password.length < 6) return err('كلمة السر 6 أحرف على الأقل.');
    const key = username.toLowerCase();
    if (db.accounts[key]) return err('اسم المستخدم محجوز.');
    const a = defaultAccount(username);
    a.salt = crypto.randomBytes(16).toString('hex');
    a.passHash = hashPassword(password, a.salt);
    if (msg.character && typeof msg.character === 'object') {
      a.character.name = String(msg.character.name || username).slice(0, 16);
      if (msg.character.gender === 'female') a.character.gender = 'female';
      if (['fire', 'water', 'lightning', 'earth', 'wind'].includes(msg.character.element)) a.character.element = msg.character.element;
      if (typeof msg.character.color === 'string') a.character.color = msg.character.color;
      if (Array.isArray(msg.character.team)) a.character.team = msg.character.team.slice(0, 2);
    }
    db.accounts[key] = a;
    if (Array.isArray(msg.guestCodes)) for (const c of msg.guestCodes.slice(0, 10)) redeemForAccount(a, c);
    sendMail(a, { kind: 'system', title: '🥷 مرحبًا بك في SHINOBI LEGENDS', titleEn: '🥷 Welcome to SHINOBI LEGENDS', body: 'هدية البداية: 200 ذهب', bodyEn: 'Starter gift: 200 gold', rewards: { gold: 200 } });
    const token = bindSession(a);
    return replyAccount({ token });
  }
  if (type === 'auth_login') {
    ws._loginFails = (ws._loginFails || []).filter(t => Date.now() - t < 60000);
    if (ws._loginFails.length >= 8) return err('محاولات دخول كثيرة — انتظر دقيقة.');
    const key = String(msg.username || '').trim().toLowerCase();
    const a = db.accounts[key];
    if (!a) return err('الحساب غير موجود.');
    const hash = hashPassword(String(msg.password || ''), a.salt);
    if (!crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(a.passHash))) { (ws._loginFails = ws._loginFails || []).push(Date.now()); return err('كلمة السر غير صحيحة.'); }
    const token = bindSession(a);
    return replyAccount({ token });
  }
  if (type === 'auth_resume') {
    const s = db.sessions[String(msg.token || '')];
    if (!s || s.expires < Date.now()) return err('انتهت الجلسة، سجّل دخولك مجددًا.');
    const a = accountById(s.accountId);
    if (!a) return err('الحساب غير موجود.');
    ws.accountId = a.id;
    if (!online.has(a.id)) online.set(a.id, new Set());
    online.get(a.id).add(ws);
    a.lastSeen = Date.now(); saveDb();
    return replyAccount({ token: msg.token });
  }
  if (type === 'auth_logout') {
    if (msg.token) delete db.sessions[String(msg.token)];
    const a = me();
    if (a && online.has(a.id)) online.get(a.id).delete(ws);
    ws.accountId = null;
    saveDb();
    ctx.send(ws, { type: 'account', account: null, catalogs: catalogs() });
    return true;
  }

  if (type === 'matchmake_cancel') {
    for (const k of Object.keys(queues)) queues[k] = queues[k].filter(q => q.ws !== ws);
    ctx.send(ws, { type: 'matchmaking', status: 'cancelled' });
    return true;
  }
  if (type === 'matchmake') {
    const ranked = msg.mode === 'ranked';
    const a = me();
    if (ranked && !a) return err('المباريات المصنفة تحتاج حسابًا.');
    for (const k of Object.keys(queues)) queues[k] = queues[k].filter(q => q.ws !== ws && q.ws.readyState === 1);
    const queue = ranked ? queues.ranked : queues.casual;
    const myLevel = a ? levelOf(a.xp) : clampLevelSafe(msg.player && msg.player.level);
    const myRating = a ? a.rating : 1000;
    const opponent = queue.find(q => (!a || q.accountId !== a.id) &&
      (Date.now() - q.at > 20000 || (Math.abs((q.rating || 1000) - myRating) <= 250 && Math.abs((q.level || 1) - myLevel) <= 4)));
    const myPlayer = ctx.sanitizePlayer(msg.player || {});
    attachToPlayer(ws, myPlayer);
    if (!opponent) {
      queue.push({ ws, player: myPlayer, accountId: a ? a.id : null, rating: a ? a.rating : 1000, level: myLevel, at: Date.now() });
      ctx.send(ws, { type: 'matchmaking', status: 'waiting', mode: ranked ? 'ranked' : 'casual' });
      return true;
    }
    queues[ranked ? 'ranked' : 'casual'] = queue.filter(q => q !== opponent);
    opponent.player.ws = opponent.ws;
    const room = ctx.createRoom('arena', opponent.player);
    room.ranked = ranked;
    myPlayer.ws = ws;
    room.players.push(myPlayer);
    opponent.ws.session = { code: room.code, playerId: opponent.player.id };
    ws.session = { code: room.code, playerId: myPlayer.id };
    ctx.log(room, ranked ? '🏆 مباراة مصنفة! بالتوفيق للفريقين.' : '⚔️ مباراة ودية عبر البحث عن خصم!');
    ctx.send(opponent.ws, { type: 'room_created', code: room.code, playerId: opponent.player.id, state: ctx.publicState(room) });
    ctx.send(ws, { type: 'joined', code: room.code, playerId: myPlayer.id, state: ctx.publicState(room) });
    ctx.broadcast(room);
    return true;
  }

  if (type === 'meta' && msg.action === 'pvp_challenge_accept') {
    const a = me();
    if (!a) return err('سجّل دخولك أولًا.');
    const challenger = accountById(msg.targetId);
    const challengerWs = challenger && online.has(challenger.id) ? [...online.get(challenger.id)].find(x => x.readyState === 1) : null;
    if (!challenger || !challengerWs) return err('المتحدي لم يعد متصلًا.');
    const mkPlayer = (sock, acc) => { const pl = ctx.sanitizePlayer({ name: acc.character.name, gender: acc.character.gender, element: acc.character.element, color: acc.character.color, level: levelOf(acc.xp), team: acc.character.team }); const saved = sock.accountId; sock.accountId = acc.id; attachToPlayer(sock, pl); sock.accountId = saved; pl.ws = sock; return pl; };
    const p1 = mkPlayer(challengerWs, challenger);
    const room = ctx.createRoom('arena', p1);
    room.ranked = !!msg.ranked;
    const p2 = mkPlayer(ws, a);
    room.players.push(p2);
    challengerWs.session = { code: room.code, playerId: p1.id };
    ws.session = { code: room.code, playerId: p2.id };
    ctx.log(room, `⚔️ تحدّي PvP: ${challenger.character.name} ضد ${a.character.name}!`, `⚔️ PvP challenge: ${challenger.character.name} vs ${a.character.name}!`);
    ctx.send(challengerWs, { type: 'room_created', code: room.code, playerId: p1.id, state: ctx.publicState(room) });
    ctx.send(ws, { type: 'joined', code: room.code, playerId: p2.id, state: ctx.publicState(room) });
    ctx.broadcast(room);
    return true;
  }

  // type === 'meta'
  const a = me();
  if (!a) return err('سجّل دخولك أولًا لاستخدام هذه الميزة.');
  const action = msg.action;
  const done = (extra) => { saveDb(); return replyAccount(extra); };

  switch (action) {
    case 'sync_character': {
      const c = msg.character || {};
      if (c.name) a.character.name = String(c.name).slice(0, 16);
      if (c.gender === 'female' || c.gender === 'male') a.character.gender = c.gender;
      if (['fire', 'water', 'lightning', 'earth', 'wind'].includes(c.element)) a.character.element = c.element;
      if (typeof c.color === 'string') a.character.color = c.color;
      if (Array.isArray(c.team) && c.team.length===2) a.character.team = c.team.slice(0, 2);
      return done();
    }
    case 'save_settings': {
      const s = msg.settings || {};
      for (const k of ['musicVol', 'sfxVol', 'muted', 'quality', 'animations', 'lang', 'notifications']) {
        if (s[k] !== undefined) a.settings[k] = s[k];
      }
      return done();
    }
    case 'redeem_code': {
      const r = redeemForAccount(a, msg.code);
      if (!r.ok) return err(r.error);
      return done({ redeem: { code: r.code, title: r.title, titleEn: r.titleEn, rewards: r.rewards } });
    }
    case 'buy_item': {
      const item = itemById(msg.itemId);
      if (!item) return err('غرض غير معروف.');
      const qty = Math.max(1, Math.min(99, parseInt(msg.qty, 10) || 1));
      const cost = item.price * qty;
      if (a.gold < cost) return err('ذهب غير كافٍ.');
      a.gold -= cost;
      addItem(a, item.id, qty);
      questProgress(a, 'buy_item', 1);
      return done();
    }
    case 'sell_item': {
      const idx = a.inventory.findIndex(i => i.uid === msg.uid);
      if (idx < 0) return err('الغرض غير موجود في حقيبتك.');
      const entry = a.inventory[idx];
      const item = itemById(entry.itemId);
      if (Object.values(a.equipment).includes(entry.uid)) return err('فكّ تجهيز الغرض قبل بيعه.');
      const qty = Math.max(1, Math.min(entry.qty, parseInt(msg.qty, 10) || 1));
      a.gold += Math.floor(item.price * 0.5) * qty;
      entry.qty -= qty;
      if (entry.qty <= 0) a.inventory.splice(idx, 1);
      return done();
    }
    case 'equip': {
      const entry = a.inventory.find(i => i.uid === msg.uid);
      if (!entry) return err('الغرض غير موجود.');
      const item = itemById(entry.itemId);
      if (!['weapon', 'armor', 'accessory'].includes(item.slot)) return err('هذا الغرض لا يُجهَّز.');
      a.equipment[item.slot] = entry.uid;
      return done();
    }
    case 'unequip': {
      if (['weapon', 'armor', 'accessory'].includes(msg.slot)) a.equipment[msg.slot] = null;
      return done();
    }
    case 'upgrade_item': {
      const entry = a.inventory.find(i => i.uid === msg.uid);
      if (!entry) return err('الغرض غير موجود.');
      const item = itemById(entry.itemId);
      if (!['weapon', 'armor', 'accessory'].includes(item.slot)) return err('لا يمكن ترقية هذا الغرض.');
      if ((entry.level || 1) >= 10) return err('وصل الغرض لأقصى مستوى ترقية.');
      const matId = entry.level >= 5 ? 'mat-crystal' : 'mat-iron';
      const mat = a.inventory.find(i => i.itemId === matId && i.qty >= 2);
      const goldCost = 80 * entry.level;
      if (!mat) return err(`تحتاج قطعتين من ${itemById(matId).name}.`);
      if (a.gold < goldCost) return err('ذهب غير كافٍ للترقية.');
      mat.qty -= 2;
      if (mat.qty <= 0) a.inventory = a.inventory.filter(i => i !== mat);
      a.gold -= goldCost;
      entry.level = (entry.level || 1) + 1;
      return done();
    }
    case 'accept_quest': {
      const q = questById(msg.questId);
      if (!q) return err('مهمة غير معروفة.');
      if (a.quests.active[q.id]) return err('المهمة مقبولة بالفعل.');
      if ((q.kind === 'main' || q.kind === 'side') && a.quests.completed.includes(q.id)) return err('أكملت هذه المهمة من قبل.');
      const period = q.kind === 'daily' ? todayKey() : q.kind === 'weekly' || q.kind === 'boss' ? weekKey() : null;
      if (period && a.quests.history.some(h => h.id === q.id && h.period === period)) return err('أكملت هذه المهمة في هذه الفترة.');
      a.quests.active[q.id] = { progress: 0, period, acceptedAt: Date.now() };
      return done();
    }
    case 'claim_quest': {
      const q = questById(msg.questId);
      const prog = q && a.quests.active[q.id];
      if (!q || !prog) return err('المهمة غير نشطة.');
      if ((prog.progress || 0) < q.target) return err('لم تكمل هدف المهمة بعد.');
      delete a.quests.active[q.id];
      if (!a.quests.completed.includes(q.id)) a.quests.completed.push(q.id);
      a.quests.history.push({ id: q.id, period: prog.period, at: Date.now() });
      grantRewards(a, q.rewards);
      checkAchievements(a, ctx);
      return done();
    }
    case 'abandon_quest': {
      delete a.quests.active[msg.questId];
      return done();
    }
    case 'buy_summon': {
      const s = summonById(msg.summonId);
      if (!s) return err('مخلوق غير معروف.');
      if (a.summons.owned[s.id]) return err('تملك هذا المخلوق بالفعل.');
      if (a.gold < s.price) return err('ذهب غير كافٍ.');
      a.gold -= s.price;
      a.summons.owned[s.id] = { level: 1 };
      if (!a.summons.equipped) a.summons.equipped = s.id;
      return done();
    }
    case 'equip_summon': {
      if (!a.summons.owned[msg.summonId]) return err('لا تملك هذا المخلوق.');
      a.summons.equipped = msg.summonId;
      return done();
    }
    case 'upgrade_summon': {
      const owned = a.summons.owned[msg.summonId];
      if (!owned) return err('لا تملك هذا المخلوق.');
      if (owned.level >= 10) return err('وصل المخلوق لأقصى مستوى.');
      const cost = 150 * owned.level;
      if (a.gold < cost) return err('ذهب غير كافٍ.');
      a.gold -= cost;
      owned.level += 1;
      return done();
    }
    case 'search_player': {
      const q = String(msg.query || '').trim().toLowerCase();
      const results = Object.values(db.accounts)
        .filter(x => x.id !== a.id && (x.username.toLowerCase().includes(q) || x.character.name.toLowerCase().includes(q)))
        .slice(0, 10).map(publicProfile);
      ctx.send(ws, { type: 'search_results', results });
      return true;
    }
    case 'friend_request': {
      const target = accountById(msg.targetId);
      if (!target || target.id === a.id) return err('لاعب غير موجود.');
      if (a.friends.includes(target.id)) return err('أنتما صديقان بالفعل.');
      if (a.blocked.includes(target.id) || target.blocked.includes(a.id)) return err('لا يمكن إرسال الطلب.');
      if (!target.friendRequestsIn.includes(a.id)) target.friendRequestsIn.push(a.id);
      if (!a.friendRequestsOut.includes(target.id)) a.friendRequestsOut.push(target.id);
      pushToAccount(target.id, { type: 'notify', text: `👥 طلب صداقة من ${a.character.name}`, textEn: `👥 Friend request from ${a.character.name}` }, ctx);
      pushToAccount(target.id, { type: 'account', account: publicAccount(target), catalogs: catalogs() }, ctx);
      saveDb();
      return done();
    }
    case 'friend_accept': {
      const target = accountById(msg.targetId);
      if (!target || !a.friendRequestsIn.includes(target.id)) return err('لا يوجد طلب من هذا اللاعب.');
      a.friendRequestsIn = a.friendRequestsIn.filter(id => id !== target.id);
      target.friendRequestsOut = target.friendRequestsOut.filter(id => id !== a.id);
      if (!a.friends.includes(target.id)) a.friends.push(target.id);
      if (!target.friends.includes(a.id)) target.friends.push(a.id);
      pushToAccount(target.id, { type: 'notify', text: `✅ ${a.character.name} قبل طلب صداقتك`, textEn: `✅ ${a.character.name} accepted your friend request` }, ctx);
      pushToAccount(target.id, { type: 'account', account: publicAccount(target), catalogs: catalogs() }, ctx);
      return done();
    }
    case 'friend_reject': {
      const target = accountById(msg.targetId);
      a.friendRequestsIn = a.friendRequestsIn.filter(id => id !== msg.targetId);
      if (target) target.friendRequestsOut = target.friendRequestsOut.filter(id => id !== a.id);
      return done();
    }
    case 'friend_remove': {
      const target = accountById(msg.targetId);
      a.friends = a.friends.filter(id => id !== msg.targetId);
      if (target) { target.friends = target.friends.filter(id => id !== a.id); pushToAccount(target.id, { type: 'account', account: publicAccount(target), catalogs: catalogs() }, ctx); }
      return done();
    }
    case 'block': {
      if (!a.blocked.includes(msg.targetId)) a.blocked.push(msg.targetId);
      a.friends = a.friends.filter(id => id !== msg.targetId);
      return done();
    }
    case 'unblock': {
      a.blocked = a.blocked.filter(id => id !== msg.targetId);
      return done();
    }
    case 'report': {
      db.reports.push({ from: a.id, target: String(msg.targetId || ''), reason: String(msg.reason || '').slice(0, 300), at: Date.now() });
      return done();
    }
    case 'dm': {
      const target = accountById(msg.targetId);
      const text = String(msg.text || '').trim().slice(0, 300);
      if (!target || !text) return err('رسالة غير صالحة.');
      if (target.blocked.includes(a.id)) return err('لا يمكن مراسلة هذا اللاعب.');
      sendMail(target, { kind: 'message', from: a.id, fromName: a.character.name, title: `💬 رسالة من ${a.character.name}`, titleEn: `💬 Message from ${a.character.name}`, body: text, bodyEn: text });
      pushToAccount(target.id, { type: 'dm', from: a.id, fromName: a.character.name, text }, ctx);
      pushToAccount(target.id, { type: 'account', account: publicAccount(target), catalogs: catalogs() }, ctx);
      saveDb();
      ctx.send(ws, { type: 'notify', text: '💬 أُرسلت الرسالة', textEn: '💬 Message sent' });
      return true;
    }
    case 'party_invite': {
      const target = accountById(msg.targetId);
      if (!target) return err('لاعب غير موجود.');
      if (!isOnline(target.id)) return err('الصديق غير متصل الآن.');
      pushToAccount(target.id, { type: 'party_invite', code: String(msg.code || ''), from: a.id, fromName: a.character.name }, ctx);
      ctx.send(ws, { type: 'notify', text: '📨 أُرسلت دعوة الغرفة', textEn: '📨 Room invite sent' });
      return true;
    }
    case 'clan_create': {
      if (a.clanId) return err('أنت في عشيرة بالفعل.');
      const name = String(msg.name || '').trim().slice(0, 24);
      if (name.length < 3) return err('اسم العشيرة 3 أحرف على الأقل.');
      if (Object.values(db.clans).some(c => c.name.toLowerCase() === name.toLowerCase())) return err('اسم العشيرة محجوز.');
      const clan = { id: uid(), name, leaderId: a.id, createdAt: Date.now(), level: 1, points: 0, activity: [{ text: `🛡️ أُنشئت العشيرة بواسطة ${a.character.name}`, at: Date.now() }], members: [{ id: a.id, role: 'leader' }], invites: [], chat: [] };
      a.stats.clanJoined = Math.max(1, a.stats.clanJoined || 0); checkAchievements(a, ctx);
      db.clans[clan.id] = clan;
      a.clanId = clan.id;
      return done();
    }
    case 'clan_invite': {
      const clan = a.clanId && db.clans[a.clanId];
      if (!clan) return err('لست في عشيرة.');
      const myRole = (clan.members.find(m => m.id === a.id) || {}).role;
      if (!['leader', 'officer'].includes(myRole)) return err('الدعوة للقائد والضباط فقط.');
      const target = accountById(msg.targetId);
      if (!target || target.clanId) return err('لا يمكن دعوة هذا اللاعب.');
      if (!clan.invites.includes(target.id)) clan.invites.push(target.id);
      sendMail(target, { kind: 'clan_invite', clanId: clan.id, title: `🛡️ دعوة لعشيرة ${clan.name}`, titleEn: `🛡️ Clan invite: ${clan.name}`, body: 'افتح قسم العشائر لقبول الدعوة', bodyEn: 'Open the clan tab to accept' });
      pushToAccount(target.id, { type: 'account', account: publicAccount(target), catalogs: catalogs() }, ctx);
      return done();
    }
    case 'clan_join': {
      const clan = db.clans[msg.clanId];
      if (!clan) return err('العشيرة غير موجودة.');
      if (a.clanId) return err('أنت في عشيرة بالفعل.');
      if (!clan.invites.includes(a.id) && msg.clanId !== 'open') return err('تحتاج دعوة للانضمام لهذه العشيرة.');
      clan.invites = clan.invites.filter(id => id !== a.id);
      clan.members.push({ id: a.id, role: 'member' });
      a.clanId = clan.id;
      clan.activity = (clan.activity || []).concat({ text: `👋 انضم ${a.character.name} إلى العشيرة`, at: Date.now() }).slice(-50);
      a.stats.clanJoined = Math.max(1, a.stats.clanJoined || 0); checkAchievements(a, ctx);
      return done();
    }
    case 'clan_list': {
      ctx.send(ws, { type: 'clan_list', clans: Object.values(db.clans).sort((x, y) => (y.points || 0) - (x.points || 0)).slice(0, 20).map((c, i) => ({ rank: i + 1, id: c.id, name: c.name, members: c.members.length, level: 1 + Math.floor((c.points || 0) / 500), points: c.points || 0, invited: c.invites.includes(a.id) })) });
      return true;
    }
    case 'clan_leave': {
      const clan = a.clanId && db.clans[a.clanId];
      if (clan) {
        clan.members = clan.members.filter(m => m.id !== a.id);
        if (!clan.members.length) delete db.clans[clan.id];
        else if (clan.leaderId === a.id) { clan.leaderId = clan.members[0].id; clan.members[0].role = 'leader'; }
      }
      a.clanId = null;
      return done();
    }
    case 'clan_role': {
      const clan = a.clanId && db.clans[a.clanId];
      if (!clan || clan.leaderId !== a.id) return err('تغيير الأدوار للقائد فقط.');
      const member = clan.members.find(m => m.id === msg.targetId);
      if (!member || member.id === a.id) return err('عضو غير صالح.');
      member.role = msg.role === 'officer' ? 'officer' : 'member';
      return done();
    }
    case 'clan_kick': {
      const clan = a.clanId && db.clans[a.clanId];
      if (!clan) return err('لست في عشيرة.');
      const myRole = (clan.members.find(m => m.id === a.id) || {}).role;
      if (!['leader', 'officer'].includes(myRole)) return err('الطرد للقائد والضباط فقط.');
      const target = accountById(msg.targetId);
      clan.members = clan.members.filter(m => m.id !== msg.targetId);
      if (target && target.clanId === clan.id) { target.clanId = null; pushToAccount(target.id, { type: 'account', account: publicAccount(target), catalogs: catalogs() }, ctx); }
      return done();
    }
    case 'clan_chat': {
      const clan = a.clanId && db.clans[a.clanId];
      const text = String(msg.text || '').trim().slice(0, 300);
      if (!clan || !text) return err('رسالة غير صالحة.');
      const entry = { from: a.id, fromName: a.character.name, text, at: Date.now() };
      clan.chat = (clan.chat || []).concat(entry).slice(-50);
      for (const m of clan.members) {
        const member = accountById(m.id);
        if (member) pushToAccount(m.id, { type: 'account', account: publicAccount(member), catalogs: catalogs() }, ctx);
      }
      saveDb();
      return true;
    }
    case 'mail_claim': {
      const mail = a.mail.find(m => m.id === msg.mailId);
      if (!mail) return err('الرسالة غير موجودة.');
      if (mail.claimed) return err('استلمت هذه المكافأة من قبل.');
      mail.claimed = true; mail.read = true;
      grantRewards(a, mail.rewards);
      checkAchievements(a, ctx);
      return done();
    }
    case 'mail_read': {
      const mail = a.mail.find(m => m.id === msg.mailId);
      if (mail) mail.read = true;
      return done();
    }
    case 'daily_claim': {
      const today = todayKey();
      if (a.daily.lastClaim === today) return err('استلمت مكافأة اليوم بالفعل.');
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      a.daily.streak = a.daily.lastClaim === yesterday ? Math.min(7, a.daily.streak + 1) : 1;
      a.daily.lastClaim = today;
      const gold = DAILY_REWARDS[a.daily.streak - 1];
      grantRewards(a, { gold, xp: 20 });
      questProgress(a, 'daily_login', 1);
      return done({ dailyGold: gold });
    }
    case 'event_claim': {
      const ev = EVENTS.find(e => e.id === msg.eventId);
      if (!ev) return err('فعالية غير معروفة.');
      const now = Date.now();
      if (now < ev.startsAt || now > ev.endsAt) return err('الفعالية غير نشطة الآن.');
      if (a.eventsClaimed.includes(ev.id)) return err('استلمت مكافأة هذه الفعالية من قبل.');
      if (ev.requiresStat && (a.stats[ev.requiresStat.stat] || 0) < ev.requiresStat.target) return err('لم تحقق شرط الفعالية بعد.');
      a.eventsClaimed.push(ev.id);
      grantRewards(a, ev.rewards);
      return done();
    }
    case 'equip_title': {
      if (msg.title && !a.titles.includes(msg.title)) return err('لا تملك هذا اللقب.');
      a.equippedTitle = msg.title || null;
      return done();
    }
    case 'clan_reward_claim': {
      const clan = a.clanId && db.clans[a.clanId];
      if (!clan) return err('لست في عشيرة.');
      const wk = weekKey();
      if ((clan.points || 0) < 100) return err('عشيرتك تحتاج 100 نقطة على الأقل لمكافأة الأسبوع.');
      if (a.clanRewardClaims.includes(wk)) return err('استلمت مكافأة العشيرة هذا الأسبوع.');
      a.clanRewardClaims.push(wk);
      grantRewards(a, { gold: 200, xp: 60 });
      clan.activity = (clan.activity || []).concat({ text: `🎁 ${a.character.name} استلم مكافأة العشيرة الأسبوعية`, at: Date.now() }).slice(-50);
      return done();
    }
    case 'pvp_challenge': {
      const target = accountById(msg.targetId);
      if (!target || target.id === a.id) return err('لاعب غير موجود.');
      if (!isOnline(target.id)) return err('اللاعب غير متصل الآن.');
      if (target.blocked.includes(a.id)) return err('لا يمكن تحدي هذا اللاعب.');
      pushToAccount(target.id, { type: 'pvp_challenge', from: a.id, fromName: a.character.name, level: levelOf(a.xp), rating: a.rating }, ctx);
      ctx.send(ws, { type: 'notify', text: '⚔️ أُرسل التحدي', textEn: '⚔️ Challenge sent' });
      return true;
    }
    case 'pvp_challenge_reject': {
      const target = accountById(msg.targetId);
      if (target) pushToAccount(target.id, { type: 'notify', text: `❌ ${a.character.name} رفض التحدي`, textEn: `❌ ${a.character.name} declined the challenge` }, ctx);
      return true;
    }
    case 'season_claim': {
      const sk = seasonKey();
      if (a.season.key !== sk) { a.season = { key: sk, wins: 0, points: 0, claimed: [] }; }
      const tiers = [{ points: 100, gold: 300 }, { points: 300, gold: 800 }, { points: 600, gold: 1800 }];
      const tier = tiers.find(t => a.season.points >= t.points && !a.season.claimed.includes(t.points));
      if (!tier) return err('لا مكافأة موسمية جاهزة بعد (100/300/600 نقطة).');
      a.season.claimed.push(tier.points);
      grantRewards(a, { gold: tier.gold, xp: 80 });
      return done();
    }
    case 'leaderboard': {
      const top = Object.values(db.accounts).sort((x, y) => y.rating - x.rating).slice(0, 20).map(publicProfile);
      ctx.send(ws, { type: 'leaderboard', top });
      return true;
    }
    default:
      return err('طلب غير معروف.');
  }
}

function attachToPlayer(ws, player) {
  const a = ws.accountId ? accountById(ws.accountId) : null;
  player.accountId = a ? a.id : null;
  player.summonUsed = false;
  if (a) {
    player.name = a.character.name;
    player.gender = a.character.gender;
    player.element = a.character.element;
    player.color = a.character.color;
    if ((a.character.team || []).length === 2) player.team = a.character.team.slice(0, 2);
    player.level = levelOf(a.xp);
    player.equipBonuses = equipBonuses(a);
    const sid = a.summons.equipped;
    player.summon = sid && a.summons.owned[sid] ? { id: sid, level: a.summons.owned[sid].level } : null;
    player.title = a.equippedTitle;
    player.rating = a.rating;
  } else {
    player.equipBonuses = null;
    player.summon = null;
  }
  return player;
}

// Called by server when a battle finishes: server-side rewards exactly once.
function onBattleFinish(room, ctx) {
  if (!room.battleId || room.rewardApplied) return;
  room.rewardApplied = true;
  const rankedPlayers = [];
  for (const p of room.players) {
    const a = p.accountId ? accountById(p.accountId) : null;
    if (!a) continue;
    if (a.rewardedBattles.includes(room.battleId)) continue;
    a.rewardedBattles.push(room.battleId);
    a.rewardedBattles = a.rewardedBattles.slice(-100);
    const won = (room.mode === 'coop' || room.mode === 'solo' || room.mode === 'team') ? room.winner === 'players' : room.winner === p.id;
    const full = won || room.mode === 'coop' || room.mode === 'solo' || room.mode === 'team';
    const xp = room.rewards ? (full ? room.rewards.xp : Math.floor(room.rewards.xp / 3)) : 0;
    const gold = room.rewards ? (full ? room.rewards.gold : Math.floor(room.rewards.gold / 3)) : 0;
    grantRewards(a, { xp, gold });
    a.stats.battles += 1;
    questProgress(a, 'battles', 1);
    if (room.sealPerfect) { a.stats.perfectSeals += room.sealPerfect; questProgress(a, 'perfect_seals', room.sealPerfect); }
    if (room.missionId === 'training' || room.missionId === 'teacher') questProgress(a, 'training', 1);
    if (room.mode === 'arena' || room.mode === 'coop') questProgress(a, 'online_battle', 1);
    if (won && a.clanId && db.clans[a.clanId]) {
      const clan = db.clans[a.clanId];
      clan.points = (clan.points || 0) + 25;
      clan.activity = (clan.activity || []).concat({ text: `🏆 ${a.character.name} انتصر (+25 نقطة عشيرة)`, at: Date.now() }).slice(-50);
      questProgress(a, 'clan_win', 1);
    }
    if (room.mode === 'arena') {
      const sk = seasonKey();
      if (a.season.key !== sk) a.season = { key: sk, wins: 0, points: 0, claimed: [] };
      a.season.points += won ? 30 : 10;
      if (won) a.season.wins += 1;
    }
    if (won) {
      a.wins += 1;
      questProgress(a, 'win_any', 1);
      if (room.mode === 'coop') { a.stats.coopWins += 1; questProgress(a, 'win_coop', 1); a.stats.bossKills += 1; questProgress(a, 'boss_kill', 1); } else if (room.mode === 'solo' && ['zaroth','dragon','oni','hunt-wolf','hunt-oni','hunt-dragon','hunt-duo'].includes(room.missionId)) { a.stats.bossKills += 1; questProgress(a, 'boss_kill', 1); }
      else { a.stats.pvpWins += 1; questProgress(a, 'win_pvp', 1); }
    } else a.losses += 1;
    if (room.mode === 'arena') {
      a.pvpHistory.unshift({ at: Date.now(), won, ranked: !!room.ranked, rating: a.rating });
      a.pvpHistory = a.pvpHistory.slice(0, 20);
    }
    checkAchievements(a, ctx);
    rankedPlayers.push({ a, won });
    pushToAccount(a.id, { type: 'account', account: publicAccount(a), catalogs: catalogs() }, ctx);
  }
  if (room.ranked && rankedPlayers.length === 2) {
    const [x, y] = rankedPlayers;
    const expectedX = 1 / (1 + Math.pow(10, (y.a.rating - x.a.rating) / 400));
    const delta = Math.round(32 * ((x.won ? 1 : 0) - expectedX));
    x.a.rating = Math.max(100, x.a.rating + delta);
    y.a.rating = Math.max(100, y.a.rating - delta);
    if (x.won) { x.a.rankedWins += 1; y.a.rankedLosses += 1; } else { y.a.rankedWins += 1; x.a.rankedLosses += 1; }
    for (const { a } of rankedPlayers) pushToAccount(a.id, { type: 'account', account: publicAccount(a), catalogs: catalogs() }, ctx);
  }
  saveDb();
}

function onDisconnect(ws) {
  if (ws.accountId && online.has(ws.accountId)) {
    online.get(ws.accountId).delete(ws);
    const a = accountById(ws.accountId);
    if (a) { a.lastSeen = Date.now(); saveDb(); }
  }
  for (const k of Object.keys(queues)) queues[k] = queues[k].filter(q => q.ws !== ws);
}

// Summon battle action. helpers: { dealDamage, applyStatus, setEvent, log }
function summonAction(room, player, fighter, target, allies, helpers) {
  if (!fighter.isMain) return 'الاستدعاء يقوده النينجا الرئيسي.';
  if (!player.summon) return 'لا مخلوق مجهزًا. اشترِ مخلوقًا من قسم الاستدعاءات.';
  if (player.summonUsed) return 'استدعيت مخلوقك بالفعل في هذه المعركة.';
  const s = summonById(player.summon.id);
  if (!s) return 'مخلوق غير معروف.';
  player.summonUsed = true;
  const lvlMul = 1 + (player.summon.level - 1) * 0.15;
  const a = player.accountId ? accountById(player.accountId) : null;
  if (a) { a.stats.summonUses += 1; questProgress(a, 'summon_use', 1); checkAchievements(a, null); saveDb(); }
  if (s.kind === 'attack') {
    if (!target) return 'لا يوجد هدف.';
    const res = helpers.dealDamage(room, fighter, target, fighter.attackPower * s.power * lvlMul, { noDodge: true });
    helpers.log(room, `${s.icon} استدعاء! ${s.name} ضرب ${target.name} بقوة ${res.amount}!`,
      `${s.icon} Summon! ${s.nameEn} hit ${target.nameEn || target.name} for ${res.amount}!`);
    helpers.setEvent(room, { kind: 'summon', actorId: fighter.id, targetId: target.id, amount: res.amount, crit: res.crit, advantage: res.advantage || null, element: s.element, icon: s.icon, skillName: s.name, skillNameEn: s.nameEn });
  } else if (s.kind === 'heal') {
    const hurt = allies.slice().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] || fighter;
    const heal = Math.round(hurt.maxHp * s.power * lvlMul);
    hurt.hp = Math.min(hurt.maxHp, hurt.hp + heal);
    helpers.log(room, `${s.icon} استدعاء! ${s.name} عالج ${hurt.name} واستعاد ${heal} صحة.`,
      `${s.icon} Summon! ${s.nameEn} healed ${hurt.nameEn || hurt.name} for ${heal} HP.`);
    helpers.setEvent(room, { kind: 'summon', actorId: fighter.id, targetId: hurt.id, amount: heal, mode: 'heal', icon: s.icon, skillName: s.name, skillNameEn: s.nameEn });
  } else if (s.kind === 'shield') {
    for (const ally of allies) { helpers.applyStatus(room, ally, 'shield'); helpers.applyStatus(room, ally, 'defUp'); }
    helpers.log(room, `${s.icon} استدعاء! ${s.name} منح الفريق درعًا ودفاعًا.`,
      `${s.icon} Summon! ${s.nameEn} shielded the whole team.`);
    helpers.setEvent(room, { kind: 'summon', actorId: fighter.id, targetId: fighter.id, amount: 0, mode: 'shield', icon: s.icon, skillName: s.name, skillNameEn: s.nameEn });
  } else { // buff
    for (const ally of allies) { helpers.applyStatus(room, ally, 'atkUp'); ally.chakra = Math.min(ally.maxChakra, ally.chakra + 20); }
    helpers.log(room, `${s.icon} استدعاء! ${s.name} قوّى هجوم الفريق وشحن شاكراهم.`,
      `${s.icon} Summon! ${s.nameEn} buffed team attack and chakra.`);
    helpers.setEvent(room, { kind: 'summon', actorId: fighter.id, targetId: fighter.id, amount: 0, mode: 'buff', icon: s.icon, skillName: s.name, skillNameEn: s.nameEn });
  }
  return null;
}

function grantWorldReward(ws, rewards) {
  const a = ws.accountId ? ensureAccount(accountById(ws.accountId)) : null;
  if (!a) return false; // guests get the toast; client adds guest profile rewards
  grantRewards(a, rewards);
  a.stats.worldCollects += 1;
  questProgress(a, 'world_collect', 1);
  checkAchievements(a, null);
  saveDb();
  return true;
}

module.exports = { grantWorldReward, backupDb, lastBackupAt: () => lastBackupAt, handle, attachToPlayer, onBattleFinish, onDisconnect, summonAction, catalogs, equipBonuses, redeemForAccount, REDEEM_CODES, initDb, dbStatus: () => dbMode, _db: () => db };
