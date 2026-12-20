'use strict';
/* SHINOBI LEGENDS client — 2D colored manga, bamboo, circular icons, ar/en, generated audio. */
const $ = s => document.querySelector(s);
const ELEMENTS = {
  fire: { name: 'نار', nameEn: 'Fire', icon: '🔥', color: '#ff6b35' },
  water: { name: 'ماء', nameEn: 'Water', icon: '💧', color: '#4cc9f0' },
  lightning: { name: 'برق', nameEn: 'Lightning', icon: '⚡', color: '#ffd60a' },
  earth: { name: 'أرض', nameEn: 'Earth', icon: '🪨', color: '#b08968' },
  wind: { name: 'ريح', nameEn: 'Wind', icon: '🌪️', color: '#80ed99' },
};
const COLORS = ['#e63946', '#4361ee', '#2a9d8f', '#7209b7', '#f77f00', '#22223b', '#ef476f', '#06d6a0'];
const COMPANIONS = [
  { id: 'kaito', name: 'كايتو', nameEn: 'Kaito', role: 'attacker', element: 'lightning', gender: 'male', color: '#4361ee' },
  { id: 'yuna', name: 'يونا', nameEn: 'Yuna', role: 'support', element: 'water', gender: 'female', color: '#2a9d8f' },
  { id: 'goro', name: 'غورو', nameEn: 'Goro', role: 'defender', element: 'earth', gender: 'male', color: '#f77f00' },
  { id: 'hana', name: 'هانا', nameEn: 'Hana', role: 'attacker', element: 'fire', gender: 'female', color: '#e63946' },
  { id: 'ren', name: 'رين', nameEn: 'Ren', role: 'support', element: 'wind', gender: 'male', color: '#06d6a0' },
  { id: 'saki', name: 'ساكي', nameEn: 'Saki', role: 'defender', element: 'water', gender: 'female', color: '#7209b7' },
];
const ROLES = { attacker: ['مهاجم', 'Attacker'], support: ['داعم', 'Support'], defender: ['مدافع', 'Defender'] };
const ART = { female:'assets/hero-female.webp', male:'assets/hero-male.webp', boss:'assets/boss-zaroth.webp',
  kaito:'assets/companion-lightning.webp', hana:'assets/companion-fire.webp', saki:'assets/companion-shield.webp',
  yuna:'assets/companion-water.webp', goro:'assets/companion-earth.webp', ren:'assets/companion-wind.webp',
  guard:'assets/enemy-guard.webp', commander:'assets/enemy-commander.webp', scout:'assets/enemy-scout.webp', wolf:'assets/monster-wolf.webp', captain:'assets/enemy-captain.webp', oni:'assets/monster-oni.webp' };
function artFor(f){ if(!f) return ART.scout;
  if(f.isMain) return ART[f.gender==='female'?'female':'male'];
  const n=(f.nameEn||'');
  if(n.includes('Zaroth')) return ART.boss;
  const c=COMPANIONS.find(x=>x.id===f.id||x.nameEn===n);
  if(c && ART[c.id]) return ART[c.id];
  if(/wolf/i.test(n)) return ART.wolf;
  if(/captain/i.test(n)) return ART.captain;
  if(/oni|brute/i.test(n)) return ART.oni;
  if(/commander|king|lord/i.test(n)) return ART.commander;
  if(/guard|warden/i.test(n)) return ART.guard;
  return ART.scout; }
const CUT = {}; Object.keys(ART).forEach(k=>{ CUT[k]=ART[k].replace('assets/','assets/cut/'); });
function cutFor(f){ const a=artFor(f); return a.replace('assets/','assets/cut/'); }
const SEAL_NAMES = { tiger: ['نمر 🐯', 'Tiger'], dragon: ['تنين 🐉', 'Dragon'], snake: ['ثعبان 🐍', 'Snake'], bird: ['طائر 🐦', 'Bird'], ram: ['كبش 🐏', 'Ram'], horse: ['حصان 🐴', 'Horse'], monkey: ['قرد 🐵', 'Monkey'], rat: ['فأر 🐭', 'Rat'], ox: ['ثور 🐂', 'Ox'], boar: ['خنزير بري 🐗', 'Boar'] };
let SKILLS = null; // from server state; fallback for skill tree before connecting
const FALLBACK_SKILLS = {
  fire: { ninjutsu: [{ id: 'fire1', name: 'كرة اللهب', nameEn: 'Flame Orb', icon: '🔥', level: 1, cost: 12 }], taijutsu: { name: 'قبضة اللهب', nameEn: 'Flame Fist', icon: '👊', level: 1, cost: 6 }, genjutsu: { name: 'وهم الجمر', nameEn: 'Ember Illusion', icon: '👁️', level: 2, cost: 14 }, ultimate: { name: 'قلب البركان', nameEn: 'Volcano Heart', icon: '🌋', level: 4, cost: 45 } },
};

// ---------- i18n ----------
let lang = localStorage.getItem('shinobi-lang') || 'ar';
const T = {
  settings: ['الإعدادات', 'Settings'], musicVol: ['حجم الموسيقى', 'Music volume'], sfxVol: ['حجم المؤثرات', 'SFX volume'],
  mute: ['كتم الصوت', 'Mute'], close: ['إغلاق', 'Close'], village: ['قرية ضوء القمر 🌙', 'Moonlight Village 🌙'],
  homeSub: ['اصنع النينجا الخاص بك، اختر رفيقين لفريقك، ثم تحدَّ صديقك أو قاتلا معًا!', 'Create your ninja, pick 2 companions, then challenge a friend or fight together!'],
  ninjaName: ['اسم النينجا', 'Ninja name'], gender: ['الجنس', 'Gender'], male: ['ذكر', 'Male'], female: ['أنثى', 'Female'],
  element: ['العنصر', 'Element'], outfit: ['لون الزي', 'Outfit color'], teamTitle: ['👥 فريقك: اختر رفيقين', '👥 Your team: pick 2 companions'],
  createArena: ['⚔️ إنشاء غرفة أرينا (فريق ضد فريق)', '⚔️ Create arena room (team vs team)'],
  createCoop: ['🤝 إنشاء مهمة مشتركة (مع صديق)', '🤝 Create co-op mission (with a friend)'],
  join: ['🚪 انضم برمز', '🚪 Join by code'], skillTree: ['🌳 شجرة المهارات', '🌳 Skill tree'],
  homeHint: ['شارك رابط الدعوة أو رمز الغرفة مع صديقك لينضم إليك مباشرة.', 'Share the invite link or room code so your friend can join.'],
  roomCode: ['رمز الغرفة', 'Room code'], copyInvite: ['🔗 نسخ رابط الدعوة', '🔗 Copy invite link'], share: ['📤 مشاركة', '📤 Share'],
  leave: ['🚪 مغادرة الغرفة', '🚪 Leave room'], rematch: ['🔁 مباراة أخرى', '🔁 Rematch'], backHome: ['🏠 العودة للقرية', '🏠 Back to village'],
  skillTreeTitle: ['🌳 شجرة المهارات', '🌳 Skill Tree'], back: ['↩️ رجوع', '↩️ Back'],
  ready: ['✅ أنا جاهز!', "✅ I'm ready!"], waitingReady: ['⏳ بانتظار صديقك... (اضغط للإلغاء)', '⏳ Waiting for friend... (tap to cancel)'],
  you: ['أنت', 'You'], level: ['مستوى', 'Level'], yourTurn: ['🎯 دور', "🎯 Turn:"], pickMove: ['اختر حركتك', 'pick your move'],
  waitingTurn: ['⏳ دور', '⏳ Turn:'], battleOver: ['🏁 انتهت المعركة', '🏁 Battle over'], round: ['جولة', 'Round'],
  attack: ['هجوم', 'Attack'], chakra: ['شاكرا', 'Chakra'], ninjutsu: ['نينجتسو', 'Ninjutsu'], taijutsu: ['تايجتسو', 'Taijutsu'],
  genjutsu: ['غينجتسو', 'Genjutsu'], defend: ['دفاع', 'Defend'], items: ['أدوات', 'Items'], ultimate: ['ألتميت', 'Ultimate'],
  combined: ['مشترك', 'Combined'], support: ['دعم', 'Support'], heal: ['علاج', 'Heal'], shield: ['درع', 'Shield'], summon: ['استدعاء', 'Summon'],
  victory: ['🏆 انتصار!', '🏆 Victory!'], defeat: ['💀 هزيمة... حاول مجددًا', '💀 Defeat... try again'],
  rewards: ['المكافآت', 'Rewards'], xp: ['خبرة', 'XP'], gold: ['ذهب', 'gold'],
  arenaRoom: ['⚔️ أرينا التحدي — فريق ضد فريق', '⚔️ Arena — team vs team'], coopRoom: ['🤝 مهمة مشتركة ضد ملك الظلال', '🤝 Co-op mission vs the Shadow King'],
  waitingFriend: ['بانتظار صديقك...', 'Waiting for your friend...'], shareHint: ['شارك الرابط أو الرمز', 'Share the link or code'],
  bothReady: ['اضغطا «جاهز» معًا لبدء المعركة!', 'Both press Ready to start!'],
  inviteHint: ['أرسل رابط الدعوة لصديقك، وعندما ينضم اضغطا «جاهز» معًا.', 'Send the invite link; when your friend joins, both press Ready.'],
  disconnected: ['📴 منقطع', '📴 Offline'], isReady: ['✅ جاهز', '✅ Ready'], notReady: ['⏳ بانتظار الجاهزية', '⏳ Not ready'],
  crit: ['نقدي!', 'CRIT!'], dodge: ['تفادى!', 'Dodged!'], seals: ['أختام اليد', 'Hand seals'],
  splashTag: ['أساطير الشينوبي — قاتل مع أصدقائك أونلاين!', 'Legendary ninja battles with your friends, online!'],
  play: ['▶️ العب الآن', '▶️ Play now'], loginBtn: ['👤 تسجيل الدخول / حساب', '👤 Log in / Account'],
  guestBtn: ['🥷 العب كضيف', '🥷 Play as guest'], howBtn: ['❓ كيف تلعب؟', '❓ How to play'],
  how1t: ['1) اصنع نينجاك', '1) Create your ninja'], how1: ['اختر الجنس والعنصر ولون الزي ورفيقين لفريقك.', 'Pick gender, element, outfit and 2 companions.'],
  how2t: ['2) ادعُ صديقك', '2) Invite a friend'], how2: ['أنشئ غرفة أرينا أو مهمة مشتركة وشارك الرابط أو الرمز.', 'Create an arena or co-op room and share the link or code.'],
  how3t: ['3) قاتل بالمهارات', '3) Fight with skills'], how3: ['أختام يد، شحن شاكرا بهالة، ألتميت وهجوم مشترك!', 'Hand seals, chakra aura charge, ultimates and combined attacks!'],
  soloTitle: ['🗡️ المغامرة الفردية (الأساسية)', '🗡️ Solo Adventure (main mode)'],
  soloSub: ['العب وحدك مع فريقك ضد الظلال — بدون تسجيل وبدون أصدقاء.', 'Play alone with your team vs the shadows — no login, no friends needed.'],
  onlineTitle: ['🌐 الأونلاين مع الأصدقاء (اختياري)', '🌐 Online with friends (optional)'],
  soloStage: ['مهمة فردية', 'Solo mission'], locked: ['مقفلة', 'Locked'], lobbySolo:['المغامرة الفردية','Solo Adventure'], lobbySoloSub:['العب وحدك ضد الوحوش — الأساس','Play alone vs monsters — main mode'],
  lobbyOnline:['الأونلاين مع الأصدقاء','Online with Friends'], lobbyOnlineSub:['اختياري — ادعُ صديقك','Optional — invite a friend'],
  lobbyArena:['الأرينا','Arena'], lobbyArenaSub:['فريق ضد فريق','Team vs team'], lobbyShop:['المتجر والحقيبة','Shop & Bag'], lobbyShopSub:['معدات وأدوات','Gear and items'],
  lobbySkills:['المهارات','Skills'], lobbySkillsSub:['شجرة المهارات','Skill tree'], lobbyTeam:['الفريق','Team'], lobbyTeamSub:['اختر رفيقين','Pick 2 companions'],
  lobbyQuests:['المهام والعالم','Quests & World'], lobbyQuestsSub:['مناطق ومهام يومية','Regions and daily quests'], lobbySettingsSub:['الصوت واللغة والجودة','Sound, language, quality'],
  weekendEvent:['حدث نهاية الأسبوع: خبرة ×2 • ذهب ×2','Weekend Event: Double EXP • Double Gold'],
  lobbyHq:['المقر والأكواد','Headquarters & Codes'], lobbyHqSub:['أكواد مكافآت ومعدات واستدعاء','Redeem codes, gear & summons'],
  lobbyMissions:['غرفة المهام','Mission Room'], lobbySummons:['الاستدعاءات','Summons'], lobbySummonsSub:['مخلوقات تقاتل معك','Creatures that fight with you'],
  lobbyClan:['العشيرة','Clan'], lobbyClanSub:['العب مع عشيرتك','Play with your clan'],
  lobbyEvents:['الفعاليات','Events'], lobbyEventsSub:['مكافآت مضاعفة وهدايا','Double rewards & gifts'],
  festivalBanner:['مهرجان ضوء القمر: كود MOONLIGHT2026 في المقر 🎁','Moonlight Festival: code MOONLIGHT2026 at HQ 🎁'], rotateTitle: ['دوّر هاتفك للوضع الأفقي', 'Rotate your phone to landscape'], rotateSub: ['القتال مصمم بالعرض لتجربة أقوى وأوضح.', 'Battle is designed wide for a stronger, clearer experience.'], rotateContinue: ['العب بالطول على أي حال', 'Play in portrait anyway'],
};
const t = k => (T[k] ? T[k][lang === 'ar' ? 0 : 1] : k);
const elName = e => lang === 'ar' ? ELEMENTS[e].name : ELEMENTS[e].nameEn;
const fName = f => lang === 'ar' ? f.name : (f.nameEn || f.name);
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('#langBtn').textContent = lang === 'ar' ? '🌐 English' : '🌐 العربية';
  $('#joinCodeInput').placeholder = lang === 'ar' ? 'رمز الغرفة' : 'Room code';
  localStorage.setItem('shinobi-lang', lang);
  buildPickers(); renderPreview(); renderProfileChip(); renderSolo();
  if (state) render();
}

// ---------- profile ----------
const profile = Object.assign(
  { name: '', gender: 'male', element: 'fire', color: COLORS[0], xp: 0, gold: 0, wins: 0, team: ['kaito', 'yuna'], rewarded: [], soloStage: 1 },
  JSON.parse(localStorage.getItem('ninja-online-profile') || '{}')
);
if (!Array.isArray(profile.team) || profile.team.length !== 2) profile.team = ['kaito', 'yuna'];
if (!Array.isArray(profile.rewarded)) profile.rewarded = [];
const levelOf = xp => Math.min(20, 1 + Math.floor(Math.sqrt(xp / 50)));
profile.level = levelOf(profile.xp);
function saveProfile() {
  profile.level = levelOf(profile.xp);
  profile.rewarded = profile.rewarded.slice(-50);
  localStorage.setItem('ninja-online-profile', JSON.stringify(profile));
  renderProfileChip();
}
function renderProfileChip() {
  const chip = $('#profileChip');
  chip.classList.remove('hidden');
  chip.textContent = `${ELEMENTS[profile.element].icon} ${t('level')} ${profile.level} • ⭐ ${profile.xp} • 🪙 ${profile.gold} • 🏆 ${profile.wins}`;
  const lc = $('#lobbyChar'); if (lc) lc.src = CUT[profile.gender === 'female' ? 'female' : 'male'];
  const wb = $('#eventBannerText'); if (wb) { const d = new Date().getDay(); wb.textContent = (d === 5 || d === 6 || d === 0) ? t('weekendEvent') + ' • MOONLIGHT2026 🎁' : t('festivalBanner'); }
  const lp = $('#lobbyProfile'); if (lp) lp.textContent = `${profile.name || t('you')} • ${ELEMENTS[profile.element].icon} ${t('level')} ${profile.level} • ⭐ ${profile.xp} • 🪙 ${profile.gold}`;
}

// ---------- original manga SVG art with faces ----------
// ---------- original manga SVG art: detailed faces, layered hair, cel shading ----------
const ART_LOOKS = {
  kaito: { hair: '#2b3a8f', skin: '#f2c49b', style: 'spiky', weapon: 'katana', accent: '#ffd60a' },
  yuna:  { hair: '#274e6d', skin: '#f7d3ae', style: 'long', weapon: 'staff', accent: '#4cc9f0' },
  goro:  { hair: '#4a2f1d', skin: '#d99a63', style: 'buzz', weapon: 'gauntlet', accent: '#f77f00', bulky: true },
  hana:  { hair: '#8f1d2c', skin: '#f7d3ae', style: 'ponytail', weapon: 'fan', accent: '#ffb703' },
  ren:   { hair: '#1d5c43', skin: '#eec39b', style: 'messy', weapon: 'kunai', accent: '#80ed99' },
  saki:  { hair: '#4a2d7a', skin: '#f2c49b', style: 'bob', weapon: 'shield', accent: '#c77dff' },
  minion:{ hair: '#23232e', skin: '#c9a17a', style: 'hood', weapon: 'kunai', accent: '#80ed99', mask: true },
  elite: { hair: '#3d3d4d', skin: '#e8b98d', style: 'ponytail', weapon: 'katana', accent: '#adb5bd', mask: true },
  boss:  { hair: '#1a1033', skin: '#d8b48f', style: 'wild', weapon: 'greatsword', accent: '#ef476f', boss: true },
  elder: { hair: '#d8d8e0', skin: '#e8b98d', style: 'buzz', weapon: 'staff', accent: '#ffd60a' },
  coach: { hair: '#7a2d1d', skin: '#f2c49b', style: 'ponytail', weapon: 'gauntlet', accent: '#ff8c42' },
  herbalist: { hair: '#2d6a4f', skin: '#f7d3ae', style: 'long', weapon: 'fan', accent: '#80ed99' },
  smith: { hair: '#33333d', skin: '#c98a5e', style: 'buzz', weapon: 'gauntlet', accent: '#f77f00', bulky: true },
  merchant: { hair: '#5d4037', skin: '#d99a63', style: 'messy', weapon: 'kunai', accent: '#ffd60a' },
  guardian: { hair: '#23232e', skin: '#b08968', style: 'hood', weapon: 'shield', accent: '#adb5bd', mask: true },
  herald: { hair: '#8f1d2c', skin: '#f2c49b', style: 'spiky', weapon: 'fan', accent: '#ef476f' },
};
function ninjaSVG(p, size) {
  const look = ART_LOOKS[p.id] || ART_LOOKS[p.key] || {};
  const female = p.gender === 'female';
  const hair = look.hair || (female ? '#3b2d5c' : '#1d1d2b');
  const skin = look.skin || '#f2c49b';
  const skinShade = '#d99a63';
  const el = ELEMENTS[p.element] || ELEMENTS.fire;
  const ink = '#14142a';
  const outfit = p.color || '#4361ee';
  const accent = look.accent || el.color;
  const style = look.style || (female ? 'long' : 'spiky');
  const weapon = look.weapon || 'katana';
  const mood = p.mood || (!p.alive && p.maxHp ? 'defeat' : 'determined');
  const uid = 'g' + Math.abs([...String(p.id || p.name || 'n')].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973) + '_' + (size || 140);
  const bulky = look.bulky ? 8 : 0;

  const hairBack = (style === 'long' || style === 'ponytail' || style === 'wild')
    ? `<path d="M40 30 Q24 92 34 138 L56 132 Q48 78 54 40Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/>
       <path d="M110 30 Q126 92 116 138 L94 132 Q102 78 96 40Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/>
       <path d="M38 60 Q34 100 40 130 M112 60 Q116 100 110 130" stroke="rgba(255,255,255,.28)" stroke-width="3" fill="none"/>`
    : style === 'bob'
    ? `<path d="M40 34 Q34 84 46 96 L58 88 Q50 60 54 40Z M110 34 Q116 84 104 96 L92 88 Q100 60 96 40Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/>`
    : '';
  const ponytail = style === 'ponytail'
    ? `<path d="M104 22 Q138 40 130 104 Q126 128 112 138 Q122 84 96 40Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/>
       <path d="M112 44 Q126 76 118 118" stroke="rgba(255,255,255,.3)" stroke-width="3.4" fill="none"/>` : '';
  const hairTop = {
    spiky: `<path d="M38 50 L44 14 L58 32 L66 4 L78 30 L90 8 L97 34 L112 16 L110 52 Q94 34 75 36 Q54 34 38 50Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/><path d="M58 32 L66 12 L74 30 M90 14 L94 32" stroke="rgba(255,255,255,.35)" stroke-width="3" fill="none"/>`,
    messy: `<path d="M38 52 Q36 14 68 10 L62 26 L82 8 L84 26 L104 14 Q114 32 110 54 Q96 36 80 42 Q60 34 38 52Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/><path d="M52 30 Q66 20 82 26" stroke="rgba(255,255,255,.35)" stroke-width="3" fill="none"/>`,
    buzz: `<path d="M42 48 Q44 16 75 14 Q106 16 108 48 Q92 32 75 33 Q57 32 42 48Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/>`,
    long: `<path d="M40 50 Q40 10 75 8 Q110 10 110 50 Q98 28 85 40 Q79 22 66 38 Q50 26 40 50Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/><path d="M52 26 Q66 16 84 22" stroke="rgba(255,255,255,.4)" stroke-width="3.4" fill="none"/>`,
    ponytail: `<path d="M40 50 Q42 10 78 9 Q108 12 109 48 Q96 28 82 39 Q74 22 62 37 Q48 27 40 50Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/><circle cx="104" cy="24" r="7" fill="${accent}" stroke="${ink}" stroke-width="2"/>`,
    bob: `<path d="M39 54 Q38 10 75 9 Q112 10 111 54 Q98 30 84 41 Q76 24 64 39 Q49 28 39 54Z" fill="${hair}" stroke="${ink}" stroke-width="2.6"/><path d="M54 24 Q70 15 88 22" stroke="rgba(255,255,255,.4)" stroke-width="3.4" fill="none"/>`,
    hood: `<path d="M34 62 Q30 8 75 6 Q120 8 116 62 L104 66 Q106 30 75 28 Q44 30 46 66Z" fill="${outfit}" stroke="${ink}" stroke-width="2.8"/>`,
    wild: `<path d="M36 54 L30 12 L52 30 L58 2 L74 28 L88 0 L96 30 L116 10 L112 56 Q94 36 75 38 Q54 36 36 54Z" fill="${hair}" stroke="${ink}" stroke-width="2.8"/><path d="M58 30 L66 10 M88 8 L92 30" stroke="${accent}" stroke-width="3" fill="none" opacity=".7"/>`,
  }[style] || '';
  const horns = look.boss
    ? `<path d="M44 34 Q24 22 22 2 Q40 8 50 24Z M106 34 Q126 22 128 2 Q110 8 100 24Z" fill="#e8dcc3" stroke="${ink}" stroke-width="2.6"/>` : '';
  const cloak = look.boss
    ? `<path d="M46 76 Q20 120 26 182 L58 182 Q50 120 56 84Z M104 76 Q130 120 124 182 L92 182 Q100 120 94 84Z" fill="#241047" stroke="${ink}" stroke-width="2.6"/>` : '';
  const mask = look.mask
    ? `<path d="M47 74 Q75 88 103 74 L100 96 Q75 106 50 96Z" fill="#2b2b3d" stroke="${ink}" stroke-width="2.4"/><path d="M52 82 L98 82" stroke="${accent}" stroke-width="2.4" opacity=".8"/>` : '';

  const eyes = mood === 'defeat'
    ? `<path d="M53 62 L67 74 M67 62 L53 74 M83 62 L97 74 M97 62 L83 74" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`
    : mood === 'victory'
    ? `<path d="M52 70 Q60 61 68 70 M82 70 Q90 61 98 70" stroke="${ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`
    : `<path d="M50 60 Q60 53 70 59 M80 59 Q90 53 100 60" stroke="#2b2b3a" stroke-width="3.6" fill="none" stroke-linecap="round"/>
       <ellipse cx="60" cy="68" rx="6.4" ry="8" fill="#fff"/><ellipse cx="90" cy="68" rx="6.4" ry="8" fill="#fff"/>
       <circle cx="60" cy="69.5" r="4.2" fill="url(#eye${uid})"/><circle cx="90" cy="69.5" r="4.2" fill="url(#eye${uid})"/>
       <circle cx="60" cy="69.5" r="2" fill="${ink}"/><circle cx="90" cy="69.5" r="2" fill="${ink}"/>
       <circle cx="62" cy="66.8" r="1.5" fill="#fff"/><circle cx="92" cy="66.8" r="1.5" fill="#fff"/>
       <circle cx="57.8" cy="72" r=".9" fill="#fff" opacity=".85"/><circle cx="87.8" cy="72" r=".9" fill="#fff" opacity=".85"/>
       <path d="M52 62 Q60 57 68 61 M82 61 Q90 57 98 62" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const mouth = look.mask ? '' : mood === 'defeat'
    ? `<path d="M67 92 Q75 87 83 92" stroke="#8a5a3b" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : mood === 'victory'
    ? `<path d="M64 86 Q75 97 86 86 Q75 92 64 86Z" fill="#fff" stroke="#8a5a3b" stroke-width="2.4"/>`
    : female
    ? `<path d="M66 87 Q75 94 84 87 Q75 99 66 87Z" fill="#d96c85" stroke="#a34a63" stroke-width="1.6"/>`
    : `<path d="M65 88 Q75 93 85 88" stroke="#8a5a3b" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  const blush = female && !look.mask
    ? `<ellipse cx="50" cy="81" rx="6" ry="3.6" fill="rgba(239,71,111,.42)"/><ellipse cx="100" cy="81" rx="6" ry="3.6" fill="rgba(239,71,111,.42)"/>` : '';
  const scar = look.boss ? `<path d="M94 58 L88 82" stroke="#b5654d" stroke-width="2.6" stroke-linecap="round"/>` : '';

  const weaponArt = {
    katana: `<path d="M118 128 L148 88 L154 95 L128 138Z" fill="url(#blade${uid})" stroke="${ink}" stroke-width="2"/><path d="M124 130 L146 98" stroke="#fff" stroke-width="2" opacity=".8"/><rect x="110" y="124" width="16" height="7" rx="3" transform="rotate(-48 118 128)" fill="#5d4037" stroke="${ink}"/>`,
    greatsword: `<path d="M116 132 L146 66 L156 74 L130 140Z" fill="url(#blade${uid})" stroke="${ink}" stroke-width="2.4"/><path d="M124 128 L144 82" stroke="${accent}" stroke-width="3" opacity=".85"/><rect x="108" y="128" width="18" height="8" rx="3" transform="rotate(-58 117 132)" fill="#3a0ca3" stroke="${ink}"/>`,
    staff: `<rect x="122" y="52" width="6" height="126" rx="3" fill="#6d4c2f" stroke="${ink}" stroke-width="1.8"/><circle cx="125" cy="44" r="13" fill="url(#orb${uid})" stroke="${ink}" stroke-width="2.2"/><path d="M125 34 Q132 44 125 54 Q118 44 125 34Z" fill="#fff" opacity=".75"/>`,
    fan: `<path d="M118 132 L96 92 Q124 76 146 96Z" fill="${accent}" stroke="${ink}" stroke-width="2.4"/><path d="M118 132 L104 94 M118 132 L122 88 M118 132 L140 98" stroke="${ink}" stroke-width="1.8" opacity=".55"/><circle cx="124" cy="104" r="6" fill="${el.color}"/>`,
    kunai: `<path d="M120 126 L142 104 L148 112 L128 134Z" fill="url(#blade${uid})" stroke="${ink}" stroke-width="2"/><circle cx="117" cy="133" r="5" fill="none" stroke="${ink}" stroke-width="2.4"/>`,
    gauntlet: `<circle cx="124" cy="130" r="15" fill="#8d99ae" stroke="${ink}" stroke-width="2.6"/><path d="M112 124 L136 124 M114 134 L134 134" stroke="${ink}" stroke-width="2.4"/><circle cx="124" cy="129" r="5" fill="${accent}"/>`,
    shield: `<path d="M112 96 Q138 88 144 104 Q142 140 124 154 Q106 140 104 104 Q106 92 112 96Z" fill="url(#blade${uid})" stroke="${ink}" stroke-width="2.6"/><circle cx="124" cy="122" r="10" fill="${accent}" stroke="${ink}" stroke-width="2"/><path d="M124 104 L124 142 M108 122 L140 122" stroke="rgba(20,20,42,.45)" stroke-width="2.4"/>`,
  }[weapon] || '';

  return `<svg width="${size || 140}" height="${(size || 140) * 1.27}" viewBox="0 0 150 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(p.name || 'ninja')}">
    <defs>
      <linearGradient id="out${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${outfit}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
      <linearGradient id="blade${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#c9d6e8"/><stop offset="1" stop-color="#8d99ae"/></linearGradient>
      <radialGradient id="eye${uid}"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${el.color}"/><stop offset="1" stop-color="${ink}"/></radialGradient>
      <radialGradient id="orb${uid}"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="${el.color}"/><stop offset="1" stop-color="${ink}"/></radialGradient>
    </defs>
    ${cloak}${ponytail}${hairBack}
    <ellipse cx="75" cy="185" rx="46" ry="7" fill="rgba(0,0,0,.42)"/>
    <path d="M${50 - bulky} 116 L42 178 L66 178 L72 130 L80 178 L104 178 L${98 + bulky} 116Z" fill="#23233d" stroke="${ink}" stroke-width="2.6"/>
    <path d="M58 126 L52 172 M92 126 L98 172" stroke="rgba(255,255,255,.22)" stroke-width="3"/>
    <path d="M42 178 L66 178 L66 188 L36 188Z M80 178 L104 178 L112 188 L80 188Z" fill="${ink}"/>
    <path d="M${46 - bulky} 76 Q75 62 ${104 + bulky} 76 L99 126 Q75 137 51 126Z" fill="url(#out${uid})" stroke="${ink}" stroke-width="3"/>
    <path d="M46 76 L75 110 L104 76 L97 66 L75 95 L53 66Z" fill="rgba(255,255,255,.3)"/>
    <path d="M53 66 L75 95 L75 126 L56 122Z" fill="rgba(0,0,0,.18)"/>
    <path d="M58 94 L51 124 M92 94 L99 124" stroke="rgba(0,0,0,.3)" stroke-width="3"/>
    ${look.bulky || look.boss ? `<path d="M52 84 Q75 76 98 84 L96 104 Q75 96 54 104Z" fill="#8d99ae" stroke="${ink}" stroke-width="2.4" opacity=".9"/><circle cx="75" cy="92" r="6" fill="${accent}" stroke="${ink}" stroke-width="2"/>` : ''}
    <path d="M62 70 Q75 80 88 70 L84 62 Q75 68 66 62Z" fill="${accent}" stroke="${ink}" stroke-width="2"/>
    <rect x="49" y="117" width="52" height="11" rx="4" fill="${ink}"/>
    <rect x="86" y="118" width="13" height="16" rx="3" fill="#5d4037" stroke="${ink}" stroke-width="1.8"/>
    <circle cx="75" cy="122" r="7" fill="${el.color}" stroke="${ink}" stroke-width="2"/>
    <path d="M${48 - bulky} 82 Q26 104 32 136 L48 131 Q45 106 57 90Z" fill="url(#out${uid})" stroke="${ink}" stroke-width="2.6"/>
    <path d="M${102 + bulky} 82 Q125 98 128 126 L112 132 Q107 106 94 90Z" fill="url(#out${uid})" stroke="${ink}" stroke-width="2.6"/>
    <path d="M34 118 L49 114 L48 131 L33 134Z M111 114 L127 118 L126 133 L111 130Z" fill="${accent}" stroke="${ink}" stroke-width="1.8" opacity=".9"/>
    <circle cx="39" cy="140" r="8.5" fill="${skin}" stroke="${ink}" stroke-width="2"/>
    <circle cx="121" cy="133" r="8.5" fill="${skin}" stroke="${ink}" stroke-width="2"/>
    ${weaponArt}
    <ellipse cx="44" cy="58" rx="6" ry="9" fill="${skin}" stroke="${ink}" stroke-width="2"/>
    <ellipse cx="106" cy="58" rx="6" ry="9" fill="${skin}" stroke="${ink}" stroke-width="2"/>
    <path d="M45 44 Q46 88 62 98 Q75 104 88 98 Q104 88 105 44 Q104 18 75 17 Q46 18 45 44Z" fill="${skin}" stroke="${ink}" stroke-width="2.6"/>
    <path d="M88 98 Q104 88 105 44 Q104 24 90 19 Q100 52 92 92Z" fill="${skinShade}" opacity=".45"/>
    ${horns}${hairTop}
    <path d="M42 40 L108 40 L106 54 L44 54Z" fill="${outfit}" stroke="${ink}" stroke-width="2.2"/>
    <path d="M104 46 Q122 52 126 72 L116 76 Q112 58 102 52Z" fill="${outfit}" stroke="${ink}" stroke-width="2"/>
    <rect x="61" y="41" width="28" height="12" rx="3" fill="url(#blade${uid})" stroke="${ink}"/>
    <text x="75" y="51" text-anchor="middle" font-size="10">${el.icon}</text>
    ${eyes}${scar}
    <path d="M75 71 L72 80 Q75 82.5 78 80" stroke="#c98a5e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${blush}${mouth}${mask}
  </svg>`;
}

// ---------- generated audio with music/sfx volume ----------
const AudioFX = {
  ctx: null, muted: localStorage.getItem('ninja-online-muted') === '1',
  musicVol: parseFloat(localStorage.getItem('shinobi-music-vol') || '0.7'),
  sfxVol: parseFloat(localStorage.getItem('shinobi-sfx-vol') || '0.9'),
  musicTimer: null, mode: null, step: 0,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.musicGain = this.ctx.createGain(); this.sfxGain = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      this.musicGain.connect(comp); this.sfxGain.connect(comp); comp.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  applyVolumes() {
    if (!this.ctx) return;
    this.musicGain.gain.value = this.muted ? 0 : this.musicVol;
    this.sfxGain.gain.value = this.muted ? 0 : this.sfxVol;
    $('#soundBtn').textContent = this.muted ? '🔇' : '🔊';
    $('#muteCheck').checked = this.muted;
    $('#musicVol').value = Math.round(this.musicVol * 100);
    $('#sfxVol').value = Math.round(this.sfxVol * 100);
  },
  tone(freq, dur, type, vol, when, slideTo, bus) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.18, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(bus === 'music' ? this.musicGain : this.sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },
  noise(dur, vol, freq, bus) {
    if (!this.ensure()) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900;
    const g = this.ctx.createGain(); g.gain.value = vol || 0.25;
    src.connect(f); f.connect(g); g.connect(bus === 'music' ? this.musicGain : this.sfxGain); src.start();
  },
  sfx(kind) {
    if (this.muted) return;
    if (kind === 'tap') this.tone(660, 0.07, 'triangle', 0.12);
    else if (kind === 'seal') { this.noise(0.08, 0.16, 3200); this.tone(990, 0.06, 'square', 0.05); }
    else if (kind === 'slash') { this.noise(0.16, 0.3, 2400); this.tone(900, 0.14, 'sawtooth', 0.06, 0, 220); }
    else if (kind === 'skill') { this.tone(220, 0.4, 'sawtooth', 0.1, 0, 880); this.noise(0.35, 0.22, 700); }
    else if (kind === 'ultimate') { this.tone(110, 0.9, 'sawtooth', 0.14, 0, 1320); this.noise(0.7, 0.3, 500); this.tone(55, 0.9, 'sine', 0.3, 0, 165); }
    else if (kind === 'hit') { this.noise(0.2, 0.35, 300); this.tone(120, 0.22, 'sine', 0.3, 0, 55); }
    else if (kind === 'charge') { this.tone(110, 0.9, 'sawtooth', 0.1, 0, 660); this.tone(55, 0.9, 'sine', 0.22, 0, 220); }
    else if (kind === 'potion' || kind === 'heal') { this.tone(520, 0.18, 'sine', 0.16); this.tone(780, 0.24, 'sine', 0.16, 0.14); }
    else if (kind === 'defend') this.tone(330, 0.2, 'triangle', 0.16);
    else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.18, i * 0.15));
    else if (kind === 'lose') [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.16, i * 0.18));
  },
  music(mode) {
    if (this.mode === mode) return;
    this.mode = mode; this.step = 0;
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (!mode) return;
    const lobbyScale = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99];
    const lobbyPattern = [0, -1, 2, -1, 3, 2, 1, -1, 0, -1, 4, 3, 2, 1, -1, -1];
    const battleBass = [110, 110, 130.81, 110, 98, 98, 146.83, 164.81];
    const tick = () => {
      if (this.muted || !this.ctx) return;
      const s = this.step++;
      if (mode === 'lobby') {
        const note = lobbyPattern[s % lobbyPattern.length];
        if (note >= 0) { this.tone(lobbyScale[note], 0.55, 'triangle', 0.13, 0, null, 'music'); this.tone(lobbyScale[note] * 2, 0.3, 'sine', 0.04, 0, null, 'music'); }
        if (s % 8 === 0) this.tone(82, 0.5, 'sine', 0.2, 0, 48, 'music');
        if (s % 16 === 12) this.tone(1174.66, 0.8, 'sine', 0.05, 0, null, 'music');
      } else {
        this.tone(battleBass[s % battleBass.length], 0.2, 'sawtooth', 0.11, 0, null, 'music');
        if (s % 2 === 0) this.tone(70, 0.16, 'sine', 0.3, 0, 42, 'music');
        else this.noise(0.06, 0.1, 6000, 'music');
        if (s % 8 === 6) this.tone(880, 0.14, 'square', 0.045, 0, 440, 'music');
      }
    };
    this.musicTimer = setInterval(tick, mode === 'lobby' ? 340 : 190);
  },
  setMuted(m) {
    this.muted = m;
    localStorage.setItem('ninja-online-muted', m ? '1' : '0');
    this.applyVolumes();
  },
};

// ---------- networking ----------
let ws = null, myId = null, state = null;
let selectedTarget = null, selectedAlly = null, subMenu = null;
let lastEventSeq = 0, eventQueue = [], animating = false;
function connect() {
  return new Promise((resolve, reject) => {
    if (ws && ws.readyState === 1) return resolve();
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}`);
    ws.onopen = () => resolve();
    ws.onerror = () => reject(new Error(lang === 'ar' ? 'تعذّر الاتصال بالخادم' : 'Could not connect to server'));
    ws.onmessage = ev => onMessage(JSON.parse(ev.data));
    ws.onclose = () => { toast(lang === 'ar' ? '📴 انقطع الاتصال، جارٍ محاولة العودة...' : '📴 Disconnected, reconnecting...'); setTimeout(tryReconnect, 1500); };
  });
}
function send(obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }
async function tryReconnect() {
  const saved = JSON.parse(sessionStorage.getItem('ninja-online-session') || 'null');
  if (!saved) return;
  try { await connect(); send({ type: 'reconnect', code: saved.code, playerId: saved.playerId }); }
  catch { setTimeout(tryReconnect, 3000); }
}
function onMessage(msg) {
  if (window.MetaUI && MetaUI.onMessage(msg)) return;
  if (msg.type === 'error') { toast('⚠️ ' + msg.message); $('#homeError').textContent = msg.message; return; }
  if (msg.type === 'room_created' || msg.type === 'joined') {
    myId = msg.playerId;
    sessionStorage.setItem('ninja-online-session', JSON.stringify({ code: msg.code, playerId: msg.playerId }));
    state = msg.state; if (state.skills) SKILLS = state.skills;
    lastEventSeq = 0; eventQueue = [];
    render(); return;
  }
  if (msg.type === 'state') {
    state = msg.state; if (state.skills) SKILLS = state.skills;
    render();
    for (const ev of state.events || []) {
      if (ev.seq > lastEventSeq) { lastEventSeq = ev.seq; eventQueue.push(ev); }
    }
    pumpEvents();
  }
}
function myPlayer() { return state && state.players.find(p => p.id === myId); }
function mySide() {
  const f = state && state.fighters.find(x => x.id === myId);
  return f ? f.side : (state && (state.mode === 'coop' || state.mode === 'solo') ? 'players' : null);
}
function playerPayload() {
  profile.name = $('#nameInput').value.trim() || 'نينجا';
  saveProfile();
  return { name: profile.name, gender: profile.gender, element: profile.element, color: profile.color, level: profile.level, team: profile.team };
}

// ---------- screens ----------
function show(id) { ['splash', 'home', 'room', 'battle', 'skills', 'meta'].forEach(s => { const el = $('#screen-' + s); if (el) el.classList.toggle('hidden', s !== id); }); document.body.classList.toggle('on-splash', id === 'splash'); document.body.classList.toggle('in-battle', id === 'battle'); }
function toast(text) {
  const el = $('#toast'); el.textContent = text; el.classList.remove('hidden');
  clearTimeout(el._h); el._h = setTimeout(() => el.classList.add('hidden'), 3200);
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function render() {
  if (!state) { if ($('#screen-splash').classList.contains('hidden')) show('home'); AudioFX.music('lobby'); return; }
  if (state.phase === 'lobby') { show('room'); AudioFX.music('lobby'); renderRoom(); }
  else { show('battle'); AudioFX.music(state.phase === 'battle' ? 'battle' : 'lobby'); renderBattle(); }
  if (state.phase === 'finished' && state.battleId && !profile.rewarded.includes(state.battleId)) {
    profile.rewarded.push(state.battleId);
    const won = (state.mode === 'coop' || state.mode === 'solo') ? state.winner === 'players' : state.winner === myId;
    if (state.rewards && !(window.MetaUI && MetaUI.account)) {
      const full = won || state.mode === 'coop' || state.mode === 'solo';
      profile.xp += full ? state.rewards.xp : Math.floor(state.rewards.xp / 3);
      profile.gold += full ? state.rewards.gold : Math.floor(state.rewards.gold / 3);
    }
    if (won) { profile.wins += 1; if (state.mode === 'solo') profile.soloStage = Math.max(profile.soloStage || 1, Math.min(3, (state.stage || 1) + 1)); }
    saveProfile();
    AudioFX.sfx(won ? 'win' : 'lose');
  }
}

function renderRoom() {
  $('#roomTitle').textContent = state.mode === 'coop' ? t('coopRoom') : t('arenaRoom');
  $('#roomCode').textContent = state.code;
  const cards = state.players.map(p => `
    <div class="player-card ${p.ready ? 'ready' : ''}">
      <div class="teamline">${`<img class="room-img" src="${p.gender==='female'?ART.female:ART.male}" alt="">`}${p.team.map(cid => { const c = COMPANIONS.find(x => x.id === cid); return c && ART[c.id] ? `<img class="room-img" src="${ART[c.id]}" alt="">` : ''; }).join('')}</div>
      <div class="pname">${escapeHtml(p.name)} ${p.id === myId ? '(' + t('you') + ')' : ''}</div>
      <div class="pmeta">${ELEMENTS[p.element].icon} ${elName(p.element)} • ${t('level')} ${p.level}</div>
      <div class="pmeta">${p.team.map(cid => { const c = COMPANIONS.find(x => x.id === cid); return c ? fName(c) : ''; }).join(' + ')}</div>
      <div>${p.connected ? (p.ready ? t('isReady') : t('notReady')) : t('disconnected')}</div>
    </div>`).join('<div class="vs">VS</div>');
  $('#roomPlayers').innerHTML = cards + (state.players.length < 2
    ? `<div class="vs">+</div><div class="player-card"><div style="font-size:64px;padding:26px 0">❓</div><div class="pname">${t('waitingFriend')}</div><div class="pmeta">${t('shareHint')}</div></div>` : '');
  const me = myPlayer();
  $('#readyBtn').textContent = me && me.ready ? t('waitingReady') : t('ready');
  $('#roomStatus').textContent = state.players.length < 2 ? t('inviteHint') : t('bothReady');
  $('#roomLog').innerHTML = state.log.map(escapeHtml).join('<br>');
}

function fighterHTML(f, idx, total, isFoe) {
  const hpPct = Math.max(0, Math.round(100 * f.hp / f.maxHp));
  const chPct = f.maxChakra ? Math.max(0, Math.round(100 * f.chakra / f.maxChakra)) : 0;
  const el = ELEMENTS[f.element] || ELEMENTS.fire;
  const statuses = (f.statuses || []).map(s => `<span title="${lang === 'ar' ? s.name : s.nameEn}">${s.icon}${s.turns}</span>`).join(' ');
  const big = /Zaroth|wolf|oni|brute/i.test(f.nameEn || '') ? 1.38 : 1;
  const slots = total <= 1 ? [[9, 15, 1.05]]
    : total === 2 ? [[3, 21, .92], [18, 13, 1.05]]
    : total === 3 ? [[1, 22, .9], [14, 13, 1.06], [26, 23, .9]]
    : [[0, 30, .76], [10, 21, .86], [21, 13, 1], [30, 25, .82], [5, 38, .68], [24, 37, .68]];
  const sl = slots[Math.min(idx, slots.length - 1)];
  const pos = isFoe ? `right:${sl[0]}%` : `left:${sl[0]}%`;
  return `<div class="fighter ${isFoe ? 'enemy' : ''} ${f.alive ? '' : 'dead'} ${state.turnFighterId === f.id ? 'active-turn' : ''}" data-fighter="${f.id}" style="${pos};bottom:${sl[1]}%;--fs:${(sl[2] * big).toFixed(2)};z-index:${10 + Math.round((16 - sl[1]))}">
    <div class="plate">
      <div class="fname">${escapeHtml(fName(f))}${f.id === myId ? ' (' + t('you') + ')' : ''}${f.defending ? ' 🛡️' : ''}${f.chargeBonus ? ' 💪' : ''}${statuses ? ' <span class="status-row">' + statuses + '</span>' : ''}</div>
      <div class="stat-row"><div class="bar hp ${hpPct <= 30 ? 'low' : ''}"><i style="width:${hpPct}%"></i></div><span class="stat-num">${f.hp}/${f.maxHp}</span></div>
      <div class="stat-row chakra-row"><div class="bar chakra"><i style="width:${chPct}%"></i></div><span class="stat-num">${f.chakra}/${f.maxChakra}</span></div>
    </div>
    <div class="aura" style="background:radial-gradient(circle, ${el.color}cc 0%, ${el.color}44 45%, transparent 70%)"></div>
    <div class="art"><img class="fighter-img" src="${cutFor(f)}" alt="" draggable="false"></div>
    <div class="ground-shadow"></div>
    <div class="turn-ring"></div>
  </div>`;
}
function renderBattle() {
  const side = mySide();
  const allies = state.fighters.filter(f => f.side === side);
  const foes = state.fighters.filter(f => f.side !== side);
  $('#teamSide').innerHTML = allies.map((f,i)=>fighterHTML(f,i,allies.length,false)).join('');
  $('#enemySide').innerHTML = foes.map((f,i)=>fighterHTML(f,i,foes.length,true)).join('');
  $('#turnOrderStrip').innerHTML = (state.turnOrder || []).map(id => {
    const f = state.fighters.find(x => x.id === id);
    if (!f) return '';
    return `<span class="turn-chip ${state.turnFighterId === id ? 'active' : ''} ${f.alive ? '' : 'dead'}">${ELEMENTS[f.element].icon} ${escapeHtml(fName(f))}</span>`;
  }).join('');

  const active = state.fighters.find(f => f.id === state.turnFighterId);
  const myTurn = state.phase === 'battle' && state.turnOwnerId === myId;
  $('#turnBanner').textContent = state.phase === 'finished' ? t('battleOver')
    : `${t('round')} ${state.round} • ${myTurn ? '🎯 ' + fName(active) + ' — ' + t('pickMove') : t('waitingTurn') + ' ' + (active ? fName(active) : '...')}`;
  $('#battleLog').innerHTML = (lang === 'en' && state.logEn ? state.logEn : state.log).slice(-3).map(escapeHtml).join('<br>');
  $('#battleLog').scrollTop = 1e6;

  if (active) {
    $('#activeChakraLabel').textContent = `🔵 ${fName(active)} — ${active.chakra}/${active.maxChakra}`;
    $('#activeChakraFill').style.width = Math.round(100 * active.chakra / active.maxChakra) + '%';
  }

  document.querySelectorAll('#enemySide .fighter, #teamSide .fighter').forEach(el => {
    const id = el.dataset.fighter;
    const f = state.fighters.find(x => x.id === id);
    if (!f || !f.alive || !myTurn) return;
    el.classList.add('targetable');
    if (selectedTarget === id || selectedAlly === id) el.classList.add('selected-target');
    el.onclick = () => {
      AudioFX.sfx('tap');
      if (f.side === side) selectedAlly = id; else selectedTarget = id;
      renderBattle();
    };
  });

  const ro = $('#rotateOverlay');
  if (ro) ro.classList.toggle('hidden', !(window.innerHeight > window.innerWidth && !sessionStorage.getItem('shinobi-portrait-ok')));
  renderActions(active, myTurn);
  const overlay = $('#finishOverlay');
  if (state.phase === 'finished') {
    const won = (state.mode === 'coop' || state.mode === 'solo') ? state.winner === 'players' : state.winner === myId;
    $('#finishTitle').textContent = won ? t('victory') : t('defeat');
    const fa = $('#finishArt'); if (fa) fa.src = won ? CUT[profile.gender === 'female' ? 'female' : 'male'] : CUT.oni;
    $('#finishRewards').textContent = state.rewards ? `${t('rewards')}: ⭐ ${state.rewards.xp} ${t('xp')} • 🪙 ${state.rewards.gold} ${t('gold')}` : '';
    overlay.classList.remove('hidden');
  } else overlay.classList.add('hidden');
}

function actBtn(action, icon, label, opts = {}) {
  const dis = opts.disabled ? 'disabled' : '';
  const cost = opts.cost != null ? `<span class="cost">${opts.cost}</span>` : '';
  return `<button class="act ${opts.cls || ''} ${opts.selected ? 'selected' : ''}" data-action="${action}" ${opts.skill ? `data-skill="${opts.skill}"` : ''} ${dis} title="${label}">
    ${cost}<span class="icon">${icon}</span><span class="label">${label}</span></button>`;
}

function renderActions(active, myTurn) {
  const bar = $('#actionBar');
  const sub = $('#subActions');
  if (!active || state.phase !== 'battle' || !myTurn) { bar.innerHTML = ''; sub.classList.add('hidden'); subMenu = null; return; }
  const cat = (SKILLS || FALLBACK_SKILLS)[active.element];
  const me = myPlayer();
  const cd = id => (active.cooldowns || {})[id] || 0;
  const skillDis = s => active.level < s.level || cd(s.id) > 0 || active.chakra < s.cost;
  const companionsAlive = state.fighters.filter(f => f.ownerId === myId && !f.isMain && f.alive).length;

  bar.innerHTML = [
    actBtn('attack', '🗡️', t('attack')),
    actBtn('charge', '💙', t('chakra')),
    actBtn('ninjutsu-menu', ELEMENTS[active.element].icon, t('ninjutsu'), { selected: subMenu === 'ninjutsu' }),
    actBtn('taijutsu', '👊', t('taijutsu'), { cost: cat.taijutsu.cost, disabled: skillDis(cat.taijutsu) }),
    actBtn('genjutsu', '👁️', t('genjutsu'), { cost: cat.genjutsu.cost, disabled: skillDis(cat.genjutsu) }),
    actBtn('defend', '🛡️', t('defend')),
    actBtn('item', '🧪', t('items') + ' ' + active.potions, { disabled: active.potions <= 0 }),
    actBtn('ultimate', cat.ultimate.icon, t('ultimate'), { cls: 'ultimate', cost: cat.ultimate.cost, disabled: skillDis(cat.ultimate) }),
    actBtn('combined', '🌟', t('combined'), { cls: 'combined', cost: 30, disabled: !active.isMain || companionsAlive < 2 || (me.combinedCooldown || 0) > 0 || active.chakra < 30 }),
    active.role === 'support'
      ? actBtn('support-menu', '💚', t('support'), { cost: 16, disabled: active.chakra < 16, selected: subMenu === 'support' })
      : actBtn('support-menu', '💚', t('support'), { disabled: true }),
    actBtn('summon', '🐉', t('summon'), { cls: 'summon', disabled: !active.isMain || !me.summon || me.summonUsed }),
  ].join('');

  if (subMenu === 'ninjutsu') {
    sub.innerHTML = cat.ninjutsu.map(s =>
      actBtn('ninjutsu', s.icon, lang === 'ar' ? s.name : s.nameEn, { skill: s.id, cost: s.cost, disabled: skillDis(s) })).join('');
    sub.classList.remove('hidden');
  } else if (subMenu === 'support') {
    sub.innerHTML =
      actBtn('support-heal', '💚', t('heal')) + actBtn('support-shield', '🛡️', t('shield'));
    sub.classList.remove('hidden');
  } else sub.classList.add('hidden');

  document.querySelectorAll('#actionBar .act, #subActions .act').forEach(btn => {
    btn.onclick = () => {
      AudioFX.ensure();
      const a = btn.dataset.action;
      if (a === 'ninjutsu-menu') { subMenu = subMenu === 'ninjutsu' ? null : 'ninjutsu'; AudioFX.sfx('tap'); renderBattle(); return; }
      if (a === 'support-menu') { subMenu = subMenu === 'support' ? null : 'support'; AudioFX.sfx('tap'); renderBattle(); return; }
      const action = { type: a };
      if (btn.dataset.skill) action.skillId = btn.dataset.skill;
      if (a === 'support-heal') { action.type = 'support'; action.mode = 'heal'; action.targetId = selectedAlly || active.id; }
      else if (a === 'support-shield') { action.type = 'support'; action.mode = 'shield'; action.targetId = selectedAlly || active.id; }
      else if (selectedTarget) action.targetId = selectedTarget;
      subMenu = null;
      send({ type: 'action', action });
    };
  });
}

// ---------- event animation queue ----------
function fighterEl(id) { return document.querySelector(`[data-fighter="${id}"]`); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pumpEvents() {
  if (animating) return;
  animating = true;
  while (eventQueue.length) {
    const ev = eventQueue.shift();
    try { await animateEvent(ev); } catch {}
  }
  animating = false;
}
async function animateEvent(ev) {
  if (!ev || !state || state.phase === 'lobby') return;
  const actor = fighterEl(ev.actorId);
  const target = fighterEl(ev.targetId);
  const stage = $('#stage'), fx = $('#fxLayer');

  if (ev.seals && ev.seals.length && actor) {
    actor.classList.add('sealing');
    const ov = $('#sealOverlay'), big = $('#sealBig'), nm = $('#sealName'), seq = $('#sealSeq'), img = $('#sealActorImg');
    const actorF = state.fighters.find(x => x.id === ev.actorId);
    if (img) img.src = cutFor(actorF);
    if (seq) seq.innerHTML = ev.seals.map(x => `<span class="seal-chip">${SEAL_NAMES[x] ? SEAL_NAMES[x][lang === 'ar' ? 0 : 1] : x}</span>`).join('');
    if (ov) ov.classList.remove('hidden');
    const chips = seq ? seq.querySelectorAll('.seal-chip') : [];
    for (let i = 0; i < ev.seals.length; i++) {
      const seal = ev.seals[i];
      if (big) { big.textContent = '🤟'; big.classList.remove('seal-pop'); void big.offsetWidth; big.classList.add('seal-pop'); }
      if (nm) nm.textContent = SEAL_NAMES[seal] ? SEAL_NAMES[seal][lang === 'ar' ? 0 : 1] : seal;
      if (chips[i]) chips[i].classList.add('lit');
      AudioFX.sfx('seal');
      spawnParticles(actor, 8);
      await sleep(300);
    }
    if (big) big.textContent = '💥';
    await sleep(220);
    if (ov) ov.classList.add('hidden');
    actor.classList.remove('sealing');
  }
  if (ev.skillName) {
    const banner = $('#skillBanner');
    banner.textContent = `${ev.icon || ''} ${lang === 'ar' ? ev.skillName : (ev.skillNameEn || ev.skillName)}`;
    banner.classList.remove('hidden');
    AudioFX.sfx(ev.kind === 'ultimate' || ev.kind === 'combined' ? 'ultimate' : 'skill');
    setTimeout(() => banner.classList.add('hidden'), 1500);
  }
  if (['attack', 'skill', 'ultimate', 'combined'].includes(ev.kind) && actor && target) {
    if (ev.kind === 'combined' && ev.teamIds) ev.teamIds.forEach(id => { const el = fighterEl(id); if (el) { el.classList.add('charging'); setTimeout(() => el.classList.remove('charging'), 900); } });
    const ar0 = actor.getBoundingClientRect(), tr0 = target.getBoundingClientRect();
    const dx = (tr0.left + tr0.width / 2) - (ar0.left + ar0.width / 2);
    const dy = (tr0.top + tr0.height / 2) - (ar0.top + ar0.height / 2);
    actor.style.zIndex = '12';
    actor.style.transform = `translate(${dx * 0.68}px, ${dy * 0.68}px) scale(1.14)`;
    AudioFX.sfx('slash');
    const proj = document.createElement('div');
    proj.className = 'projectile';
    proj.textContent = ev.icon || (ELEMENTS[ev.element] || {}).icon || '💥';
    proj.style.color = (ELEMENTS[ev.element] || {}).color || '#fff';
    if (ev.kind === 'ultimate' || ev.kind === 'combined') proj.style.fontSize = '92px';
    const a = actor.getBoundingClientRect(), tg = target.getBoundingClientRect(), s = stage.getBoundingClientRect();
    proj.style.left = (a.left - s.left + a.width / 2) + 'px';
    proj.style.top = (a.top - s.top + 30) + 'px';
    fx.appendChild(proj);
    requestAnimationFrame(() => {
      proj.style.left = (tg.left - s.left + tg.width / 2 - 26) + 'px';
      proj.style.top = (tg.top - s.top + 40) + 'px';
    });
    await sleep(580);
    proj.textContent = '💥';
    spawnBurst(target, ev.element, ev.kind === 'ultimate' || ev.kind === 'combined' ? 30 : 18);
    if (!ev.dodged) { target.classList.add('hurt'); stage.classList.add('shake'); AudioFX.sfx('hit'); }
    spawnNumber(target, ev.dodged ? t('dodge') : '-' + ev.amount + (ev.crit ? ' ' + t('crit') : ''), ev.dodged ? 'dodge' : ev.crit ? 'crit' : '');
    await sleep(480);
    proj.remove();
    target.classList.remove('hurt'); stage.classList.remove('shake');
    actor.style.transform = ''; actor.style.zIndex = '';
  }
  if (ev.kind === 'charge' && actor) {
    actor.classList.add('charging');
    AudioFX.sfx('charge');
    spawnParticles(actor, 16);
    spawnNumber(actor, '+' + ev.amount + ' 🔵', 'heal');
    await sleep(950);
    actor.classList.remove('charging');
  }
  if ((ev.kind === 'potion' || ev.kind === 'support') && target) {
    AudioFX.sfx(ev.kind === 'support' ? 'heal' : 'potion');
    if (ev.amount) spawnNumber(target, '+' + ev.amount + ' ❤️', 'heal');
    await sleep(420);
  }
  if (ev.kind === 'dot' && target) { spawnNumber(target, '-' + ev.amount, ''); await sleep(300); }
  if (ev.kind === 'defend') { AudioFX.sfx('defend'); await sleep(220); }
  if (ev.kind === 'stun' && actor) { spawnNumber(actor, '💫', 'dodge'); await sleep(380); }
}
function spawnBurst(el, element, count) {
  const stage = $('#stage'), fx = $('#fxLayer');
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const color = (ELEMENTS[element] || {}).color || '#ffd166';
  const ring = document.createElement('div');
  ring.className = 'burst-ring'; ring.style.borderColor = color;
  ring.style.left = (r.left - s.left + r.width / 2) + 'px';
  ring.style.top = (r.top - s.top + r.height / 3) + 'px';
  fx.appendChild(ring); setTimeout(() => ring.remove(), 650);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'burst-p';
    p.style.background = color; p.style.boxShadow = `0 0 12px ${color}`;
    p.style.left = (r.left - s.left + r.width / 2) + 'px';
    p.style.top = (r.top - s.top + r.height / 3) + 'px';
    const ang = Math.random() * Math.PI * 2, dist = 46 + Math.random() * 84;
    p.style.setProperty('--bx', Math.cos(ang) * dist + 'px');
    p.style.setProperty('--by', Math.sin(ang) * dist + 'px');
    fx.appendChild(p); setTimeout(() => p.remove(), 750);
  }
}
function spawnParticles(el, count) {
  const stage = $('#stage');
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = (r.left - s.left + Math.random() * r.width) + 'px';
    p.style.top = (r.top - s.top + r.height * (0.5 + Math.random() * 0.5)) + 'px';
    stage.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }
}
function spawnNumber(el, text, cls) {
  const stage = $('#stage'), fx = $('#fxLayer');
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'dmg ' + cls; d.textContent = text;
  d.style.left = (r.left - s.left + r.width / 2 - 34) + 'px';
  d.style.top = (r.top - s.top + 14) + 'px';
  fx.appendChild(d);
  setTimeout(() => d.remove(), 1150);
}
setInterval(() => {
  const fill = $('#timerFill');
  if (!state || state.phase !== 'battle' || !state.turnDeadline) { fill.style.width = '0%'; return; }
  fill.style.width = Math.min(100, Math.max(0, state.turnDeadline - Date.now()) / 45000 * 100) + '%';
}, 200);

// ---------- home wiring ----------
function renderPreview() {
  const heroArt = profile.gender === 'female' ? ART.female : ART.male;
  $('#charPreview').innerHTML = `<img class="preview-img" src="${heroArt}" alt="">`
    + `<div class="preview-name">${ELEMENTS[profile.element].icon} ${escapeHtml(profile.name || (lang === 'ar' ? 'نينجا جديد' : 'New Ninja'))}</div>`;
  const hero = $('#splashHero');
  if (hero) hero.innerHTML = '';
}
function buildPickers() {
  $('#nameInput').value = profile.name || '';
  document.querySelectorAll('#genderRow .pick').forEach(b => {
    b.classList.toggle('selected', b.dataset.gender === profile.gender);
    b.onclick = () => { profile.gender = b.dataset.gender; buildPickers(); renderPreview(); saveProfile(); AudioFX.ensure(); AudioFX.sfx('tap'); };
  });
  $('#elementRow').innerHTML = Object.entries(ELEMENTS).map(([key, e]) =>
    `<button class="pick ${profile.element === key ? 'selected' : ''}" data-el="${key}">${e.icon} ${elName(key)}</button>`).join('');
  document.querySelectorAll('#elementRow .pick').forEach(b => {
    b.onclick = () => { profile.element = b.dataset.el; buildPickers(); renderPreview(); saveProfile(); AudioFX.ensure(); AudioFX.sfx('tap'); };
  });
  $('#colorRow').innerHTML = COLORS.map(c =>
    `<button class="swatch ${profile.color === c ? 'selected' : ''}" data-color="${c}" style="background:${c}" aria-label="color"></button>`).join('');
  document.querySelectorAll('#colorRow .swatch').forEach(b => {
    b.onclick = () => { profile.color = b.dataset.color; buildPickers(); renderPreview(); saveProfile(); AudioFX.ensure(); AudioFX.sfx('tap'); };
  });
  $('#companionGrid').innerHTML = COMPANIONS.map(c => `
    <button class="companion ${profile.team.includes(c.id) ? 'selected' : ''}" data-comp="${c.id}">
      <img class="companion-img" src="${ART[c.id]}" alt="">
      <div class="cname">${fName(c)} ${profile.team.includes(c.id) ? '✅' : ''}</div>
      <div class="cmeta">${ELEMENTS[c.element].icon} ${elName(c.element)} • ${ROLES[c.role][lang === 'ar' ? 0 : 1]}</div>
    </button>`).join('');
  document.querySelectorAll('#companionGrid .companion').forEach(b => {
    b.onclick = () => {
      const id = b.dataset.comp;
      if (profile.team.includes(id)) {
        if (profile.team.length > 1) profile.team = profile.team.filter(x => x !== id);
      } else {
        profile.team.push(id);
        if (profile.team.length > 2) profile.team.shift();
      }
      if (profile.team.length < 2) {
        const next = COMPANIONS.find(c => !profile.team.includes(c.id));
        if (next) profile.team.push(next.id);
      }
      buildPickers(); saveProfile(); AudioFX.ensure(); AudioFX.sfx('tap');
    };
  });
}
function renderSolo() {
  const box = $('#soloActions'); if (!box) return;
  const unlocked = profile.soloStage || 1;
  box.innerHTML = [1,2,3].map(st => `<button class="big ${st===unlocked?'primary':'coop'}" data-solo="${st}" ${st>unlocked?'disabled style="opacity:.45"':''}>${st>unlocked?'🔒':'🗡️'} ${t('soloStage')} ${st}${st>unlocked?' — '+t('locked'):''}</button>`).join('');
  box.querySelectorAll('[data-solo]').forEach(b => b.onclick = () => createRoom('solo', Number(b.dataset.solo)));
}
async function createRoom(mode, stage) {
  AudioFX.ensure(); AudioFX.sfx('tap');
  $('#homeError').textContent = '';
  try { await connect(); send({ type: 'create_room', mode, stage: stage || 1, player: playerPayload() }); }
  catch (e) { $('#homeError').textContent = e.message; }
}
async function joinRoom(code) {
  AudioFX.ensure(); AudioFX.sfx('tap');
  $('#homeError').textContent = '';
  if (!code) { $('#homeError').textContent = lang === 'ar' ? 'أدخل رمز الغرفة أولًا.' : 'Enter the room code first.'; return; }
  try { await connect(); send({ type: 'join_room', code: code.trim().toUpperCase(), player: playerPayload() }); }
  catch (e) { $('#homeError').textContent = e.message; }
}
function inviteLink() { return `${location.origin}${location.pathname}?room=${state.code}`; }
function renderSkillTree() {
  const catalog = SKILLS || FALLBACK_SKILLS;
  $('#skillTreeSub').textContent = lang === 'ar'
    ? `مستواك الحالي: ${profile.level}. النينجتسو بأختام يد وتأثيرات حالة، والتايجتسو ضربات جسدية، والغينجتسو وهم وإضعاف، والألتميت ضربة قصوى.`
    : `Your level: ${profile.level}. Ninjutsu uses hand seals + status effects, taijutsu is physical, genjutsu weakens, ultimate is the finisher.`;
  $('#skillTree').innerHTML = Object.entries(catalog).map(([el, cat]) => {
    const all = [...(cat.ninjutsu || []), cat.taijutsu, cat.genjutsu, cat.ultimate].filter(Boolean);
    return `<div class="branch">
      <h3>${ELEMENTS[el].icon} ${elName(el)} ${el === profile.element ? (lang === 'ar' ? '(عنصرك)' : '(your element)') : ''}</h3>
      ${all.map(s => {
        const unlocked = profile.level >= s.level;
        return `<div class="node ${unlocked ? 'unlocked' : 'locked'}">
          <div class="icon">${unlocked ? s.icon : '🔒'}</div>
          <div class="sname">${lang === 'ar' ? s.name : (s.nameEn || s.name)}</div>
          <div class="smeta">${t('level')} ${s.level} • 🔵 ${s.cost}</div>
        </div>`;
      }).join('')}
    </div>`;
  }).join('');
}

function init() {
  applyLang();
  AudioFX.applyVolumes();
  const rc = $('#rotateContinue'); if (rc) rc.onclick = () => { sessionStorage.setItem('shinobi-portrait-ok','1'); $('#rotateOverlay').classList.add('hidden'); };
  window.addEventListener('resize', () => { if (state && state.phase === 'battle') renderBattle(); });
  $('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); AudioFX.ensure(); AudioFX.sfx('tap'); };
  $('#soundBtn').onclick = () => { AudioFX.ensure(); AudioFX.setMuted(!AudioFX.muted); if (!AudioFX.muted) AudioFX.music(state && state.phase === 'battle' ? 'battle' : 'lobby'); };
  $('#settingsBtn').onclick = () => { AudioFX.ensure(); AudioFX.applyVolumes(); $('#settingsPanel').classList.toggle('hidden'); };
  $('#settingsClose').onclick = () => $('#settingsPanel').classList.add('hidden');
  $('#musicVol').oninput = e => { AudioFX.musicVol = e.target.value / 100; localStorage.setItem('shinobi-music-vol', String(AudioFX.musicVol)); AudioFX.ensure(); AudioFX.applyVolumes(); };
  $('#sfxVol').oninput = e => { AudioFX.sfxVol = e.target.value / 100; localStorage.setItem('shinobi-sfx-vol', String(AudioFX.sfxVol)); AudioFX.ensure(); AudioFX.applyVolumes(); AudioFX.sfx('tap'); };
  $('#muteCheck').onchange = e => { AudioFX.ensure(); AudioFX.setMuted(e.target.checked); };
  const unlockAudio = () => {
    const wasMode = AudioFX.mode;
    if (AudioFX.ensure() && AudioFX.ctx && AudioFX.ctx.state === 'running') {
      document.body.removeEventListener('pointerdown', unlockAudio);
      document.body.removeEventListener('touchend', unlockAudio);
      AudioFX.mode = null; AudioFX.music(state && state.phase === 'battle' ? 'battle' : (wasMode || 'lobby'));
    }
  };
  document.body.addEventListener('pointerdown', unlockAudio);
  document.body.addEventListener('touchend', unlockAudio);
  $('#nameInput').addEventListener('input', e => { profile.name = e.target.value.trim(); renderPreview(); saveProfile(); });
  $('#createArenaBtn').onclick = () => createRoom('arena');
  $('#createCoopBtn').onclick = () => createRoom('coop');
  $('#joinBtn').onclick = () => joinRoom($('#joinCodeInput').value);
  $('#joinCodeInput').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(e.target.value); });
  $('#skillTreeBtn').onclick = () => { renderSkillTree(); show('skills'); };
  $('#skillsBackBtn').onclick = () => show(state ? (state.phase === 'lobby' ? 'room' : 'battle') : 'home');
  $('#readyBtn').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); const me = myPlayer(); send({ type: 'ready', ready: !(me && me.ready) }); };
  $('#leaveBtn').onclick = leaveRoom;
  $('#backHomeBtn').onclick = leaveRoom;
  $('#rematchBtn').onclick = () => { AudioFX.sfx('tap'); send({ type: 'rematch' }); toast('🔁 ...'); };
  $('#copyInviteBtn').onclick = async () => {
    try { await navigator.clipboard.writeText(inviteLink()); toast(lang === 'ar' ? '🔗 تم نسخ رابط الدعوة!' : '🔗 Invite link copied!'); }
    catch { toast(inviteLink()); }
  };
  $('#shareInviteBtn').onclick = async () => {
    const data = { title: 'SHINOBI LEGENDS 🥷', text: `SHINOBI LEGENDS! Room: ${state.code}`, url: inviteLink() };
    if (navigator.share) { try { await navigator.share(data); } catch {} }
    else { try { await navigator.clipboard.writeText(inviteLink()); toast('🔗'); } catch { toast(inviteLink()); } }
  };
  const roomParam = new URLSearchParams(location.search).get('room');
  if (roomParam) {
    $('#joinCodeInput').value = roomParam.toUpperCase();
    toast(lang === 'ar' ? '👋 وصلتك دعوة! اختر فريقك ثم اضغط «انضم برمز».' : '👋 You have an invite! Pick your team, then Join.');
  }
  document.querySelectorAll('[data-lobby]').forEach(card => card.onclick = () => {
    AudioFX.ensure(); AudioFX.sfx('tap');
    const k = card.dataset.lobby;
    const scrollTo = sel => { const el = $(sel); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    if (k === 'solo') scrollTo('#soloActions');
    else if (k === 'online') scrollTo('#createCoopBtn');
    else if (k === 'arena') $('#createArenaBtn').click();
    else if (k === 'team') scrollTo('#companionGrid');
    else if (k === 'skills') $('#skillTreeBtn').click();
    else if (k === 'settings') $('#settingsPanel').classList.toggle('hidden');
    else if (window.MetaUI) MetaUI.open(k);
  });
  const enterVillage = () => { AudioFX.ensure(); AudioFX.sfx('win'); show('home'); AudioFX.music('lobby'); };
  $('#playBtn').onclick = enterVillage;
  $('#guestBtn').onclick = enterVillage;
  $('#splashLoginBtn').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); if (window.MetaUI) MetaUI.open('account'); };
  const ssb=$('#splashSettingsBtn'); if(ssb) ssb.onclick=()=>{AudioFX.ensure();AudioFX.sfx('tap');$('#settingsPanel').classList.toggle('hidden');};
  $('#howBtn').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); $('#howCards').classList.toggle('hidden'); };
  renderPreview();
  show('splash');
  AudioFX.music('lobby');
}
function leaveRoom() {
  send({ type: 'leave' });
  sessionStorage.removeItem('ninja-online-session');
  state = null; myId = null; selectedTarget = null; selectedAlly = null;
  render();
}
document.addEventListener('DOMContentLoaded', init);
