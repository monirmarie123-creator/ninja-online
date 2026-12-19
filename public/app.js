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
  buildPickers(); renderPreview(); renderProfileChip();
  if (state) render();
}

// ---------- profile ----------
const profile = Object.assign(
  { name: '', gender: 'male', element: 'fire', color: COLORS[0], xp: 0, gold: 0, wins: 0, team: ['kaito', 'yuna'], rewarded: [] },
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
}

// ---------- original manga SVG art with faces ----------
function ninjaSVG(p, size) {
  const female = p.gender === 'female';
  const hair = female ? '#3b2d5c' : '#1d1d2b';
  const skin = '#f2c49b';
  const el = ELEMENTS[p.element] || ELEMENTS.fire;
  const ink = '#14142a';
  const hairBack = female ? `<path d="M38 34 Q28 98 40 130 L58 130 Q50 80 54 44Z" fill="${hair}" stroke="${ink}" stroke-width="2.5"/><path d="M112 34 Q122 98 110 130 L92 130 Q100 80 96 44Z" fill="${hair}" stroke="${ink}" stroke-width="2.5"/>` : '';
  const hairTop = female
    ? `<path d="M42 46 Q44 12 75 10 Q106 12 108 46 Q96 28 84 38 Q78 24 66 36 Q52 26 42 46Z" fill="${hair}" stroke="${ink}" stroke-width="2.5"/>`
    : `<path d="M40 48 L48 16 L60 34 L70 8 L80 32 L92 12 L98 36 L110 22 L108 50 Q92 33 75 35 Q56 33 40 48Z" fill="${hair}" stroke="${ink}" stroke-width="2.5"/>`;
  return `<svg width="${size || 140}" height="${(size || 140) * 1.27}" viewBox="0 0 150 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(p.name || 'ninja')}">
    ${hairBack}
    <ellipse cx="75" cy="184" rx="44" ry="7" fill="rgba(0,0,0,.4)"/>
    <path d="M52 118 L44 178 L66 178 L72 132 L80 178 L102 178 L96 118Z" fill="#23233d" stroke="${ink}" stroke-width="2.5"/>
    <path d="M44 178 L66 178 L66 187 L39 187Z M80 178 L102 178 L109 187 L80 187Z" fill="${ink}"/>
    <path d="M48 78 Q75 65 102 78 L98 124 Q75 135 52 124Z" fill="${p.color}" stroke="${ink}" stroke-width="3"/>
    <path d="M48 78 L75 108 L102 78 L96 69 L75 94 L54 69Z" fill="rgba(255,255,255,.25)"/>
    <path d="M60 92 L52 122 M90 92 L98 122" stroke="rgba(0,0,0,.25)" stroke-width="3"/>
    <rect x="50" y="116" width="50" height="10" rx="4" fill="${ink}"/>
    <circle cx="75" cy="121" r="6.5" fill="${el.color}" stroke="${ink}" stroke-width="2"/>
    <path d="M50 84 Q29 104 34 133 L49 129 Q46 106 57 92Z" fill="${p.color}" stroke="${ink}" stroke-width="2.5"/>
    <path d="M100 84 Q123 100 127 125 L112 131 Q106 106 94 92Z" fill="${p.color}" stroke="${ink}" stroke-width="2.5"/>
    <circle cx="40" cy="137" r="8.5" fill="${skin}" stroke="${ink}" stroke-width="2"/><circle cx="121" cy="133" r="8.5" fill="${skin}" stroke="${ink}" stroke-width="2"/>
    <path d="M119 129 L147 95 L153 101 L129 139Z" fill="#dfe7ee" stroke="${ink}" stroke-width="2"/><rect x="112" y="126" width="15" height="7" rx="3" transform="rotate(-42 119 129)" fill="#5d4037"/>
    <circle cx="75" cy="52" r="31" fill="${skin}" stroke="${ink}" stroke-width="2.5"/>
    ${hairTop}
    <rect x="43" y="40" width="64" height="13" rx="6" fill="${p.color}" stroke="${ink}" stroke-width="2"/>
    <rect x="62" y="41" width="26" height="11" rx="3" fill="#c0c8d8" stroke="${ink}"/>
    <text x="75" y="50.5" text-anchor="middle" font-size="10">${el.icon}</text>
    <path d="M52 62 Q60 56 68 61 M82 61 Q90 56 98 62" stroke="#2b2b3a" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <ellipse cx="60" cy="68" rx="5.8" ry="7" fill="#fff"/><ellipse cx="90" cy="68" rx="5.8" ry="7" fill="#fff"/>
    <circle cx="60" cy="69" r="3.6" fill="${el.color}"/><circle cx="90" cy="69" r="3.6" fill="${el.color}"/>
    <circle cx="60" cy="69" r="1.8" fill="#14142a"/><circle cx="90" cy="69" r="1.8" fill="#14142a"/>
    <circle cx="61.5" cy="67.3" r="1.3" fill="#fff"/><circle cx="91.5" cy="67.3" r="1.3" fill="#fff"/>
    <path d="M75 70 L72 78 Q75 80.5 78 78" stroke="#c98a5e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${female
      ? '<path d="M66 86 Q75 93 84 86 Q75 97 66 86Z" fill="#d96c85"/><circle cx="52" cy="80" r="4.5" fill="rgba(239,71,111,.45)"/><circle cx="98" cy="80" r="4.5" fill="rgba(239,71,111,.45)"/>'
      : '<path d="M66 87 Q75 92 84 87" stroke="#8a5a3b" stroke-width="3" fill="none" stroke-linecap="round"/>'}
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
  return f ? f.side : (state && state.mode === 'coop' ? 'players' : null);
}
function playerPayload() {
  profile.name = $('#nameInput').value.trim() || 'نينجا';
  saveProfile();
  return { name: profile.name, gender: profile.gender, element: profile.element, color: profile.color, level: profile.level, team: profile.team };
}

// ---------- screens ----------
function show(id) { ['home', 'room', 'battle', 'skills', 'meta'].forEach(s => $('#screen-' + s).classList.toggle('hidden', s !== id)); }
function toast(text) {
  const el = $('#toast'); el.textContent = text; el.classList.remove('hidden');
  clearTimeout(el._h); el._h = setTimeout(() => el.classList.add('hidden'), 3200);
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function render() {
  if (!state) { show('home'); AudioFX.music('lobby'); return; }
  if (state.phase === 'lobby') { show('room'); AudioFX.music('lobby'); renderRoom(); }
  else { show('battle'); AudioFX.music(state.phase === 'battle' ? 'battle' : 'lobby'); renderBattle(); }
  if (state.phase === 'finished' && state.battleId && !profile.rewarded.includes(state.battleId)) {
    profile.rewarded.push(state.battleId);
    const won = state.mode === 'coop' ? state.winner === 'players' : state.winner === myId;
    if (state.rewards && !(window.MetaUI && MetaUI.account)) {
      const full = won || state.mode === 'coop';
      profile.xp += full ? state.rewards.xp : Math.floor(state.rewards.xp / 3);
      profile.gold += full ? state.rewards.gold : Math.floor(state.rewards.gold / 3);
    }
    if (won) profile.wins += 1;
    saveProfile();
    AudioFX.sfx(won ? 'win' : 'lose');
  }
}

function renderRoom() {
  $('#roomTitle').textContent = state.mode === 'coop' ? t('coopRoom') : t('arenaRoom');
  $('#roomCode').textContent = state.code;
  const cards = state.players.map(p => `
    <div class="player-card ${p.ready ? 'ready' : ''}">
      <div class="teamline">${ninjaSVG(p, 92)}${p.team.map(cid => { const c = COMPANIONS.find(x => x.id === cid); return c ? ninjaSVG(c, 66) : ''; }).join('')}</div>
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

function fighterHTML(f) {
  const hpPct = Math.max(0, Math.round(100 * f.hp / f.maxHp));
  const chPct = f.maxChakra ? Math.max(0, Math.round(100 * f.chakra / f.maxChakra)) : 0;
  const el = ELEMENTS[f.element] || ELEMENTS.fire;
  const statuses = (f.statuses || []).map(s => `<span title="${lang === 'ar' ? s.name : s.nameEn}">${s.icon}${s.turns}</span>`).join(' ');
  return `<div class="fighter ${f.isEnemy || f.side !== mySide() ? 'enemy' : ''} ${f.alive ? '' : 'dead'} ${state.turnFighterId === f.id ? 'active-turn' : ''}" data-fighter="${f.id}">
    <div class="aura" style="background:radial-gradient(circle, ${el.color}cc 0%, ${el.color}44 45%, transparent 70%)"></div>
    <div class="art">${ninjaSVG(f, 122)}</div>
    <div class="plate">
      <div class="fname">${f.icon ? f.icon + ' ' : ''}${escapeHtml(fName(f))}${f.id === myId ? ' (' + t('you') + ')' : ''}${f.defending ? ' 🛡️' : ''}${f.chargeBonus ? ' 💪' : ''}</div>
      <div class="status-row">${statuses}</div>
      <div class="bar hp ${hpPct <= 30 ? 'low' : ''}"><i style="width:${hpPct}%"></i></div>
      <div class="bar-label">❤️ ${f.hp}/${f.maxHp}</div>
      <div class="bar chakra"><i style="width:${chPct}%"></i></div>
      <div class="bar-label">🔵 ${f.chakra}/${f.maxChakra}</div>
    </div>
  </div>`;
}

function renderBattle() {
  const side = mySide();
  const allies = state.fighters.filter(f => f.side === side);
  const foes = state.fighters.filter(f => f.side !== side);
  $('#teamSide').innerHTML = allies.map(fighterHTML).join('');
  $('#enemySide').innerHTML = foes.map(fighterHTML).join('');
  $('#turnOrderStrip').innerHTML = (state.turnOrder || []).map(id => {
    const f = state.fighters.find(x => x.id === id);
    if (!f) return '';
    return `<span class="turn-chip ${state.turnFighterId === id ? 'active' : ''} ${f.alive ? '' : 'dead'}">${ELEMENTS[f.element].icon} ${escapeHtml(fName(f))}</span>`;
  }).join('');

  const active = state.fighters.find(f => f.id === state.turnFighterId);
  const myTurn = state.phase === 'battle' && state.turnOwnerId === myId;
  $('#turnBanner').textContent = state.phase === 'finished' ? t('battleOver')
    : `${t('round')} ${state.round} • ${myTurn ? '🎯 ' + fName(active) + ' — ' + t('pickMove') : t('waitingTurn') + ' ' + (active ? fName(active) : '...')}`;
  $('#battleLog').innerHTML = (lang === 'en' && state.logEn ? state.logEn : state.log).map(escapeHtml).join('<br>');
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

  renderActions(active, myTurn);
  const overlay = $('#finishOverlay');
  if (state.phase === 'finished') {
    const won = state.mode === 'coop' ? state.winner === 'players' : state.winner === myId;
    $('#finishTitle').textContent = won ? t('victory') : t('defeat');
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
    const sealBanner = $('#sealBanner');
    sealBanner.classList.remove('hidden');
    for (const seal of ev.seals) {
      sealBanner.textContent = `🤟 ${t('seals')}: ${SEAL_NAMES[seal] ? SEAL_NAMES[seal][lang === 'ar' ? 0 : 1] : seal}`;
      AudioFX.sfx('seal');
      spawnParticles(actor, 5);
      await sleep(210);
    }
    sealBanner.classList.add('hidden');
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
    const fromEnemySide = actor.closest('#enemySide') !== null;
    actor.classList.add(fromEnemySide ? 'dash-r' : 'dash-l');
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
    if (!ev.dodged) { target.classList.add('hurt'); stage.classList.add('shake'); AudioFX.sfx('hit'); }
    spawnNumber(target, ev.dodged ? t('dodge') : '-' + ev.amount + (ev.crit ? ' ' + t('crit') : ''), ev.dodged ? 'dodge' : ev.crit ? 'crit' : '');
    await sleep(480);
    proj.remove();
    target.classList.remove('hurt'); stage.classList.remove('shake');
    actor.classList.remove('dash-r', 'dash-l');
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
function renderPreview() { $('#charPreview').innerHTML = ninjaSVG(profile, 170); }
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
      ${ninjaSVG(c, 84)}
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
async function createRoom(mode) {
  AudioFX.ensure(); AudioFX.sfx('tap');
  $('#homeError').textContent = '';
  try { await connect(); send({ type: 'create_room', mode, player: playerPayload() }); }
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
  $('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); AudioFX.ensure(); AudioFX.sfx('tap'); };
  $('#soundBtn').onclick = () => { AudioFX.ensure(); AudioFX.setMuted(!AudioFX.muted); if (!AudioFX.muted) AudioFX.music(state && state.phase === 'battle' ? 'battle' : 'lobby'); };
  $('#settingsBtn').onclick = () => { AudioFX.ensure(); AudioFX.applyVolumes(); $('#settingsPanel').classList.toggle('hidden'); };
  $('#settingsClose').onclick = () => $('#settingsPanel').classList.add('hidden');
  $('#musicVol').oninput = e => { AudioFX.musicVol = e.target.value / 100; localStorage.setItem('shinobi-music-vol', String(AudioFX.musicVol)); AudioFX.ensure(); AudioFX.applyVolumes(); };
  $('#sfxVol').oninput = e => { AudioFX.sfxVol = e.target.value / 100; localStorage.setItem('shinobi-sfx-vol', String(AudioFX.sfxVol)); AudioFX.ensure(); AudioFX.applyVolumes(); AudioFX.sfx('tap'); };
  $('#muteCheck').onchange = e => { AudioFX.ensure(); AudioFX.setMuted(e.target.checked); };
  document.body.addEventListener('pointerdown', () => { AudioFX.ensure(); AudioFX.music(state && state.phase === 'battle' ? 'battle' : 'lobby'); }, { once: true });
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
  show('home');
  AudioFX.music('lobby');
}
function leaveRoom() {
  send({ type: 'leave' });
  sessionStorage.removeItem('ninja-online-session');
  state = null; myId = null; selectedTarget = null; selectedAlly = null;
  render();
}
document.addEventListener('DOMContentLoaded', init);
