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
  pet1:'assets/pet-1.webp', pet2:'assets/pet-2.webp', pet3:'assets/pet-3.webp', guard:'assets/enemy-guard.webp', commander:'assets/enemy-commander.webp', scout:'assets/enemy-scout.webp', wolf:'assets/monster-wolf.webp', captain:'assets/enemy-captain.webp', oni:'assets/monster-oni.webp', bandit:'assets/enemy-bandit.webp', thief:'assets/enemy-thief.webp', pirate:'assets/enemy-pirate.webp', assassin:'assets/enemy-assassin.webp', dragon:'assets/enemy-dragon.webp' };
function artFor(f){ if(!f) return ART.scout;
  if(f.artKey && ART[f.artKey]) return ART[f.artKey];
  if(f.kind === 'dummy') return ART.dummy;
  if(f.kind === 'teacher') return ART.teacher;
  if(f.isPet) return ART['pet' + (f.petStage || 1)];
  if(f.isMain) return ART[f.gender==='female'?'female':'male'];
  const n=(f.nameEn||'');
  if(n.includes('Zaroth')) return ART.boss;
  const c=COMPANIONS.find(x=>x.id===f.id||x.nameEn===n);
  if(c && ART[c.id]) return ART[c.id];
  if(/bandit/i.test(n)) return ART.bandit;
  if(/thief/i.test(n)) return ART.thief;
  if(/pirate/i.test(n)) return ART.pirate;
  if(/assassin/i.test(n)) return ART.assassin;
  if(/dragon/i.test(n)) return ART.dragon;
  if(/wolf/i.test(n)) return ART.wolf;
  if(/captain/i.test(n)) return ART.captain;
  if(/oni|brute/i.test(n)) return ART.oni;
  if(/commander|king|lord/i.test(n)) return ART.commander;
  if(/guard|warden/i.test(n)) return ART.guard;
  return ART.scout; }
ART.dummy = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260"><ellipse cx="100" cy="246" rx="62" ry="10" fill="rgba(0,0,0,.35)"/><rect x="94" y="150" width="12" height="92" rx="5" fill="#6d4c2f"/><path d="M40 238 L100 196 L160 238" stroke="#6d4c2f" stroke-width="12" fill="none" stroke-linecap="round"/><rect x="22" y="86" width="156" height="17" rx="8" fill="#8d6e63" transform="rotate(-7 100 94)"/><ellipse cx="100" cy="128" rx="47" ry="58" fill="#e9c46a" stroke="#9c6644" stroke-width="5"/><path d="M58 104 Q100 122 142 104 M54 132 Q100 150 146 132 M62 160 Q100 176 138 160" stroke="#bc8a4a" stroke-width="5" fill="none"/><circle cx="100" cy="128" r="27" fill="#fff3d6" stroke="#c1121f" stroke-width="6"/><circle cx="100" cy="128" r="14" fill="#fff3d6" stroke="#c1121f" stroke-width="5"/><circle cx="100" cy="128" r="5" fill="#c1121f"/><circle cx="100" cy="52" r="31" fill="#f4d58d" stroke="#9c6644" stroke-width="5"/><path d="M72 42 Q100 24 128 42" stroke="#bc8a4a" stroke-width="6" fill="none"/><circle cx="88" cy="50" r="4" fill="#5b3a1e"/><circle cx="112" cy="50" r="4" fill="#5b3a1e"/><path d="M86 66 Q100 73 114 66" stroke="#5b3a1e" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`);
ART.teacher = ART.ren; ART.minion = ART.wolf; ART.elite = ART.captain; ART.wolf2 = ART.wolf;
/* Original frame-pose sheets (idle/run/punch/kick/hurt/cast) for both heroes. */
const POSES = { male:{idle:'assets/poses/hero-male-idle.webp',run:'assets/poses/hero-male-run.webp',punch:'assets/poses/hero-male-punch.webp',kick:'assets/poses/hero-male-kick.webp',hurt:'assets/poses/hero-male-hurt.webp',cast:'assets/poses/hero-male-cast.webp'}, female:{idle:'assets/poses/hero-female-idle.webp',run:'assets/poses/hero-female-run.webp',punch:'assets/poses/hero-female-punch.webp',kick:'assets/poses/hero-female-kick.webp',hurt:'assets/poses/hero-female-hurt.webp',cast:'assets/poses/hero-female-cast.webp'} };
function poseFor(f,pose){ return f && f.isMain ? (POSES[f.gender==='female'?'female':'male'][pose]||null) : null; }
const ANIM_STATES=['idle','run','punch','kick','hurt','cast','defend','dodge','charge','victory','defeat'];
function setPose(el,f,pose){ if(!el) return; el.dataset.state=pose; ANIM_STATES.forEach(x=>el.classList.toggle('state-'+x,x===pose)); const img=el.querySelector('.fighter-img'); const src=poseFor(f,pose==='charge'||pose==='defend'?'cast':pose==='dodge'||pose==='victory'?'idle':pose); if(img&&src&&img.getAttribute('src')!==src) img.src=src; }
const ARENA_ART={temple:'assets/arena-temple.webp',rocky:'assets/arena-rocky.webp',festival:'assets/arena-festival.webp',grass:'assets/arena-bg.webp',dojo:'assets/arena-bg.webp'};
function preloadArt(){ if (localStorage.getItem('shinobi-quality') === 'low') return; const urls=[...Object.values(POSES.male),...Object.values(POSES.female),'assets/cut/enemy-bandit.webp','assets/cut/enemy-thief.webp','assets/cut/enemy-pirate.webp','assets/cut/enemy-assassin.webp','assets/cut/enemy-dragon.webp','assets/arena-bg.webp','assets/arena-temple.webp','assets/arena-rocky.webp','assets/arena-festival.webp']; urls.forEach(u=>{ const i=new Image(); i.src=u; }); }
const CUT = {}; Object.keys(ART).forEach(k=>{ CUT[k]=ART[k].replace('assets/','assets/cut/'); });
function cutFor(f){ const a=artFor(f); return a.replace('assets/','assets/cut/'); }
const SEAL_NAMES = { tiger: ['نمر 🐯', 'Tiger'], dragon: ['تنين 🐉', 'Dragon'], snake: ['ثعبان 🐍', 'Snake'], bird: ['طائر 🐦', 'Bird'], ram: ['كبش 🐏', 'Ram'], horse: ['حصان 🐴', 'Horse'], monkey: ['قرد 🐵', 'Monkey'], rat: ['فأر 🐭', 'Rat'], ox: ['ثور 🐂', 'Ox'], boar: ['خنزير بري 🐗', 'Boar'], dog: ['كلب 🐶', 'Dog'], hare: ['أرنب 🐰', 'Hare'] };
// Original anime hand-seal poses: each seal = a different two-hand finger configuration.
const SEAL_POSES = {
  // [left finger angles, right finger angles, left palm tilt, right palm tilt, glyph]
  tiger:  [[-38,-14,6,26],[-26,-6,14,34],-16,16,'🐯'],
  dragon: [[-55,-30,-6,18],[-18,4,26,48],-24,24,'🐉'],
  snake:  [[-10,2,14,26],[-26,-14,-2,10],8,-8,'🐍'],
  bird:   [[-62,-40,-18,4],[-4,18,40,62],-30,30,'🐦'],
  ram:    [[-30,-10,10,30],[-30,-10,10,30],-6,6,'🐏'],
  horse:  [[-48,-24,0,22],[-22,0,24,48],-18,18,'🐴'],
  monkey: [[-20,-2,16,34],[-34,-16,2,20],14,-14,'🐵'],
  rat:    [[-6,6,18,30],[-30,-18,-6,6],4,-4,'🐭'],
  ox:     [[-42,-18,4,24],[-24,-4,18,42],-12,12,'🐂'],
  boar:   [[-34,-12,8,28],[-28,-8,12,32],-20,20,'🐗'],
};
function sealHandSVG(angles, tilt, flip, skin, sleeve) {
  const fingers = angles.map((a, i) => {
    const len = [52, 62, 58, 44][i], x = 42 + i * 13, cx = x + 5.5;
    const seg = (y0, y1, w) => `<rect x="${cx - w / 2}" y="${y0}" width="${w}" height="${y1 - y0 + 4}" rx="${w / 2}" fill="${skin}" stroke="#7c4a21" stroke-width="2.2"/>`;
    return `<g transform="rotate(${a} 60 96)">${seg(96 - len * .38, 100, 11.5)}${seg(96 - len * .72, 96 - len * .34, 10.5)}${seg(96 - len, 96 - len * .68, 9.5)}<ellipse cx="${cx}" cy="${99 - len}" rx="3.4" ry="4.6" fill="#ffe3c2" stroke="#c98a5e" stroke-width="1.2"/><path d="M${x + 1} ${96 - len * .38} h9 M${x + 1.5} ${96 - len * .72} h8" stroke="#b97a4a" stroke-width="1.6"/></g>`;
  }).join('');
  return `<g transform="translate(${flip ? 118 : 2} 6) scale(${flip ? -1 : 1} 1) rotate(${tilt} 60 100)">
    <path d="M28 128 L92 128 L84 164 L36 164 Z" fill="${sleeve}" stroke="#14213d" stroke-width="3"/>
    <rect x="34" y="82" width="54" height="52" rx="16" fill="${skin}" stroke="#7c4a21" stroke-width="2.6"/>
    ${fingers}
    <g transform="rotate(${flip ? 52 : -52} 88 112)"><rect x="82" y="66" width="12" height="48" rx="6" fill="${skin}" stroke="#7c4a21" stroke-width="2.4"/></g>
    <path d="M42 100 Q60 112 80 100 M44 116 Q61 127 78 116 M50 88 Q58 104 52 124" stroke="#c98a5e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M34 128 h50 M38 138 h42" stroke="#ffe9a8" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}
function sealSVG(seal, small) {
  const pose = SEAL_POSES[seal] || SEAL_POSES.tiger;
  return `<svg class="seal-svg${small ? ' small' : ''}" viewBox="0 0 240 176" aria-label="${seal}">
    <circle cx="120" cy="88" r="80" fill="rgba(20,28,80,.55)" stroke="#ffd60a" stroke-width="3" stroke-dasharray="7 6"/>
    ${sealHandSVG(pose[0], pose[2], false, '#f2c29b', '#4361ee')}
    ${sealHandSVG(pose[1], pose[3], true, '#e8b088', '#e63946')}
    <text x="120" y="168" text-anchor="middle" font-size="26">${pose[4]}</text>
  </svg>`;
}
let SKILLS = null; // from server state; fallback for skill tree before connecting
const FALLBACK_SKILLS = {
  fire: { ninjutsu: [{ id: 'fire1', name: 'كرة اللهب', nameEn: 'Flame Orb', icon: '🔥', level: 1, cost: 12 }], taijutsu: { name: 'قبضة اللهب', nameEn: 'Flame Fist', icon: '👊', level: 1, cost: 6 }, genjutsu: { name: 'وهم الجمر', nameEn: 'Ember Illusion', icon: '👁️', level: 2, cost: 14 }, ultimate: { name: 'قلب البركان', nameEn: 'Volcano Heart', icon: '🌋', level: 4, cost: 45 } },
};

const SOLO_MISSIONS = [
  { stage:1,id:'bandit',name:'زعيم قطاع الطرق',nameEn:'Bandit Chief',icon:'🪓',art:'bandit',level:1,xp:55,gold:85 },
  { stage:1,id:'scout',name:'كشاف الظلال',nameEn:'Shadow Scout',icon:'🥷',art:'scout',level:1,xp:45,gold:60 },
  { stage:2,id:'thief',name:'لص الفوانيس',nameEn:'Lantern Thief',icon:'🏮',art:'thief',level:2,xp:70,gold:110 },
  { stage:2,id:'wolf',name:'ذئب الظلال',nameEn:'Shadow Wolf',icon:'🐺',art:'wolf',level:2,xp:60,gold:80 },
  { stage:3,id:'guard',name:'حارس الظلال',nameEn:'Shadow Guard',icon:'🛡️',art:'guard',level:3,xp:80,gold:105 },
  { stage:4,id:'captain',name:'قائد الظلال',nameEn:'Shadow Captain',icon:'🗡️',art:'captain',level:4,xp:105,gold:140 },
  { stage:5,id:'oni',name:'أوني الظلال',nameEn:'Shadow Oni',icon:'👹',art:'oni',level:5,xp:135,gold:180 },
  { stage:4,id:'pirate',name:'قبطانة القراصنة',nameEn:'Pirate Captain',icon:'🏴‍☠️',art:'pirate',level:4,xp:115,gold:175 },
  { stage:5,id:'assassin',name:'مغتال عشيرة الظلال',nameEn:'Shadow Assassin',icon:'🌑',art:'assassin',level:5,xp:145,gold:200 },
  { stage:6,id:'dragon',name:'تنين القمر الأسطوري',nameEn:'Legendary Moon Dragon',icon:'🐉',art:'dragon',level:6,xp:210,gold:300 },
  { stage:6,id:'zaroth',name:'ملك الظلال زاروث',nameEn:'Zaroth, Shadow King',icon:'👑',art:'boss',level:6,xp:180,gold:250 },
  { stage:3,id:'hunt-wolf',name:'ذئب الصيد العملاق',nameEn:'Giant Hunt Wolf',icon:'🐺',art:'wolf',level:3,xp:150,gold:220,hunt:1 },
  { stage:5,id:'hunt-oni',name:'أوني بيت الصيد',nameEn:'Hunting House Oni',icon:'👹',art:'oni',level:5,xp:230,gold:340,hunt:2 },
  { stage:6,id:'hunt-dragon',name:'تنين بيت الصيد الأسطوري',nameEn:'Legendary Hunting Dragon',icon:'🐉',art:'dragon',level:6,xp:340,gold:520,hunt:3 },
  { stage:6,id:'hunt-duo',name:'زاروث والأوني معًا',nameEn:'Zaroth & the Oni (Double Boss)',icon:'👑',art:'boss',level:7,xp:460,gold:700,hunt:4 },
];
const LOADOUT_SKILLS = {
  fire:[['fire1','كرة اللهب','Flame Orb','🔥',1,12],['fire2','تنين النار','Fire Dragon','🐉',3,22],['fire3','انفجار الشمس','Sun Burst','☀️',6,36]],
  water:[['water1','موجة الماء','Water Wave','🌊',1,12],['water2','دوامة الأعماق','Deep Vortex','🌀',3,22],['water3','تسونامي القمر','Moon Tsunami','🌙',6,36]],
  lightning:[['lightning1','صاعقة البرق','Lightning Bolt','⚡',1,12],['lightning2','عاصفة الرعد','Thunder Storm','⛈️',3,22],['lightning3','حكم السماء','Sky Judgment','🌩️',6,36]],
  earth:[['earth1','أشواك الصخر','Rock Spikes','🪨',1,12],['earth2','زلزال الأرض','Earthquake','🌋',3,22],['earth3','قبضة الجبل','Mountain Fist','⛰️',6,36]],
  wind:[['wind1','شفرة الريح','Wind Blade','🌪️',1,12],['wind2','إعصار السماء','Sky Cyclone','🍃',3,22],['wind3','رقصة العاصفة','Storm Dance','💨',6,36]],
};

const petLevelOf = xp => Math.min(20, 1 + Math.floor(Math.sqrt((xp || 0) / 60)));
const petStageOf = level => level >= 10 ? 3 : level >= 5 ? 2 : 1;
const progressionUnlocked = () => !!profile.tutorialDone || profile.level >= 3 || profile.wins > 0 || profile.storyCompleted.length > 0 || (profile.soloStage || 1) > 1;
const STORY_CHAPTERS = [
 { n:1, mission:'bandit', title:'الفصل 1: قطاع الطرق عند الجسر', titleEn:'Chapter 1: Bandits at the Bridge', npc:'الحكيم رينجي', npcEn:'Elder Renji', art:'ren', enemyArt:'bandit', intro:[['الحكيم رينجي','Elder Renji','ren','قطاع طرق أغلقوا جسر القرية ويسرقون قوافل الطعام. الناس جائعون يا بني.','Bandits closed the village bridge and steal food caravans. Our people are hungry.'],['أنت','You','hero','سأفتح الجسر وحدي، وأعيد الطعام إلى القرية قبل الغروب.','I will open the bridge alone and return the food before sunset.'],['زعيم قطاع الطرق','Bandit Chief','bandit','هيه! نينجا صغير وحده؟ ادفع ذهبك أو عد باكيًا!','Ha! One little ninja? Pay your gold or go home crying!']], outro:'هرب قطاع الطرق وتركوا خريطة عليها علامة فانوس أسود. من يدفع لهم؟' },
 { n:2, mission:'thief', title:'الفصل 2: لص فوانيس ضوء القمر', titleEn:'Chapter 2: Thief of the Moon Lanterns', npc:'هانا صيادة القرية', npcEn:'Hana the Hunter', art:'hana', enemyArt:'thief', intro:[['هانا','Hana','hana','اختفت فوانيس ضوء القمر من الأسوار، ووجدت آثار حذاء خفيف فوق السطوح.','The moonlight lanterns vanished from the walls; light footprints cross the rooftops.'],['أنت','You','hero','سأطارد اللص فوق السطوح الليلة.','Tonight I hunt the thief across the rooftops.'],['لص الفوانيس','Lantern Thief','thief','امسكني إن استطعت! الظلال تدفع أكثر من قريتك!','Catch me if you can! The shadows pay better than your village!']], outro:'سقط اللص واعترف: عشيرة الظلال تجمع شظايا قلب القمر. بدأت المؤامرة تتضح.' },
 { n:3, mission:'wolf', title:'الفصل 3: ذئب غابة البامبو', titleEn:'Chapter 3: Wolf of the Bamboo Forest', npc:'هانا صيادة القرية', npcEn:'Hana the Hunter', art:'hana', enemyArt:'wolf', intro:[['هانا','Hana','hana','الذئب لا يهاجم عشوائيًا؛ إنه يحرس طريقًا سريًا نحو الساحل.','The wolf guards a secret path to the coast.'],['أنت','You','hero','إذن سأفتح الطريق بنفسي، وأعرف من أرسله.','Then I will open the path myself and learn who sent it.'],['ذئب الظلال','Shadow Wolf','wolf','عواء الذئب يهز البامبو، وعيناه تلمعان بختم أسود.','The wolf howls through the bamboo, its eyes marked by a black seal.']], outro:'تحرر الذئب من الختم لحظة ثم اختفى. على الطوق وجدتَ رائحة ملح البحر... واسم سفينة قراصنة.' },
 { n:4, mission:'pirate', title:'الفصل 4: قراصنة خليج القمر', titleEn:'Chapter 4: Pirates of Moon Bay', npc:'كايتو قائد الدورية', npcEn:'Kaito, Patrol Leader', art:'kaito', enemyArt:'pirate', intro:[['كايتو','Kaito','kaito','سفينة قراصنة رست في الخليج تحمل صناديق بشعار عشيرة الظلال.','A pirate ship anchored in the bay carrying crates marked with the Shadow Clan seal.'],['أنت','You','hero','سأصعد إلى السفينة وحدي قبل أن تبحر بالشظايا.','I will board the ship alone before it sails with the shards.'],['قبطانة القراصنة','Pirate Captain','pirate','على سطح سفينتي؟ البحر سيكون قبرك يا نينجا!','On my deck? The sea will be your grave, ninja!']], outro:'غرقت الصناديق، لكن القبطانة همست: «المغتال قادم إلى قريتك الليلة».' },
 { n:5, mission:'assassin', title:'الفصل 5: مغتال منتصف الليل', titleEn:'Chapter 5: Midnight Assassin', npc:'ساكي حارسة المكتبة', npcEn:'Saki, Library Keeper', art:'saki', enemyArt:'assassin', intro:[['ساكي','Saki','saki','وجدت رسالة سوداء: مغتال عشيرة الظلال سيضرب الحكيم رينجي عند منتصف الليل.','A black letter: the Shadow Clan assassin will strike Elder Renji at midnight.'],['أنت','You','hero','لن يصل إليه. سأنتظره فوق برج المكتبة.','He will not reach him. I will wait on the library tower.'],['مغتال الظلال','Shadow Assassin','assassin','أنت لست هدفي... لكنك ستكون أول من يسقط.','You are not my target... but you will be the first to fall.']], outro:'اختفى المغتال في الدخان وترك خنجرًا محفورًا عليه: «البوابة القديمة».' },
 { n:6, mission:'guard', title:'الفصل 6: حارس البوابة القديمة', titleEn:'Chapter 6: Guardian of the Old Gate', npc:'ساكي حارسة المكتبة', npcEn:'Saki, Library Keeper', art:'saki', enemyArt:'guard', intro:[['ساكي','Saki','saki','البوابة القديمة تحمي قلب القمر، مصدر نور القرية منذ مئة عام.','The old gate protects the Moon Heart, our village light for a hundred years.'],['أنت','You','hero','لن أسمح لهم بسرقته. افتحي لي سجل الحراس.','I will not let them steal it. Open the guardian records for me.'],['حارس الظلال','Shadow Guard','guard','قلب القمر سيطفئ نوركم ويوقظ ملكنا.','The Moon Heart will extinguish your light and wake our king.']], outro:'سقط الحارس، لكن البوابة كانت مفتوحة من الداخل. الخائن يعرف القرية جيدًا.' },
 { n:7, mission:'captain', title:'الفصل 7: قائدة العاصفة السوداء', titleEn:'Chapter 7: Captain of the Black Storm', npc:'كايتو قائد الدورية', npcEn:'Kaito, Patrol Leader', art:'kaito', enemyArt:'captain', intro:[['كايتو','Kaito','kaito','رصدنا قائدة الظلال قرب السوق. إنها تجمع شظايا قلب القمر.','We spotted the shadow captain near the market gathering Moon Heart shards.'],['أنت','You','hero','سأواجهها وحدي حتى لا تتحول السوق إلى ساحة حرب.','I will face her alone so the market does not become a battlefield.'],['قائدة الظلال','Shadow Captain','captain','شجاعتك جميلة... لكن زاروث لا يرحم الشجعان.','Your courage is admirable... but Zaroth shows no mercy.']], outro:'قبل سقوطها همست القائدة: «التنين الأسطوري استيقظ تحت الجبل».' },
 { n:8, mission:'oni', title:'الفصل 8: أوني العرش الحجري', titleEn:'Chapter 8: Oni of the Stone Throne', npc:'يونا المعالجة', npcEn:'Yuna the Healer', art:'yuna', enemyArt:'oni', intro:[['يونا','Yuna','yuna','خذ هذه الجرعة. الأوني يحرس مدخل العرش، وضرباته تهز الأرض.','Take this potion. The oni guards the throne entrance, and its blows shake the earth.'],['أنت','You','hero','سأعود بقلب القمر، مهما كان حجم الحارس.','I will return with the Moon Heart, whatever guards it.'],['أوني الظلال','Shadow Oni','oni','لا أحد يعبر إلى الملك النائم!','No one passes to the sleeping king!']], outro:'انكسر باب العرش، ومن أعماق الجبل جاء زئير تنين يهز السماء.' },
 { n:9, mission:'dragon', title:'الفصل 9: تنين القمر الأسطوري', titleEn:'Chapter 9: Legendary Moon Dragon', npc:'يونا المعالجة', npcEn:'Yuna the Healer', art:'yuna', enemyArt:'dragon', intro:[['يونا','Yuna','yuna','التنين الأسطوري نائم منذ ألف عام، وختم الظلام يوقظه غاضبًا!','The legendary dragon slept a thousand years, and the shadow seal wakes it in rage!'],['أنت','You','hero','سأكسر الختم عن قلبه، لا أن أقتله.','I will break the seal on its heart, not kill it.'],['تنين القمر الأسطوري','Legendary Moon Dragon','dragon','زئير التنين يشق الغيوم، ونار القمر تحرق الصخور!','The dragon roar splits the clouds, moonfire melting stone!']], outro:'هدأ التنين وانحنى لك احترامًا. خلفه ظهر عرش زاروث أخيرًا.' },
 { n:10, mission:'zaroth', title:'الفصل 10: ملك الظلال زاروث', titleEn:'Chapter 10: Zaroth, Shadow King', npc:'الحكيم رينجي', npcEn:'Elder Renji', art:'ren', enemyArt:'boss', intro:[['الحكيم رينجي','Elder Renji','ren','زاروث كان حارس القرية قبل أن يبتلعه ختم الظلام. أنقذ قلبه إن استطعت.','Zaroth once guarded the village before the shadow seal consumed him. Save his heart if you can.'],['أنت','You','hero','لن أقاتل للانتقام... بل ليعيد النور إلى الجميع، حتى زاروث.','I fight not for revenge... but to return light to everyone, even Zaroth.'],['زاروث','Zaroth','boss','تعال يا أسطورة الشينوبي الصغيرة، ودع الظلام يختبر نورك!','Come, little shinobi legend, and let darkness test your light!']], outro:'تحطم ختم الظلام وعاد قلب القمر إلى القرية. صار اسمك أسطورة جديدة في قرية ضوء القمر.' },
];

/* Cinematic scene-setting + a choice beat per chapter (clarity update 2026-12-25).
   Original narration; choices change the hero's spoken resolve, not rewards. */
const STORY_SCENES = {
 1:{place:'🌉 جسر القرية — قبيل الغروب',placeEn:'🌉 Village Bridge — before sunset',narr:'رائحة الخبز تختفي من السوق، وعربات الطعام واقفة خلف حاجز خشبي. أطفال القرية ينتظرون خلفك بصمت، وعيونهم تقول كل شيء.',narrEn:'The smell of bread is gone from the market; food carts stand behind a wooden barricade. The village children wait silently behind you, their eyes saying everything.',choice:['«سأعيد الطعام قبل أن ينام طفل جائعًا.»','«من يسرق خبز القرية، يواجهني أنا.»'],choiceEn:['"I will return the food before any child sleeps hungry."','"Whoever steals the village bread faces me."'],resp:'يشدّ الحكيم رينجي على يدك: «هذا هو قلب الشينوبي. اذهب، والقرية كلها خلفك.»',respEn:'Elder Renji grips your hand: "That is the heart of a shinobi. Go — the whole village stands behind you."'},
 2:{place:'🏮 أسطح قرية ضوء القمر — منتصف الليل',placeEn:'🏮 Moonlight Village rooftops — midnight',narr:'الفوانيس التي كانت تحرس الأسوار اختفت واحدًا تلو الآخر، وصار الليل أثقل. خطوات خفيفة تعبر السطوح فوق رأسك.',narrEn:'The lanterns that guarded the walls vanished one by one, and the night grew heavier. Light footsteps cross the rooftops above you.',choice:['«سأعيد كل فانوس إلى مكانه الليلة.»','«الظلال لا تخيف من يحمل النور.»'],choiceEn:['"Tonight every lantern returns to its place."','"Shadows do not frighten one who carries light."'],resp:'تهمس هانا وهي تسلّمك حبلها: «لا تدعه يهرب هذه المرة. القرية تثق بعينيك.»',respEn:'Hana whispers, handing you her rope: "Do not let him escape this time. The village trusts your eyes."'},
 3:{place:'🎋 غابة البامبو — فجر ضبابي',placeEn:'🎋 Bamboo Forest — misty dawn',narr:'الضباب يبتلع الطريق، وعواء بعيد يهزّ سيقان البامبو. الذئب لا يطارد فريسة... إنه يحرس شيئًا.',narrEn:'Mist swallows the path and a distant howl shakes the bamboo. The wolf is not hunting prey... it is guarding something.',choice:['«سأحرّر الذئب، لا أن أقتله.»','«أرني ما تحرسه يا ذئب الظلال.»'],choiceEn:['"I will free the wolf, not kill it."','"Show me what you guard, Shadow Wolf."'],resp:'تخفض هانا قوسها ببطء: «قلبك يرى ما لا تراه العيون. كن حذرًا.»',respEn:'Hana slowly lowers her bow: "Your heart sees what eyes cannot. Be careful."'},
 4:{place:'🌊 خليج القمر — سفينة القراصنة',placeEn:'🌊 Moon Bay — the pirate ship',narr:'أشرعة سوداء تتمايل فوق ماء هادئ، وصناديق مختومة بشعار عشيرة الظلال تُحمَل إلى العنبر. إن أبحرت السفينة، ضاعت الشظايا.',narrEn:'Black sails sway over calm water as crates sealed with the Shadow Clan mark are loaded below deck. If the ship sails, the shards are lost.',choice:['«سأصعد وحدي، وأغرق مخططهم.»','«البحر شاهد: لن تبحر هذه السفينة.»'],choiceEn:['"I board alone, and sink their plan."','"The sea is my witness: this ship will not sail."'],resp:'يضرب كايتو صدره بقبضته: «دوريتنا تغطي الشاطئ. السفينة لك يا بطل.»',respEn:'Kaito thumps his chest: "Our patrol covers the shore. The ship is yours, hero."'},
 5:{place:'📚 برج المكتبة — منتصف الليل',placeEn:'📚 Library Tower — midnight',narr:'رسالة سوداء بلا توقيع، وساعة تقترب من منتصف الليل. حياة الحكيم رينجي معلّقة بين ظلٍّ واحد وخطوة واحدة.',narrEn:'An unsigned black letter, and a clock nearing midnight. Elder Renji\'s life hangs between one shadow and one step.',choice:['«لن يمرّ من خلالي.»','«الليلة أنا جدار القرية.»'],choiceEn:['"He will not pass through me."','"Tonight, I am the village wall."'],resp:'تطفئ ساكي المصباح وتهمس: «احمِ معلّمنا... واحمِ نفسك أيضًا.»',respEn:'Saki dims the lamp and whispers: "Protect our teacher... and protect yourself too."'},
 6:{place:'⛩️ البوابة القديمة — قلب القمر',placeEn:'⛩️ The Old Gate — the Moon Heart',narr:'خلف البوابة الحجرية ينبض قلب القمر، نور القرية منذ مئة عام. إن انطفأ، غرقت القرية في ظلام لا ينتهي.',narrEn:'Behind the stone gate beats the Moon Heart, the village light for a hundred years. If it dies, the village drowns in endless dark.',choice:['«نور القرية أمانة في عنقي.»','«لن يطفئ أحد قلب القمر وأنا حي.»'],choiceEn:['"The village light is a trust on my shoulders."','"No one extinguishes the Moon Heart while I live."'],resp:'تفتح ساكي سجل الحراس بيد ترتجف: «اسمك سيُكتب هنا إن عدت منتصرًا.»',respEn:'Saki opens the guardian records with a trembling hand: "Your name will be written here if you return victorious."'},
 7:{place:'🛒 سوق القرية — عاصفة تقترب',placeEn:'🛒 Village Market — a storm approaches',narr:'أكشاك السوق تفرغ بسرعة، والريح تحمل رائحة مطر وحديد. قائدة العاصفة السوداء تجمع الشظايا أمام أعين الناس.',narrEn:'Market stalls empty fast; the wind carries rain and iron. The Black Storm captain gathers shards before everyone\'s eyes.',choice:['«سأواجهها بعيدًا عن الناس.»','«العاصفة تنتهي هنا.»'],choiceEn:['"I will face her away from the people."','"The storm ends here."'],resp:'يُخلي كايتو السوق ويومئ لك: «الناس بأمان. أرِها من يحمي هذه القرية.»',respEn:'Kaito clears the market and nods: "The people are safe. Show her who protects this village."'},
 8:{place:'🪨 العرش الحجري — بوابة الجبل',placeEn:'🪨 Stone Throne — the mountain gate',narr:'كل خطوة نحو البوابة تهزّ الأرض تحت قدميك. الأوني لا يعرف الخوف، لكنه يعرف شيئًا واحدًا: لا أحد يعبر.',narrEn:'Every step toward the gate shakes the earth beneath you. The oni knows no fear, but it knows one thing: no one passes.',choice:['«الحجم لا يصنع الأسطورة.»','«سأعبر، ولو اهتزّ الجبل.»'],choiceEn:['"Size does not make a legend."','"I will pass, even if the mountain shakes."'],resp:'تضع يونا الجرعة في يدك وتشدّ عليها: «عُد إليّ سالمًا. هذا أمر المعالجة.»',respEn:'Yuna presses the potion into your hand: "Come back to me safe. That is a healer\'s order."'},
 9:{place:'🐉 قمة الجبل — تنين القمر',placeEn:'🐉 Mountain Peak — the Moon Dragon',narr:'الغيوم تنشقّ عن جناحين يغطيان القمر. التنين الأسطوري يستيقظ غاضبًا، وختم الظلام يشتعل على قلبه.',narrEn:'Clouds split around wings that cover the moon. The legendary dragon wakes in rage, the shadow seal burning on its heart.',choice:['«سأكسر الختم عن قلبك يا صديقي القديم.»','«لن أقاتل أسطورة... سأحرّرها.»'],choiceEn:['"I will break the seal on your heart, old friend."','"I will not fight a legend... I will free it."'],resp:'تهمس يونا والريح تعصف: «التنين يسمع القلوب لا السيوف. تذكّر ذلك.»',respEn:'Yuna whispers against the wind: "The dragon hears hearts, not swords. Remember that."'},
 10:{place:'👑 عرش الظلال — المواجهة الأخيرة',placeEn:'👑 Shadow Throne — the final confrontation',narr:'كل الطرق التي مشيتها، وكل من حمَيتَهم، يقفون خلفك الآن بصمت. زاروث ينتظر... وكان يومًا واحدًا منكم.',narrEn:'Every road you walked and everyone you protected now stands silently behind you. Zaroth waits... and he was once one of you.',choice:['«جئت أعيدك إلى النور، لا أن أدفنك في الظلام.»','«من أجل القرية، ومن أجلك أيضًا.»'],choiceEn:['"I came to return you to the light, not bury you in darkness."','"For the village — and for you too."'],resp:'صوت الحكيم رينجي يصلك كأنه بجانبك: «أنت لم تعد تلميذي... أنت أسطورة القرية.»',respEn:'Elder Renji\'s voice reaches you as if beside you: "You are no longer my student... you are the village legend."'},
};
const STORY_OUTROS_EN = {
 1:'The bandits fled, leaving a map marked with a black lantern. Who is paying them?',
 2:'The thief fell and confessed: the Shadow Clan is gathering the Moon Heart shards. The plot is becoming clear.',
 3:'The wolf broke free of the seal for a moment, then vanished. On its collar: the smell of sea salt... and a pirate ship\'s name.',
 4:'The crates sank, but the captain whispered: "The assassin comes to your village tonight."',
 5:'The assassin vanished in smoke, leaving a dagger engraved: "The Old Gate."',
 6:'The guard fell, but the gate had been opened from inside. The traitor knows the village well.',
 7:'Before falling, the captain whispered: "The legendary dragon has awakened beneath the mountain."',
 8:'The throne door shattered, and from the mountain depths came a dragon roar that shook the sky.',
 9:'The dragon calmed and bowed to you in respect. Behind it, Zaroth\'s throne finally appeared.',
 10:'The shadow seal shattered and the Moon Heart returned to the village. Your name became a new legend in Moonlight Village.',
};

// ---------- i18n ----------
let lang = localStorage.getItem('shinobi-lang') || 'ar';
const T = {
  settings: ['الإعدادات', 'Settings'], musicVol: ['حجم الموسيقى', 'Music volume'], sfxVol: ['حجم المؤثرات', 'SFX volume'],
  mute: ['كتم الصوت', 'Mute'], close: ['إغلاق', 'Close'], village: ['قرية ضوء القمر 🌙', 'Moonlight Village 🌙'],
  homeSub: ['اصنع النينجا الخاص بك، اختر رفيقين لفريقك، ثم تحدَّ صديقك أو قاتلا معًا!', 'Create your ninja, pick 2 companions, then challenge a friend or fight together!'],
  ninjaName: ['اسم النينجا', 'Ninja name'], gender: ['الجنس', 'Gender'], male: ['ذكر', 'Male'], female: ['أنثى', 'Female'],
  element: ['العنصر', 'Element'], outfit: ['لون الزي', 'Outfit color'], teamTitle: ['👥 فريق الأونلاين/الأرينا: اختر رفيقين (اختياري في الفردي)', '👥 Online/arena team: pick 2 companions (optional in solo)'],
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
  combined: ['مشترك', 'Combined'], support: ['دعم', 'Support'], run: ['هروب', 'Run'], skip: ['تخطي', 'Skip'], charge: ['شحن', 'Charge'], heal: ['علاج', 'Heal'], shield: ['درع', 'Shield'], summon: ['استدعاء', 'Summon'],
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
  soloSub: ['حرية كاملة: اختر أي مهمة وعدو وصعوبة وعنصر ومهارات. الأساس 1 ضد 1 وحدك، والرفيق اختياري ومطفأ افتراضيًا.', 'Full freedom: choose any mission, enemy, difficulty, element and skills. Default is 1v1 alone; companion is optional and off by default.'],
  onlineTitle: ['🌐 الأونلاين مع الأصدقاء (اختياري)', '🌐 Online with friends (optional)'],
  soloStage: ['مهمة فردية', 'Solo mission'], locked: ['مقفلة', 'Locked'], lobbySolo:['القصة والمغامرة','Story & Adventure'], lobbySoloSub:['العب وحدك ضد الوحوش — الأساس','Play alone vs monsters — main mode'],
  lobbyOnline:['الأونلاين مع الأصدقاء','Online with Friends'], lobbyOnlineSub:['اختياري — ادعُ صديقك','Optional — invite a friend'],
  lobbyArena:['الأرينا','Arena'], lobbyArenaSub:['فريق ضد فريق','Team vs team'], lobbyShop:['المتجر','Shop'], lobbyShopSub:['معدات وأدوات','Gear and items'],
  lobbySkills:['الأكاديمية والمهارات','Academy & Skills'], lobbySkillsSub:['شجرة المهارات','Skill tree'], lobbyTeam:['الفريق','Team'], lobbyTeamSub:['اختر رفيقين','Pick 2 companions'],
  lobbyQuests:['المهام والعالم','Quests & World'], lobbyQuestsSub:['مناطق ومهام يومية','Regions and daily quests'], lobbySettingsSub:['الصوت واللغة والجودة','Sound, language, quality'],
  weekendEvent:['حدث نهاية الأسبوع: خبرة ×2 • ذهب ×2','Weekend Event: Double EXP • Double Gold'],
  lobbyHq:['المقر والأكواد','Headquarters & Codes'], lobbyHqSub:['أكواد مكافآت ومعدات واستدعاء','Redeem codes, gear & summons'],
  lobbyMissions:['غرفة المهام','Mission Room'], lobbySummons:['حديقة الحيوانات','Pet Garden'], lobbySummonsSub:['مخلوقات تقاتل معك','Creatures that fight with you'],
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
  buildPickers(); renderPreview(); renderProfileChip(); renderSolo(); renderStory(); renderPetGarden(); renderTraining(); renderProfile(); renderMissionRoom(); applyProgressionLocks();
  if (state) render();
}

// ---------- profile ----------
const profile = Object.assign(
  { name: '', gender: 'male', element: 'fire', color: COLORS[0], xp: 0, gold: 0, wins: 0, team: ['kaito', 'yuna'], rewarded: [], soloStage: 1, storyChapter: 1, storyCompleted: [], pendingStory: null, petXp: 0, soloPet: false, tutorialDone: false, tutorialStep: 0, elementPoints: { fire: 0, water: 0, lightning: 0, earth: 0, wind: 0 }, soloMission: 'scout', soloDifficulty: 'normal', soloCompanion: false, soloCompanionId: 'kaito', loadout: [], trainingStage: 0 },
  JSON.parse(localStorage.getItem('ninja-online-profile') || '{}')
);
if (!Array.isArray(profile.team) || profile.team.length !== 2) profile.team = ['kaito', 'yuna'];
if (!Array.isArray(profile.rewarded)) profile.rewarded = [];
if (!Array.isArray(profile.loadout)) profile.loadout = [];
if (!SOLO_MISSIONS.some(m => m.id === profile.soloMission)) profile.soloMission = 'scout';
if (!['easy','normal','hard'].includes(profile.soloDifficulty)) profile.soloDifficulty = 'normal';
profile.soloCompanion = !!profile.soloCompanion;
if (!profile.tutorialDone && (profile.level >= 3 || profile.wins > 0 || (profile.storyCompleted && profile.storyCompleted.length) || (profile.soloStage || 1) > 1)) profile.tutorialDone = true; // grandfather existing players
if (!Array.isArray(profile.storyCompleted)) profile.storyCompleted = [];
profile.trainingStage = profile.tutorialDone ? 2 : Math.min(2, Math.max(0, profile.trainingStage || 0));
profile.storyChapter = Math.min(11, Math.max(1, profile.storyChapter || 1));
profile.petXp = Math.max(0, profile.petXp || 0);
profile.elementPoints = Object.assign({ fire: 0, water: 0, lightning: 0, earth: 0, wind: 0 }, profile.elementPoints || {}); profile.soloPet = !!profile.soloPet;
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
  const lc = $('#lobbyChar'); if (lc) lc.src = CUT[profile.gender === 'female' ? 'female' : 'male']; const la = $('#lobbyAvatar'); if (la) la.src = CUT[profile.gender === 'female' ? 'female' : 'male'];
  const wb = $('#eventBannerText'); if (wb) { const d = new Date().getDay(); wb.textContent = (d === 5 || d === 6 || d === 0) ? t('weekendEvent') + ' • MOONLIGHT2026 🎁' : t('festivalBanner'); }
  const tm = $('#townMap'); if (tm) { const fest = localStorage.getItem('shinobi-festival') !== '0'; tm.classList.toggle('festival', fest); let deco = $('#festivalDeco'); if (!deco) { deco = document.createElement('div'); deco.id = 'festivalDeco'; deco.innerHTML = '🏮 🎏 🏮 🎏 🏮'; tm.appendChild(deco); const rail = document.createElement('div'); rail.id = 'sideRail'; rail.innerHTML = `<button data-rail="events" title="Events">🎉</button><button data-rail="hq" title="Redeem">🎁</button><button data-rail="hunting" title="Hunting">🏹</button><button data-rail="festival" title="Festival">${fest ? '🏮' : '🌙'}</button>`; tm.appendChild(rail); rail.querySelectorAll('[data-rail]').forEach(b => b.onclick = () => { const k = b.dataset.rail; if (k === 'festival') { localStorage.setItem('shinobi-festival', fest ? '0' : '1'); renderProfileChip(); } else if (k === 'hunting') { missionRoomTab = 'hunting'; renderMissionRoom(); $('#missionRoom').scrollIntoView({ behavior: 'smooth' }); } else if (window.MetaUI) MetaUI.open(k); }); } deco.classList.toggle('hidden', !fest); }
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
  // --- traditional Japanese instruments (synthesized, no voices) ---
  shamisen(freq, when, vol) { // plucked 3-string lute: bright attack, fast decay, pick noise
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const g = this.ctx.createGain(); g.connect(this.musicGain);
    g.gain.setValueAtTime(vol || 0.22, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
    [1, 2, 3.01].forEach((mul, i) => {
      const o = this.ctx.createOscillator(); o.type = i === 0 ? 'triangle' : 'square';
      o.frequency.setValueAtTime(freq * mul, t0);
      o.frequency.exponentialRampToValueAtTime(freq * mul * 0.995, t0 + 0.4);
      const og = this.ctx.createGain(); og.gain.value = [1, 0.32, 0.12][i];
      o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + 0.45);
    });
    this.noiseAt(0.035, 0.1, 4200, 'music', when || 0);
  },
  taiko(when, vol, deep) { // big drum: deep sine drop + skin noise
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(deep ? 118 : 152, t0);
    o.frequency.exponentialRampToValueAtTime(deep ? 44 : 58, t0 + 0.34);
    g.gain.setValueAtTime(vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
    o.connect(g); g.connect(this.musicGain); o.start(t0); o.stop(t0 + 0.46);
    this.noiseAt(0.09, 0.16, deep ? 320 : 520, 'music', when || 0);
  },
  shakuhachi(freq, dur, when, vol) { // bamboo flute: breathy sine + vibrato + air
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 0.985, t0);
    o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.18);
    const vib = this.ctx.createOscillator(), vibG = this.ctx.createGain();
    vib.frequency.value = 5.2; vibG.gain.value = freq * 0.006;
    vib.connect(vibG); vibG.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.13, t0 + 0.16);
    g.gain.setValueAtTime(vol || 0.13, t0 + Math.max(0.17, dur - 0.22));
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.musicGain);
    o.start(t0); o.stop(t0 + dur + 0.05); vib.start(t0 + 0.2); vib.stop(t0 + dur + 0.05);
    this.noiseAt(Math.min(dur, 0.7), 0.028, 2600, 'music', when || 0);
  },
  noiseAt(dur, vol, freq, bus, when) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900; f.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(bus === 'music' ? this.musicGain : this.sfxGain);
    src.start(t0);
  },
  sfx(kind, element) {
    if (this.muted) return;
    if (kind === 'tap') this.shamisen(587.33, 0, 0.1);
    else if (kind === 'error') { this.tone(196, 0.18, 'square', 0.12, 0, 147); }
    else if (kind === 'seal') { this.noise(0.07, 0.18, 3400); this.tone(1174.66, 0.07, 'triangle', 0.07); }
    else if (kind === 'slash' || kind === 'whoosh') { this.noise(0.18, 0.32, 2600); this.tone(980, 0.15, 'sawtooth', 0.05, 0, 240); }
    else if (kind === 'punch') { this.noise(0.12, 0.4, 420); this.tone(150, 0.16, 'sine', 0.38, 0, 58); }
    else if (kind === 'kick') { this.noise(0.16, 0.42, 300); this.tone(110, 0.22, 'sine', 0.42, 0, 44); }
    else if (kind === 'launch') {
      if (element === 'fire') { this.noise(0.5, 0.34, 620); this.tone(180, 0.5, 'sawtooth', 0.1, 0, 720); }
      else if (element === 'water') { this.noise(0.5, 0.3, 1400); this.tone(420, 0.5, 'sine', 0.14, 0, 180); }
      else if (element === 'lightning') { this.noise(0.34, 0.36, 5200); this.tone(1560, 0.3, 'square', 0.06, 0, 320); }
      else if (element === 'earth') { this.noise(0.45, 0.36, 260); this.tone(90, 0.45, 'sine', 0.3, 0, 48); }
      else { this.noise(0.45, 0.3, 3000); this.tone(660, 0.45, 'triangle', 0.1, 0, 1320); }
    }
    else if (kind === 'explode') { this.noise(0.55, 0.5, 240); this.tone(96, 0.55, 'sine', 0.5, 0, 36); this.taiko(0, 0.35, true); }
    else if (kind === 'skill') { this.tone(220, 0.4, 'sawtooth', 0.1, 0, 880); this.noise(0.35, 0.22, 700); }
    else if (kind === 'ultimate') { this.taiko(0, 0.55, true); this.tone(110, 0.9, 'sawtooth', 0.14, 0, 1320); this.noise(0.7, 0.32, 500); }
    else if (kind === 'hit') { this.noise(0.2, 0.38, 300); this.tone(120, 0.22, 'sine', 0.34, 0, 55); }
    else if (kind === 'charge') { this.tone(110, 0.9, 'sawtooth', 0.1, 0, 660); this.tone(55, 0.9, 'sine', 0.22, 0, 220); this.shakuhachi(587.33, 0.9, 0, 0.08); }
    else if (kind === 'potion' || kind === 'heal') { this.shakuhachi(659.25, 0.35, 0, 0.12); this.shakuhachi(880, 0.45, 0.16, 0.12); }
    else if (kind === 'defend') this.taiko(0, 0.22, false);
    else if (kind === 'seal-success') [880, 1174.66, 1567.98].forEach((f, i) => this.shamisen(f, i * 0.09, 0.2));
    else if (kind === 'seal-fail') { this.tone(220, 0.35, 'square', 0.14, 0, 110); this.noise(0.2, 0.2, 500); }
    else if (kind === 'boss-warn') { this.taiko(0, 0.6, true); this.taiko(0.28, 0.6, true); this.tone(98, 0.8, 'sawtooth', 0.16, 0, 65); }
    else if (kind === 'boss-phase') { this.taiko(0, 0.55, true); this.tone(146.83, 0.7, 'sawtooth', 0.13, 0, 587.33); }
    else if (kind === 'collect') [659.25, 880, 1318.5].forEach((f, i) => this.shamisen(f, i * 0.08, 0.18));
    else if (kind === 'win') [293.66, 440, 587.33, 880].forEach((f, i) => { this.shamisen(f, i * 0.16, 0.24); if (i === 3) this.taiko(i * 0.16, 0.4, true); });
    else if (kind === 'lose') [440, 392, 311.13, 293.66].forEach((f, i) => this.shakuhachi(f, 0.5, i * 0.22, 0.13));
  },
  music(mode) {
    if (this.mode === mode) return;
    this.mode = mode; this.step = 0;
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (!mode) return;
    // Miyako-bushi (in) scale on D: D Eb G A Bb — classic Japanese minor colour.
    const IN = [293.66, 311.13, 392.00, 440.00, 466.16, 587.33, 622.25, 783.99, 880.00];
    // Lobby: calm shamisen phrases + long shakuhachi lines + soft taiko heartbeat.
    const lobbyShamisen = [0,-1,2,-1,3,-1,2,1, 0,-1,-1,4,-1,3,2,-1, 5,-1,4,3,2,-1,1,-1, 0,-1,2,3,-1,-1,-1,-1];
    const lobbyFlute = { 0: 5, 16: 4, 24: 3 };
    // Battle: driving taiko pattern + fast shamisen ostinato + shakuhachi stabs.
    const battleShamisen = [0,0,2,0, 3,2,1,0, 0,0,2,4, 3,2,1,-1, 5,4,3,2, 3,2,1,0, 2,3,4,3, 2,1,0,-1];
    const taikoPattern = [2,0,1,0, 2,0,1,1, 2,0,1,0, 2,2,1,0]; // 2=deep don, 1=ka rim
    const tick = () => {
      if (this.muted || !this.ctx) return;
      const s = this.step++;
      if (mode === 'lobby') {
        const note = lobbyShamisen[s % lobbyShamisen.length];
        if (note >= 0) this.shamisen(IN[note], 0, 0.2);
        const fluteNote = lobbyFlute[s % 32];
        if (fluteNote != null) this.shakuhachi(IN[fluteNote], 2.6, 0, 0.11);
        if (s % 16 === 0) this.taiko(0, 0.3, true);
        if (s % 16 === 10) this.taiko(0, 0.14, false);
      } else {
        const drum = taikoPattern[s % taikoPattern.length];
        if (drum === 2) this.taiko(0, 0.52, true);
        else if (drum === 1) this.taiko(0, 0.3, false);
        const note = battleShamisen[s % battleShamisen.length];
        if (note >= 0) this.shamisen(IN[note] * (s % 32 >= 16 ? 2 : 1), 0, 0.19);
        if (s % 16 === 14) this.shakuhachi(IN[7], 0.55, 0, 0.1);
        if (mode === 'boss' && s % 8 === 4) this.taiko(0, 0.62, true);
        if (s % 32 === 30) this.shakuhachi(IN[5], 0.8, 0, 0.11);
      }
    };
    this.musicTimer = setInterval(tick, mode === 'lobby' ? 330 : mode === 'boss' ? 132 : 168);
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
let autoBattle = localStorage.getItem('shinobi-auto') === '1', autoTimer = null;
let lastEventSeq = 0, eventQueue = [], animating = false;
let connectStartedAt = 0, loadingTimer = null;
function setLoading(on, status) {
  const ov = $('#loadingOverlay'); if (!ov) return;
  ov.classList.toggle('hidden', !on);
  if (status) $('#loadingStatus').textContent = status;
  if (!on) { clearInterval(loadingTimer); loadingTimer = null; return; }
  connectStartedAt = Date.now();
  const retry = $('#loadingRetry'); if (retry) retry.classList.add('hidden');
  clearInterval(loadingTimer);
  loadingTimer = setInterval(() => {
    const sec = Math.round((Date.now() - connectStartedAt) / 1000);
    const el = $('#loadingElapsed'); if (el) el.textContent = sec + 's';
    if (sec >= 4) $('#loadingStatus').textContent = lang === 'ar' ? '⏳ الخادم المجاني نائم ويستيقظ الآن — قد يستغرق حتى دقيقة. لا تغلق الصفحة.' : '⏳ The free server is waking up — this can take up to a minute. Keep this page open.';
    if (sec >= 15 && retry) retry.classList.remove('hidden');
  }, 500);
}
function connect() {
  return new Promise((resolve, reject) => {
    if (ws && ws.readyState === 1) return resolve();
    setLoading(true, lang === 'ar' ? '🔌 جارٍ الاتصال بالخادم...' : '🔌 Connecting to server...');
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const sock = new WebSocket(`${proto}://${location.host}`);
    ws = sock;
    let settled = false;
    const fail = () => { if (settled) return; settled = true; setLoading(false); reject(new Error(lang === 'ar' ? 'تعذّر الاتصال بالخادم — جرّب مرة أخرى' : 'Could not connect to server — please retry')); };
    sock.onopen = () => { const db = $('#disconnectBanner'); if (db) db.classList.add('hidden'); if (settled) return; settled = true; setLoading(false); resolve(); };
    sock.onerror = fail;
    sock.onmessage = ev => onMessage(JSON.parse(ev.data));
    sock.onclose = () => { if (!settled) return fail(); if (ws === sock) { const db = $('#disconnectBanner'); if (db) db.classList.remove('hidden'); toast(lang === 'ar' ? '📴 انقطع الاتصال، جارٍ محاولة العودة...' : '📴 Disconnected, reconnecting...'); setTimeout(tryReconnect, 1500); } };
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
  if (String(msg.type || '').startsWith('world_') && window.ShinobiWorld && ShinobiWorld.onMessage(msg)) return;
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
  return f ? f.side : (state && (state.mode === 'coop' || state.mode === 'solo' || state.mode === 'team') ? 'players' : null);
}
function playerPayload() {
  profile.name = $('#nameInput').value.trim() || 'نينجا';
  saveProfile();
  return { name: profile.name, gender: profile.gender, element: profile.element, color: profile.color, level: profile.level, team: profile.team, loadout: profile.loadout, soloCompanion: !!profile.soloCompanion, soloCompanionId: profile.soloCompanionId || profile.team[0], elementPoints: profile.elementPoints, petEnabled: !!profile.soloPet && profile.level >= 5, petLevel: petLevelOf(profile.petXp) };
}

// ---------- screens ----------
function show(id) { ['splash', 'home', 'room', 'battle', 'skills', 'meta', 'world'].forEach(s => { const el = $('#screen-' + s); if (el) el.classList.toggle('hidden', s !== id); }); document.body.classList.toggle('on-splash', id === 'splash'); document.body.classList.toggle('in-battle', id === 'battle'); document.body.classList.toggle('in-lobby', id === 'home'); }
function toast(text) {
  const el = $('#toast'); el.textContent = text; el.classList.remove('hidden');
  clearTimeout(el._h); el._h = setTimeout(() => el.classList.add('hidden'), 3200);
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function render() {
  if (!state) { if ($('#screen-splash').classList.contains('hidden')) show('home'); AudioFX.music('lobby'); return; }
  if (state.phase === 'lobby') { show('room'); AudioFX.music('lobby'); renderRoom(); }
  else { show('battle'); AudioFX.music(state.phase === 'battle' ? ((state.fighters || []).some(f => f.isBoss && f.alive) ? 'boss' : 'battle') : 'lobby'); renderBattle(); }
  if (state.phase === 'finished' && state.battleId && !profile.rewarded.includes(state.battleId)) {
    profile.rewarded.push(state.battleId);
    const won = (state.mode === 'coop' || state.mode === 'solo' || state.mode === 'team') ? state.winner === 'players' : state.winner === myId;
    if (state.rewards && !(window.MetaUI && MetaUI.account)) {
      const full = won || state.mode === 'coop' || state.mode === 'solo' || state.mode === 'team';
      profile.xp += full ? state.rewards.xp : Math.floor(state.rewards.xp / 3);
      profile.gold += full ? state.rewards.gold : Math.floor(state.rewards.gold / 3);
    }
    if (won) { profile.wins += 1; if (state.mode === 'solo') { profile.soloStage = Math.max(profile.soloStage || 1, Math.min(7, (state.stage || 1) + 1)); if (profile.soloPet && profile.level >= 5) profile.petXp += state.difficulty === 'hard' ? 60 : 40; if (profile.pendingStory) { const ch = STORY_CHAPTERS.find(x => x.n === profile.pendingStory); if (ch && !profile.storyCompleted.includes(ch.n)) profile.storyCompleted.push(ch.n); profile.storyChapter = Math.max(profile.storyChapter || 1, Math.min(11, profile.pendingStory + 1)); profile.pendingOutro = profile.pendingStory; profile.pendingStory = null; } } }
    if (state.mode === 'solo' && state.missionId === 'training') { profile.trainingStage = Math.max(profile.trainingStage || 0, 1); }
    if (state.mode === 'solo' && state.missionId === 'teacher') { profile.trainingStage = 2; profile.tutorialDone = true; }
    saveProfile();
    AudioFX.sfx(won ? 'win' : 'lose');
  }
}

function renderRoom() {
  $('#roomTitle').textContent = state.mode === 'coop' ? t('coopRoom') : state.mode === 'team' ? (lang === 'ar' ? '👥 فريق NPC دون أونلاين' : '👥 Offline NPC Team') : t('arenaRoom');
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
  const hpPct = Math.min(100, Math.max(0, Math.round(100 * Math.max(0, f.hp) / Math.max(1, f.maxHp)))); const hpCls = hpPct > 55 ? 'hp-high' : hpPct > 28 ? 'hp-mid' : 'hp-low';
  const chPct = f.maxChakra ? Math.max(0, Math.round(100 * f.chakra / f.maxChakra)) : 0;
  const el = ELEMENTS[f.element] || ELEMENTS.fire;
  const statuses = (f.statuses || []).map(s => `<span title="${lang === 'ar' ? s.name : s.nameEn}">${s.icon}${s.turns}</span>`).join(' ');
  const big = f.kind === 'legendary' ? 1.95 : /Zaroth|wolf|oni|brute|dragon/i.test(f.nameEn || '') ? 1.55 : 1;
  const slots = total <= 1 ? [[10, 14, 1]]
    : total === 2 ? [[4, 20, .88], [20, 12, 1]]
    : total === 3 ? [[0, 21, .86], [15, 12, 1], [28, 22, .86]]
    : [[0, 29, .74], [11, 20, .84], [23, 12, .96], [32, 24, .8], [6, 37, .66], [26, 36, .66]];
  const sl = slots[Math.min(idx, slots.length - 1)];
  const pos = isFoe ? `right:${sl[0]}%` : `left:${sl[0]}%`;
  const initState = f.alive ? 'idle' : 'defeat';
  return `<div class="fighter ${isFoe ? 'enemy' : ''} ${f.isMain ? 'main-fighter' : 'pose-fx'} ${f.alive ? '' : 'dead'} state-${initState} ${state.turnFighterId === f.id ? 'active-turn' : ''}" data-fighter="${f.id}" data-state="${initState}" style="${pos};bottom:${sl[1]}%;--fs:${(sl[2] * big).toFixed(2)};z-index:${10 + Math.round((16 - sl[1]))}">
    <div class="plate">
      <div class="fname">${escapeHtml(fName(f))}${f.id === myId ? ' (' + t('you') + ')' : ''}${f.defending ? ' 🛡️' : ''}${f.chargeBonus ? ' 💪' : ''}${statuses ? ' <span class="status-row">' + statuses + '</span>' : ''}</div>
      <div class="stat-row"><div class="bar hp ${hpCls}"><i style="width:${hpPct}%"></i></div><span class="stat-num">HP ${f.hp}/${f.maxHp}</span></div>
      <div class="stat-row chakra-row"><div class="bar chakra"><i style="width:${chPct}%"></i></div><span class="stat-num">CP ${f.chakra}/${f.maxChakra}</span></div>
    </div>
    <div class="aura" style="background:radial-gradient(circle, ${el.color}cc 0%, ${el.color}44 45%, transparent 70%)"></div>
    <div class="art"><img class="fighter-img" src="${poseFor(f,'idle') || cutFor(f)}" alt="" draggable="false"></div>
    <div class="ground-shadow"></div>
    <div class="turn-ring"></div>
    ${state.turnFighterId === f.id && f.alive ? `<div class="turn-arrow">▼<span>${lang === 'ar' ? 'دوره الآن' : 'ACTING'}</span></div>` : ''}
    <div class="target-marker">🎯<span>${lang === 'ar' ? 'الهدف' : 'TARGET'}</span></div>
  </div>`;
}
function renderBattle() {
  const stageEl = $('#stage'); if (stageEl) stageEl.dataset.arena = state.arena || 'dojo'; const bgEl=$('#arenaBg'); const bgSrc=ARENA_ART[state.arena]||ARENA_ART.dojo; if(bgEl&&bgEl.getAttribute('src')!==bgSrc) bgEl.src=bgSrc;
  const side = mySide();
  const allies = state.fighters.filter(f => f.side === side);
  const foes = state.fighters.filter(f => f.side !== side);
  $('#teamSide').innerHTML = allies.map((f,i)=>fighterHTML(f,i,allies.length,false)).join('');
  $('#enemySide').innerHTML = foes.map((f,i)=>fighterHTML(f,i,foes.length,true)).join('');
  const order = state.turnOrder || [];
  const currentIdx = Math.max(0, order.indexOf(state.turnFighterId));
  const upcoming = order.slice(currentIdx).concat(order.slice(0, currentIdx));
  $('#turnOrderStrip').innerHTML = `<span class="timeline-label">${lang === 'ar' ? '⏱️ التالي' : '⏱️ Next'}</span>` + upcoming.map((id, i) => {
    const f = state.fighters.find(x => x.id === id);
    if (!f) return '';
    return `<span class="turn-chip ${i === 0 ? 'active' : ''} ${f.alive ? '' : 'dead'}" title="${escapeHtml(fName(f))}"><img src="${cutFor(f)}" alt="">${i === 0 ? '▶' : i} ${escapeHtml(fName(f))}</span>`;
  }).join('');

  const boss = foes.find(f => f.isBoss && f.alive);
  const bossBar = $('#bossBar');
  if (bossBar) {
    bossBar.classList.toggle('hidden', !boss);
    if (boss) { const bp = Math.max(0, Math.round(100 * boss.hp / boss.maxHp)); bossBar.innerHTML = `<div class="boss-name">👹 ${escapeHtml(fName(boss))} — ${lang === 'ar' ? 'المرحلة' : 'Phase'} ${boss.bossPhase || 1}/3 ${boss.telegraph ? '⚠️ ' + (lang === 'ar' ? 'هجوم نهائي قادم! دافع!' : 'Final attack incoming! Defend!') : ''}</div><div class="bar hp ${bp > 55 ? 'hp-high' : bp > 28 ? 'hp-mid' : 'hp-low'} boss-hp"><i style="width:${bp}%"></i></div><div class="boss-num">HP ${boss.hp}/${boss.maxHp} (${bp}%)</div>`; }
  }
  const active = state.fighters.find(f => f.id === state.turnFighterId);
  const myTurn = state.phase === 'battle' && state.turnOwnerId === myId;
  $('#turnBanner').textContent = state.phase === 'finished' ? t('battleOver')
    : `${t('round')} ${state.round} • ${myTurn ? '🎯 ' + fName(active) + ' — ' + t('pickMove') : t('waitingTurn') + ' ' + (active ? fName(active) : '...')}`;
  $('#battleLog').innerHTML = (lang === 'en' && state.logEn ? state.logEn : state.log).slice(-3).map(escapeHtml).join('<br>');
  const objEl = $('#battleObjective');
  if (objEl) {
    const foe = foes.find(f => f.alive);
    let obj = '';
    if (state.phase === 'battle' && state.mode === 'solo' && state.missionId === 'training') obj = lang === 'ar' ? '🎯 الهدف: تعلّم خطوة واحدة في كل دور — اتبع التعليمات الصفراء' : '🎯 Objective: learn one step per turn — follow the yellow guide';
    else if (state.phase === 'battle' && state.mode === 'solo' && state.missionId === 'teacher') obj = lang === 'ar' ? '🏫 الهدف: طبّق ما تعلمته ضد المعلم رينجي — لن يؤذيك حقًا' : '🏫 Objective: use what you learned vs Teacher Renji — he will not truly hurt you';
    else if (state.phase === 'battle' && foe) obj = (lang === 'ar' ? '🎯 الهدف: اهزم ' : '🎯 Objective: defeat ') + fName(foe) + (myTurn ? (lang === 'ar' ? ' — اختر حركتك من الأيقونات تحت' : ' — pick your move from the icons below') : '');
    objEl.textContent = obj; objEl.classList.toggle('hidden', !obj);
  }
  $('#battleLog').scrollTop = 1e6;

  if (active) {
    $('#activeChakraLabel').textContent = `🔵 CP ${fName(active)} — ${active.chakra}/${active.maxChakra}`;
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
  renderActions(active, myTurn); renderSealInput(); renderTutorialBanner();
  clearTimeout(autoTimer);
  if (autoBattle && myTurn && state.phase === 'battle' && active) {
    autoTimer = setTimeout(() => {
      if (!autoBattle || !state || state.phase !== 'battle' || state.turnOwnerId !== myId) return;
      const cat2 = (SKILLS || FALLBACK_SKILLS)[active.element];
      const usable = cat2.ninjutsu.filter(s => active.level >= s.level && active.chakra >= s.cost && !((active.cooldowns || {})[s.id] > 0) && (!active.isMain || !myPlayer().loadout.length || myPlayer().loadout.includes(s.id)));
      const foe = state.fighters.filter(f => f.side !== side && f.alive).sort((a, b) => a.hp - b.hp)[0];
      if (!foe) return;
      if (usable.length) send({ type: 'action', actionId: Date.now() + '-' + Math.random().toString(36).slice(2, 8), action: { type: 'ninjutsu', skillId: usable[usable.length - 1].id, targetId: foe.id } });
      else if (active.chakra < 12) send({ type: 'action', actionId: Date.now() + '-' + Math.random().toString(36).slice(2, 8), action: { type: 'charge' } });
      else send({ type: 'action', actionId: Date.now() + '-' + Math.random().toString(36).slice(2, 8), action: { type: 'attack', targetId: foe.id } });
    }, 900);
  }
  const overlay = $('#finishOverlay');
  if (state.phase === 'finished') {
    const won = (state.mode === 'coop' || state.mode === 'solo' || state.mode === 'team') ? state.winner === 'players' : state.winner === myId;
    $('#finishTitle').textContent = state.winner === 'fled' ? (lang === 'ar' ? '🏃 عدت إلى القرية' : '🏃 Returned to village') : won ? t('victory') : t('defeat');
    const fa = $('#finishArt'); if (fa) fa.src = won ? CUT[profile.gender === 'female' ? 'female' : 'male'] : CUT.oni;
    $('#finishRewards').textContent = state.rewards ? `${t('rewards')}: ⭐ ${state.rewards.xp} ${t('xp')} • 🪙 ${state.rewards.gold} ${t('gold')}` : '';
    overlay.classList.remove('hidden');
    document.querySelectorAll('.fighter').forEach(el => { const ff = state.fighters.find(x => x.id === el.dataset.fighter); const onWinSide = (state.mode === 'coop' || state.mode === 'solo' || state.mode === 'team') ? ff && ff.side === 'players' : ff && ff.id === state.winner; setPose(el, ff, ff && ff.alive && onWinSide && state.winner !== 'fled' ? 'victory' : 'defeat'); });
  } else overlay.classList.add('hidden');
}

function skillPicture(icon, element) {
  const el = ELEMENTS[element] || ELEMENTS.fire;
  return `<span class="skill-pic" style="--el:${el.color}"><span class="skill-pic-glyph">${icon}</span><span class="skill-pic-shine"></span></span>`;
}
function skillTip(s, element) {
  if (!s) return '';
  const ar = lang === 'ar';
  const dmg = s.power ? Math.round(s.power * 100) + '%' : '—';
  const eff = s.status ? s.status : (ar ? 'ضرر مباشر' : 'direct damage');
  return `${ar ? s.name : s.nameEn} • ${ar ? 'مستوى' : 'Lv'} ${s.level || 1} • ${ar ? 'قوة' : 'Power'} ${dmg} • CP ${s.cost} • ${ar ? 'تهدئة' : 'Cooldown'} ${s.cooldown || 0} • ${ar ? 'تأثير' : 'Effect'}: ${eff}`;
}
function actBtn(action, icon, label, opts = {}) {
  const dis = opts.disabled ? `aria-disabled="true" data-reason="${escapeHtml(opts.reason || (lang==='ar'?'غير متاح الآن':'Unavailable'))}"` : '';
  const cost = opts.cost != null ? `<span class="cost" title="CP">🔵${opts.cost}</span>` : ''; const cdBadge = opts.cooldown > 0 ? `<span class="cooldown">${lang === 'ar' ? 'انتظر' : 'wait'} ⏳${opts.cooldown}</span>` : '';
  const lockBadge = opts.locked ? `<span class="lock-badge">🔒 Lv${opts.locked}</span>` : '';
  const pic = opts.element ? skillPicture(icon, opts.element) : `<span class="icon">${icon}</span>`;
  return `<button class="act ${opts.cls || ''} ${opts.selected ? 'selected' : ''} ${opts.disabled ? 'is-disabled' : ''}" data-action="${action}" ${opts.skill ? `data-skill="${opts.skill}"` : ''} ${opts.tip ? `data-tip="${escapeHtml(opts.tip)}"` : ''} ${dis} title="${escapeHtml(opts.tip || label)}">
    ${cost}${cdBadge}${lockBadge}${pic}<span class="label">${label}</span></button>`;
}


let sealTimerInt = null, lastSealKey = '';
function renderSealInput() {
  const panel = $('#sealInputPanel'); if (!panel) return;
  const ch = state && state.sealChallenge;
  const mine = ch && ch.ownerId === myId && state.phase === 'battle';
  panel.classList.toggle('hidden', !mine);
  const cluster = $('#actionCluster'); if (cluster) cluster.classList.toggle('hidden', !!mine);
  if (!mine) { clearInterval(sealTimerInt); lastSealKey = ''; return; }
  const ar = lang === 'ar';
  $('#sealInputTitle').textContent = `${ch.icon || '👐'} ${ar ? ch.skillName : ch.skillNameEn} — ${ar ? 'نفّذ الأختام بالترتيب!' : 'Input the seals in order!'} (${ch.progress}/${ch.sequence.length})${ch.errors ? ' ❌' + ch.errors : ''}`;
  $('#sealInputSeq').innerHTML = ch.sequence.map((x, i) => `<span class="seal-chip ${i < ch.progress ? 'lit done' : i === ch.progress ? 'current' : ''}">${sealSVG(x, true)}<span>${SEAL_NAMES[x] ? SEAL_NAMES[x][ar ? 0 : 1] : x}</span></span>`).join('');
  const grid = $('#sealInputGrid');
  const key = ch.id + ':' + ch.progress + ':' + ch.errors;
  if (lastSealKey !== key) {
    lastSealKey = key;
    if (ch.lastResult === 'wrong') { AudioFX.sfx('seal-fail'); panel.classList.remove('seal-wrong'); void panel.offsetWidth; panel.classList.add('seal-wrong'); }
    else if (ch.lastResult === 'correct') AudioFX.sfx('seal');
    const all = state.seals || Object.keys(SEAL_NAMES);
    grid.innerHTML = all.map(x => `<button type="button" class="seal-input-btn ${x === ch.sequence[ch.progress] && (autoBattle || (state.missionId === 'training')) ? 'guide-pulse' : ''}" data-seal="${x}">${sealSVG(x, true)}<span>${SEAL_NAMES[x] ? SEAL_NAMES[x][ar ? 0 : 1] : x}</span></button>`).join('');
    grid.querySelectorAll('[data-seal]').forEach(b => b.onclick = () => { AudioFX.ensure(); send({ type: 'seal_input', challengeId: ch.id, seal: b.dataset.seal }); });
    if (autoBattle) setTimeout(() => { if (state && state.sealChallenge && state.sealChallenge.id === ch.id) send({ type: 'seal_input', challengeId: ch.id, seal: ch.sequence[ch.progress] }); }, 420);
  }
  const fill = $('#sealTimerFill');
  const tick = () => { const left = Math.max(0, ch.deadline - Date.now()); if (fill) { fill.style.width = Math.round(100 * left / ch.durationMs) + '%'; fill.classList.toggle('urgent', left < 2000); } };
  tick(); clearInterval(sealTimerInt); sealTimerInt = setInterval(tick, 120);
}

function renderActions(active, myTurn) {
  const bar = $('#actionBar');
  const sub = $('#subActions');
  if (!active || state.phase !== 'battle' || !myTurn) { bar.innerHTML = ''; sub.classList.add('hidden'); subMenu = null; return; }
  const cat = (SKILLS || FALLBACK_SKILLS)[active.element];
  const me = myPlayer();
  const cd = id => (active.cooldowns || {})[id] || 0;
  const skillDis = s => active.level < s.level || cd(s.id) > 0 || active.chakra < s.cost;
  const skillReason = s => active.level < s.level ? (lang==='ar'?`🔒 تُفتح في المستوى ${s.level}`:`🔒 Unlocks at level ${s.level}`) : cd(s.id) > 0 ? (lang==='ar'?`⏳ انتظر ${cd(s.id)} دور`:`⏳ Wait ${cd(s.id)} turn(s)`) : active.chakra < s.cost ? (lang==='ar'?`🔵 شاكرا غير كافية: تحتاج ${s.cost} وعندك ${active.chakra} — اشحن أولًا`:`🔵 Not enough chakra: need ${s.cost}, have ${active.chakra} — charge first`) : '';
  const companionsAlive = state.fighters.filter(f => f.ownerId === myId && !f.isMain && f.alive).length;

  const core = [
    actBtn('attack', '🗡️', t('attack'), { cls: 'core' }),
    actBtn('charge', '💙', t('charge'), { cls: 'core' }),
    (state.mode === 'solo' || state.mode === 'team') ? actBtn('flee', '🏃', t('run'), { cls: 'core run' }) : '',
    actBtn('skip', '⏭️', t('skip'), { cls: 'core' }),
  ].join('');
  bar.innerHTML = core + [
    actBtn('ninjutsu-menu', ELEMENTS[active.element].icon, t('ninjutsu'), { selected: subMenu === 'ninjutsu', element: active.element }),
    actBtn('taijutsu', cat.taijutsu.icon || '👊', t('taijutsu'), { cost: cat.taijutsu.cost, cooldown: cd(cat.taijutsu.id), disabled: skillDis(cat.taijutsu), reason: skillReason(cat.taijutsu), locked: active.level < cat.taijutsu.level ? cat.taijutsu.level : 0, element: active.element, tip: skillTip(cat.taijutsu, active.element) }),
    actBtn('genjutsu', cat.genjutsu.icon || '👁️', t('genjutsu'), { cost: cat.genjutsu.cost, cooldown: cd(cat.genjutsu.id), disabled: skillDis(cat.genjutsu), reason: skillReason(cat.genjutsu), locked: active.level < cat.genjutsu.level ? cat.genjutsu.level : 0, element: active.element, tip: skillTip(cat.genjutsu, active.element) }),
    actBtn('defend', '🛡️', t('defend')),
    actBtn('item', '🧪', t('items') + ' ' + active.potions, { disabled: active.potions <= 0, reason: lang==='ar'?'🧪 لا جرعات متبقية':'🧪 No potions left' }),
    actBtn('ultimate', cat.ultimate.icon, t('ultimate'), { cls: 'ultimate', cost: cat.ultimate.cost, cooldown: cd(cat.ultimate.id), disabled: skillDis(cat.ultimate), reason: skillReason(cat.ultimate), locked: active.level < cat.ultimate.level ? cat.ultimate.level : 0, element: active.element, tip: skillTip(cat.ultimate, active.element) }),
    companionsAlive >= 2 ? actBtn('combined', '🌟', t('combined'), { cls: 'combined', cost: 30, disabled: !active.isMain || (me.combinedCooldown || 0) > 0 || active.chakra < 30, reason: !active.isMain ? (lang==='ar'?'🌟 يقوده النينجا الرئيسي فقط':'🌟 Main ninja only') : (me.combinedCooldown||0)>0 ? (lang==='ar'?'⏳ الهجوم المشترك في تهدئة':'⏳ Combined attack on cooldown') : (lang==='ar'?'🔵 يحتاج 30 شاكرا':'🔵 Needs 30 chakra') }) : '',
    active.role === 'support' ? actBtn('support-menu', '💚', t('support'), { cost: 16, disabled: active.chakra < 16, reason: lang==='ar'?'🔵 الدعم يحتاج 16 شاكرا':'🔵 Support needs 16 chakra', selected: subMenu === 'support' }) : '',
    active.isMain && me.summon ? actBtn('summon', '🐉', t('summon'), { cls: 'summon', disabled: me.summonUsed, reason: lang==='ar'?'🐉 استُخدم الاستدعاء في هذه المعركة':'🐉 Summon already used this battle' }) : '',
  ].join('');

  if (subMenu === 'ninjutsu') {
    const loadout = active.isMain && me.loadout && me.loadout.length ? me.loadout : null;
    sub.innerHTML = cat.ninjutsu.filter(s => !loadout || loadout.includes(s.id)).map(s =>
      actBtn('ninjutsu', s.icon, lang === 'ar' ? s.name : s.nameEn, { skill: s.id, cost: s.cost, cooldown: cd(s.id), disabled: skillDis(s), reason: skillReason(s), locked: active.level < s.level ? s.level : 0, element: active.element, tip: skillTip(s, active.element) })).join('');
    sub.classList.remove('hidden');
  } else if (subMenu === 'support') {
    sub.innerHTML =
      actBtn('support-heal', '💚', t('heal')) + actBtn('support-shield', '🛡️', t('shield'));
    sub.classList.remove('hidden');
  } else sub.classList.add('hidden');

  bar.insertAdjacentHTML('beforeend', `<button class="act core ${autoBattle ? 'selected' : ''}" id="autoBtn" title="${lang === 'ar' ? 'قتال تلقائي' : 'Auto battle'}"><span class="icon">🤖</span><span class="label">${lang === 'ar' ? 'تلقائي' : 'Auto'}${autoBattle ? ' ✅' : ''}</span></button>`);
  const autoBtn = $('#autoBtn');
  if (autoBtn) autoBtn.onclick = () => { autoBattle = !autoBattle; localStorage.setItem('shinobi-auto', autoBattle ? '1' : '0'); AudioFX.sfx('tap'); renderBattle(); };
  if (state.mode === 'solo' && state.missionId === 'training' && !profile.tutorialDone) {
    const need = (TUTORIAL_STEPS[Math.min(profile.tutorialStep || 0, TUTORIAL_STEPS.length - 1)] || [])[0];
    const map = { attack: 'attack', charge: 'charge', ninjutsu: 'ninjutsu-menu', defend: 'defend', flee: 'flee' };
    document.querySelectorAll('#actionBar .act').forEach(b => { if (b.dataset.action === map[need]) b.classList.add('guide-pulse'); });
  }
  document.querySelectorAll('#actionBar .act, #subActions .act').forEach(btn => {
    if (btn.dataset.tip) { // long-press / hover tooltip
      let pressTimer = null, longPressed = false;
      const showTip = () => { longPressed = true; toast('ℹ️ ' + btn.dataset.tip); };
      btn.addEventListener('pointerdown', () => { longPressed = false; pressTimer = setTimeout(showTip, 450); });
      ['pointerup','pointerleave','pointercancel'].forEach(e => btn.addEventListener(e, () => clearTimeout(pressTimer)));
      btn.addEventListener('contextmenu', e => { e.preventDefault(); showTip(); });
      btn._longPressed = () => longPressed;
    }
    btn.onclick = () => {
      if (btn._longPressed && btn._longPressed()) return;
      if (btn.classList.contains('is-disabled')) { toast(btn.dataset.reason || (lang==='ar'?'غير متاح الآن':'Unavailable')); AudioFX.sfx('error'); return; }
      if (window._actionLock && Date.now() - window._actionLock < 1300) return;
      AudioFX.ensure();
      const a = btn.dataset.action;
      if (a === 'ninjutsu-menu') { subMenu = subMenu === 'ninjutsu' ? null : 'ninjutsu'; AudioFX.sfx('tap'); renderBattle(); return; }
      if (a === 'support-menu') { subMenu = subMenu === 'support' ? null : 'support'; AudioFX.sfx('tap'); renderBattle(); return; }
      const action = { type: a };
      if (btn.dataset.skill) action.skillId = btn.dataset.skill;
      if (a === 'support-heal') { action.type = 'support'; action.mode = 'heal'; action.targetId = selectedAlly || active.id; }
      else if (a === 'support-shield') { action.type = 'support'; action.mode = 'shield'; action.targetId = selectedAlly || active.id; }
      else if (selectedTarget) action.targetId = selectedTarget;
      subMenu = null; window._actionLock = Date.now();
      advanceTutorial(action.type); send({ type: 'action', actionId: Date.now() + '-' + Math.random().toString(36).slice(2, 8), action });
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
    document.querySelectorAll('.acting-now,.targeted-now').forEach(el => el.classList.remove('acting-now', 'targeted-now'));
  }
  animating = false;
}
/* Smooth interpolated movement: acceleration -> cruise -> deceleration, with
   run pose, dust and motion ghosts. Never a teleport / single CSS jump. */
async function moveFighter(el, f, dx, dy, duration, returning) {
  if (!el) return;
  setPose(el, f, 'run');
  el.classList.add('moving'); el.classList.toggle('returning', !!returning);
  const ghostTimer = setInterval(() => spawnGhost(el), 90);
  const dustTimer = setInterval(() => spawnDust(el), 130);
  const anim = el.animate([
    { transform: 'translate(0px,0px) scale(1)', offset: 0 },
    { transform: `translate(${dx * .14}px,${dy * .14 - 7}px) scale(1.03)`, offset: .18 },
    { transform: `translate(${dx * .48}px,${dy * .48 - 3}px) scale(1.07)`, offset: .5 },
    { transform: `translate(${dx * .84}px,${dy * .84 - 6}px) scale(1.1)`, offset: .82 },
    { transform: `translate(${dx}px,${dy}px) scale(1.12)`, offset: 1 },
  ], { duration, easing: 'cubic-bezier(.45,.02,.25,1)', fill: 'forwards' });
  try { await anim.finished; } catch {}
  clearInterval(ghostTimer); clearInterval(dustTimer);
  el.classList.remove('moving', 'returning');
  return anim;
}
function spawnGhost(el) {
  const stage = $('#stage'), fx = $('#fxLayer'); if (!stage || !fx) return;
  const img = el.querySelector('.fighter-img'); if (!img) return;
  const r = img.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const g = document.createElement('img'); g.src = img.src; g.className = 'motion-ghost' + (el.classList.contains('enemy') ? ' flip' : '');
  g.style.left = (r.left - s.left) + 'px'; g.style.top = (r.top - s.top) + 'px';
  g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
  fx.appendChild(g); setTimeout(() => g.remove(), 340);
}
function spawnDust(el) {
  const stage = $('#stage'), fx = $('#fxLayer'); if (!stage || !fx) return;
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  for (let i = 0; i < 3; i++) {
    const d = document.createElement('div'); d.className = 'dust-puff';
    d.style.left = (r.left - s.left + r.width * (0.3 + Math.random() * 0.4)) + 'px';
    d.style.top = (r.bottom - s.top - 8) + 'px';
    fx.appendChild(d); setTimeout(() => d.remove(), 520);
  }
}
function spawnShield(el, color) {
  const stage = $('#stage'), fx = $('#fxLayer'); if (!stage || !fx || !el) return;
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const d = document.createElement('div'); d.className = 'shield-ring';
  d.style.borderColor = color || '#7ee8fa'; d.style.boxShadow = `0 0 26px ${color || '#7ee8fa'}, inset 0 0 22px ${color || '#7ee8fa'}`;
  d.style.left = (r.left - s.left + r.width / 2) + 'px'; d.style.top = (r.top - s.top + r.height / 2) + 'px';
  d.style.width = d.style.height = Math.max(r.width, r.height * .82) + 'px';
  fx.appendChild(d); setTimeout(() => d.remove(), 720);
}
function spawnGenjutsu(el) {
  const stage = $('#stage'), fx = $('#fxLayer'); if (!stage || !fx || !el) return;
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const v = document.createElement('div'); v.className = 'genjutsu-vortex'; v.textContent = '👁️';
  v.style.left = (r.left - s.left + r.width / 2) + 'px'; v.style.top = (r.top - s.top + r.height * .36) + 'px';
  fx.appendChild(v); setTimeout(() => v.remove(), 1250);
  stage.classList.add('genjutsu-distort'); setTimeout(() => stage.classList.remove('genjutsu-distort'), 1250);
  for (let i = 0; i < 22; i++) setTimeout(() => spawnParticles(el, 2), i * 45);
}
async function animateEvent(ev) {
  if (!ev || !state || state.phase === 'lobby') return;
  const actor = fighterEl(ev.actorId);
  const target = fighterEl(ev.targetId);
  const stage = $('#stage'), fx = $('#fxLayer');
  const actorF = state.fighters.find(x => x.id === ev.actorId);
  const targetF = state.fighters.find(x => x.id === ev.targetId);
  if (actor) actor.classList.add('acting-now');
  if (target && target !== actor) target.classList.add('targeted-now');

  if (ev.seals && ev.seals.length && actor) {
    actor.classList.add('sealing'); setPose(actor, actorF, 'cast');
    const ov = $('#sealOverlay'), big = $('#sealBig'), nm = $('#sealName'), seq = $('#sealSeq'), img = $('#sealActorImg');
    const sealSkill = $('#sealSkill'), sealCount = $('#sealCount'), sealFill = $('#sealProgressFill');
    if (sealSkill) sealSkill.textContent = (ev.icon || '🤟') + ' ' + (lang === 'ar' ? (ev.skillName || '') : (ev.skillNameEn || ev.skillName || '')) + (actorF ? ' — ' + fName(actorF) : '');
    if (sealFill) sealFill.style.width = '0%';
    if (img) img.src = poseFor(actorF, 'cast') || cutFor(actorF);
    if (seq) seq.innerHTML = ev.seals.map(x => `<span class="seal-chip">${sealSVG(x, true)}<span>${SEAL_NAMES[x] ? SEAL_NAMES[x][lang === 'ar' ? 0 : 1] : x}</span></span>`).join('');
    if (ov) ov.classList.remove('hidden');
    const chips = seq ? seq.querySelectorAll('.seal-chip') : [];
    for (let i = 0; i < ev.seals.length; i++) {
      const seal = ev.seals[i];
      if (big) { big.innerHTML = sealSVG(seal); big.classList.remove('seal-pop'); void big.offsetWidth; big.classList.add('seal-pop'); }
      if (nm) nm.textContent = SEAL_NAMES[seal] ? SEAL_NAMES[seal][lang === 'ar' ? 0 : 1] : seal;
      if (chips[i]) chips[i].classList.add('lit');
      if (sealCount) sealCount.textContent = (lang === 'ar' ? 'ختم ' : 'Seal ') + (i + 1) + ' / ' + ev.seals.length;
      if (sealFill) sealFill.style.width = Math.round(100 * (i + 1) / ev.seals.length) + '%';
      AudioFX.sfx('seal');
      spawnParticles(actor, 7 + i * 3); /* chakra gathering grows per seal */
      await sleep(470); /* slower: each two-hand pose is readable */
    }
    if (big) big.innerHTML = `<span class="seal-release">${(ELEMENTS[ev.element] || ELEMENTS.fire).icon}</span>`;
    if (nm) nm.textContent = lang === 'ar' ? '💥 إطلاق!' : '💥 Release!';
    if (sealCount) sealCount.textContent = lang === 'ar' ? 'اكتملت الأختام!' : 'Seals complete!';
    if (ov) ov.classList.add('seal-flash');
    spawnBurst(actor, ev.element, 22);
    AudioFX.sfx('launch', ev.element);
    await sleep(450);
    if (ov) ov.classList.remove('seal-flash');
    if (ov) ov.classList.add('hidden');
    actor.classList.remove('sealing');
  }
  if (ev.skillName) {
    const banner = $('#skillBanner');
    banner.textContent = `${ev.icon || ''} ${actorF ? fName(actorF) + ': ' : ''}${lang === 'ar' ? ev.skillName : (ev.skillNameEn || ev.skillName)}${ev.sealRating ? ' — 👐 ' + ev.sealRating + ' ×' + ev.sealMultiplier : ''}`;
    banner.classList.remove('hidden');
    banner.classList.toggle('ultimate-banner', ev.kind === 'ultimate' || ev.kind === 'combined');
    AudioFX.sfx(ev.kind === 'boss-warn' ? 'boss-warn' : ev.kind === 'boss-phase' ? 'boss-phase' : ev.sealRating === 'Perfect' ? 'seal-success' : ev.kind === 'ultimate' || ev.kind === 'combined' ? 'ultimate' : 'skill');
    setTimeout(() => banner.classList.add('hidden'), 2200);
  }
  if (['attack', 'skill', 'ultimate', 'combined', 'pet-attack', 'pet-heal'].includes(ev.kind) && actor && target) {
    const isGen = ev.category === 'genjutsu';
    const isTai = ev.category === 'taijutsu' || ev.kind === 'attack' || ev.kind === 'pet-attack';
    const isNin = !isTai && !isGen && (ev.category === 'ninjutsu' || ev.kind === 'ultimate' || ev.kind === 'combined' || ev.kind === 'skill');
    const cinematic = ev.kind === 'ultimate' || ev.kind === 'combined';
    if (cinematic) { stage.classList.add('cinematic'); setPose(actor, actorF, 'cast'); actor.classList.add('charging'); spawnParticles(actor, 26); await sleep(420); actor.classList.remove('charging'); }
    if (ev.kind === 'combined' && ev.teamIds) ev.teamIds.forEach(id => { const el = fighterEl(id); if (el) { el.classList.add('charging'); setTimeout(() => el.classList.remove('charging'), 900); } });
    const ar0 = actor.getBoundingClientRect(), tr0 = target.getBoundingClientRect(), sr0 = stage.getBoundingClientRect();
    const dx = (tr0.left + tr0.width / 2) - (ar0.left + ar0.width / 2);
    const dy = (tr0.top + tr0.height / 2) - (ar0.top + ar0.height / 2);
    const dir = dx >= 0 ? 1 : -1;
    const blocked = !!(targetF && targetF.defending && !ev.dodged && ev.kind !== 'pet-heal');
    const feedback = () => {
      if (ev.kind === 'pet-heal') return spawnNumber(target, '+' + ev.amount, 'heal');
      if (ev.dodged) return spawnNumber(target, (lang === 'ar' ? 'تفادى! MISS' : 'MISS — Dodged!'), 'dodge');
      spawnNumber(target, '-' + ev.amount + (ev.crit ? ' ' + t('crit') : '') + (ev.advantage === 'super' ? (lang === 'ar' ? ' 🔥 فعّالة جدًا!' : ' 🔥 SUPER EFFECTIVE!') : ev.advantage === 'resisted' ? (lang === 'ar' ? ' 🧊 مقاوَمة' : ' 🧊 RESISTED') : '') + (blocked ? (lang === 'ar' ? ' 🛡️ صدّ' : ' 🛡️ BLOCKED') : ''), ev.advantage === 'super' ? 'crit' : ev.crit ? 'crit' : blocked ? 'blocked' : '');
    };
    const reactTarget = async (bigHit) => {
      if (ev.dodged) {
        setPose(target, targetF, 'dodge'); target.classList.add('dodge-hop');
        AudioFX.sfx('whoosh'); await sleep(460);
        target.classList.remove('dodge-hop'); setPose(target, targetF, targetF && targetF.alive ? 'idle' : 'defeat');
        return;
      }
      if (blocked) spawnShield(target, '#7ee8fa');
      setPose(target, targetF, 'hurt');
      target.classList.remove('knockback'); void target.offsetWidth;
      target.style.setProperty('--kb', (dir * (bigHit ? 38 : 22)) + 'px');
      target.classList.add('hurt', 'knockback');
      if (bigHit || ev.crit) stage.classList.add('shake');
      await sleep(bigHit ? 440 : 320);
      target.classList.remove('hurt', 'knockback'); stage.classList.remove('shake');
      setPose(target, targetF, targetF && targetF.alive ? 'idle' : 'defeat');
    };
    if (isTai) {
      actor.style.zIndex = '14';
      /* wind-up: crouch and gather before the run so the attack reads clearly */
      setPose(actor, actorF, 'defend'); actor.classList.add('windup');
      spawnDust(actor); AudioFX.sfx('whoosh');
      await sleep(300);
      actor.classList.remove('windup');
      const runDx = dx - dir * Math.min(82, Math.abs(dx) * 0.34), runDy = dy * 0.82;
      const out = await moveFighter(actor, actorF, runDx, runDy, 780, false);
      const strikes = ev.kind === 'pet-attack' ? ['🐾', '🐾'] : ['👊', '🦵', '👊'];
      const poseSeq = ['punch', 'kick', 'punch'];
      for (let i = 0; i < strikes.length; i++) {
        setPose(actor, actorF, poseSeq[i] || 'punch');
        actor.classList.remove('tai-strike'); void actor.offsetWidth;
        actor.style.setProperty('--strike-x', (dir * (i === 1 ? 22 : 15)) + 'px');
        actor.classList.add('tai-strike');
        spawnStrike(target, strikes[i], dir, i);
        AudioFX.sfx(i === 1 ? 'kick' : 'punch');
        if (!ev.dodged) {
          if (blocked && i === 0) spawnShield(target, '#7ee8fa');
          setPose(target, targetF, 'hurt');
          target.classList.remove('knockback'); void target.offsetWidth;
          target.style.setProperty('--kb', (dir * (15 + i * 9)) + 'px');
          target.classList.add('hurt', 'knockback');
        }
        spawnBurst(target, ev.element, ev.crit ? 16 : 9);
        await sleep(320);
        target.classList.remove('hurt', 'knockback');
      }
      actor.classList.remove('tai-strike');
      if (ev.dodged) await reactTarget(false);
      else setPose(target, targetF, targetF && targetF.alive ? 'idle' : 'defeat');
      feedback();
      await sleep(420);
      /* run back home with facing flipped, easing out then settling */
      const back = el => el.animate([
        { transform: `translate(${runDx}px,${runDy}px) scale(1.12)`, offset: 0 },
        { transform: `translate(${runDx * .55}px,${runDy * .55 - 6}px) scale(1.06)`, offset: .45 },
        { transform: 'translate(0px,0px) scale(1)', offset: 1 },
      ], { duration: 700, easing: 'cubic-bezier(.45,.02,.25,1)', fill: 'forwards' });
      setPose(actor, actorF, 'run'); actor.classList.add('moving', 'returning');
      const ghostTimer = setInterval(() => spawnGhost(actor), 90);
      try { await back(actor).finished; } catch {}
      clearInterval(ghostTimer);
      actor.classList.remove('moving', 'returning');
      actor.getAnimations().forEach(a => a.cancel());
      actor.style.transform = ''; actor.style.zIndex = '';
      setPose(actor, actorF, 'idle');
    } else if (isGen) {
      setPose(actor, actorF, 'cast'); actor.classList.add('casting');
      AudioFX.sfx('skill');
      spawnGenjutsu(target);
      await sleep(950);
      actor.classList.remove('casting'); setPose(actor, actorF, 'idle');
      spawnBurst(target, 'wind', 14);
      await reactTarget(false);
      feedback();
      await sleep(430);
    } else if (isNin || ev.kind === 'pet-heal') {
      setPose(actor, actorF, 'cast'); actor.classList.add('casting');
      /* gather: visible chakra charge-up before the projectile launches */
      spawnParticles(actor, 18); spawnBurst(actor, ev.element, 8);
      await sleep(420);
      const el = ELEMENTS[ev.element] || ELEMENTS.fire;
      const glyph = ev.kind === 'pet-heal' ? '💚' : (ev.icon || el.icon);
      const shots = cinematic ? 3 : 1;
      AudioFX.sfx('launch', ev.element);
      const flights = [];
      for (let i = 0; i < shots; i++) {
        const proj = document.createElement('div');
        proj.className = 'projectile proj-' + (ev.element || 'fire');
        proj.innerHTML = `<span class="proj-core"></span><span class="proj-glyph">${glyph}</span>`;
        proj.style.color = el.color;
        proj.style.setProperty('--el', el.color);
        if (shots > 1) proj.classList.add('proj-big');
        const sx = ar0.left - sr0.left + ar0.width / 2, sy = ar0.top - sr0.top + ar0.height * 0.34;
        const tx = tr0.left - sr0.left + tr0.width / 2, ty = tr0.top - sr0.top + tr0.height * 0.36 + (i - (shots - 1) / 2) * 26;
        proj.style.left = sx + 'px'; proj.style.top = sy + 'px';
        fx.appendChild(proj);
        const arc = Math.min(120, Math.abs(tx - sx) * 0.28) + i * 22;
        const trail = setInterval(() => spawnTrail(proj, el.color), 32);
        const anim = proj.animate([
          { transform: 'translate(-50%,-50%) scale(.5) rotate(0deg)', offset: 0 },
          { transform: `translate(calc(-50% + ${(tx - sx) * 0.5}px), calc(-50% + ${(ty - sy) * 0.5 - arc}px)) scale(1.2) rotate(${dir * 300}deg)`, offset: 0.52 },
          { transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(1.55) rotate(${dir * 600}deg)`, offset: 1 },
        ], { duration: 860, delay: i * 170, easing: 'cubic-bezier(.3,.65,.4,1)', fill: 'forwards' });
        flights.push(anim.finished.catch(() => {}).then(() => { clearInterval(trail); proj.remove(); }));
      }
      await Promise.all(flights);
      actor.classList.remove('casting'); setPose(actor, actorF, 'idle');
      AudioFX.sfx(ev.kind === 'pet-heal' ? 'heal' : 'explode');
      spawnBurst(target, ev.element, cinematic ? 42 : ev.crit ? 30 : 20);
      if (cinematic) { const fl = document.createElement('div'); fl.className = 'impact-flash'; fx.appendChild(fl); setTimeout(() => fl.remove(), 420); }
      await reactTarget(cinematic);
      feedback();
      await sleep(430);
    }
    if (cinematic) stage.classList.remove('cinematic');
  }
  if (ev.kind === 'charge' && actor) {
    setPose(actor, actorF, 'charge'); actor.classList.add('charging');
    AudioFX.sfx('charge');
    for (let i = 0; i < 4; i++) { spawnParticles(actor, 10); await sleep(210); }
    spawnNumber(actor, '+' + ev.amount + ' 🔵 CP', 'heal');
    const fill = $('#activeChakraFill');
    if (fill && actorF) { fill.style.transition = 'width .7s ease-out'; fill.style.width = Math.round(100 * actorF.chakra / actorF.maxChakra) + '%'; }
    await sleep(320);
    actor.classList.remove('charging'); setPose(actor, actorF, 'idle');
  }
  if ((ev.kind === 'potion' || ev.kind === 'support') && target) {
    AudioFX.sfx(ev.kind === 'support' ? 'heal' : 'potion');
    spawnParticles(target, 12);
    if (ev.mode === 'shield') spawnShield(target, '#8affd1');
    if (ev.amount) spawnNumber(target, '+' + ev.amount + ' ❤️', 'heal');
    await sleep(460);
  }
  if (ev.kind === 'dot' && target) { setPose(target, targetF, 'hurt'); spawnNumber(target, '-' + ev.amount, ''); await sleep(340); setPose(target, targetF, targetF && targetF.alive ? 'idle' : 'defeat'); }
  if (ev.kind === 'defend' && actor) { setPose(actor, actorF, 'defend'); spawnShield(actor, '#7ee8fa'); AudioFX.sfx('defend'); await sleep(520); setPose(actor, actorF, 'idle'); }
  if (ev.kind === 'stun' && actor) { spawnNumber(actor, '💫 STUN', 'dodge'); await sleep(420); }
}
function spawnStrike(el, glyph, dir, idx) {
  const stage = $('#stage'), fx = $('#fxLayer');
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'strike-limb';
  d.textContent = glyph;
  d.style.left = (r.left - s.left + r.width / 2 - dir * 30) + 'px';
  d.style.top = (r.top - s.top + r.height * (0.3 + idx * 0.14)) + 'px';
  d.style.setProperty('--sx', (dir * 52) + 'px');
  d.style.setProperty('--sr', (dir * (idx === 1 ? -38 : 24)) + 'deg');
  fx.appendChild(d);
  setTimeout(() => d.remove(), 380);
  const lines = document.createElement('div');
  lines.className = 'impact-lines';
  lines.style.left = (r.left - s.left + r.width / 2) + 'px';
  lines.style.top = (r.top - s.top + r.height * (0.32 + idx * 0.14)) + 'px';
  fx.appendChild(lines);
  setTimeout(() => lines.remove(), 340);
}
function spawnTrail(proj, color) {
  const fx = $('#fxLayer'), stage = $('#stage');
  if (!fx || !stage || !proj.isConnected) return;
  const r = proj.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const p = document.createElement('div');
  p.className = 'proj-trail';
  p.style.background = color; p.style.boxShadow = `0 0 14px ${color}`;
  p.style.left = (r.left - s.left + r.width / 2) + 'px';
  p.style.top = (r.top - s.top + r.height / 2) + 'px';
  fx.appendChild(p);
  setTimeout(() => p.remove(), 460);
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
  d.style.left = (r.left - s.left + r.width / 2) + 'px';
  d.style.top = (r.top - s.top - 6) + 'px';
  fx.appendChild(d);
  setTimeout(() => d.remove(), 1600);
}
setInterval(() => {
  const fill = $('#timerFill');
  if (!state || state.phase !== 'battle' || !state.turnDeadline) { fill.style.width = '0%'; return; }
  const remain = Math.max(0, state.turnDeadline - Date.now());
  fill.style.width = Math.min(100, remain / 45000 * 100) + '%';
  fill.classList.toggle('urgent', remain < 10000);
  let secEl = document.getElementById('timerSec');
  if (!secEl) { secEl = document.createElement('span'); secEl.id = 'timerSec'; const bar = document.getElementById('timerBar'); if (bar) bar.appendChild(secEl); }
  if (secEl) secEl.textContent = '⏳ ' + Math.ceil(remain / 1000) + 's';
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
    b.onclick = () => { profile.element = b.dataset.el; profile.loadout = profile.loadout.filter(id => LOADOUT_SKILLS[profile.element].some(x => x[0] === id)); buildPickers(); renderPreview(); renderSolo(); saveProfile(); AudioFX.ensure(); AudioFX.sfx('tap'); };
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
  const ar = lang === 'ar';
  const mission = SOLO_MISSIONS.find(m => m.id === profile.soloMission) || SOLO_MISSIONS[0];
  const diffs = [['easy', ar ? 'سهل' : 'Easy', '🌿'], ['normal', ar ? 'عادي' : 'Normal', '⚔️'], ['hard', ar ? 'صعب' : 'Hard', '🔥']];
  const skills = LOADOUT_SKILLS[profile.element] || [];
  box.innerHTML = `
    <div class="mission-grid">${SOLO_MISSIONS.map(m => `
      <button class="mission-card ${profile.soloMission === m.id ? 'selected' : ''}" data-mission="${m.id}">
        <img src="${CUT[m.art]}" alt=""><span class="mission-name">${m.icon} ${ar ? m.name : m.nameEn}</span>
        <small>${ar ? 'مستوى مقترح' : 'Suggested Lv'} ${m.level} • ⭐${m.xp} • 🪙${m.gold}${(profile.soloStage || 1) > m.stage ? ' • ✅' : ''}</small>
      </button>`).join('')}</div>
    <div class="freedom-row"><strong>${ar ? 'الصعوبة:' : 'Difficulty:'}</strong>${diffs.map(([id,label,icon]) => `<button class="pick ${profile.soloDifficulty === id ? 'selected' : ''}" data-diff="${id}">${icon} ${label}</button>`).join('')}</div>
    <div class="freedom-row"><strong>${ar ? 'العنصر:' : 'Element:'}</strong>${Object.entries(ELEMENTS).map(([id,e]) => `<button class="pick ${profile.element === id ? 'selected' : ''}" data-solo-el="${id}">${e.icon} ${elName(id)}</button>`).join('')}</div>
    <div class="freedom-row"><strong>${ar ? 'مهاراتك (اختر حتى 3):' : 'Skills (pick up to 3):'}</strong>${skills.map(([id,name,nameEn,icon,level,cost]) => `<button class="pick ${profile.loadout.includes(id) ? 'selected' : ''}" data-loadout="${id}" ${profile.level < level ? 'disabled title="Lv ' + level + '"' : ''}>${icon} ${ar ? name : nameEn} 🔵${cost}${profile.level < level ? ' 🔒' + level : ''}</button>`).join('')}</div>
    <div class="freedom-row"><strong>${ar ? 'رفيق/حيوان اختياري:' : 'Optional companion/pet:'}</strong>
      <button class="pick ${!profile.soloCompanion ? 'selected' : ''}" data-companion-toggle="off">${ar ? 'وحدي 1 ضد 1' : 'Alone 1v1'}</button>
      <button class="pick ${profile.soloCompanion ? 'selected' : ''}" data-companion-toggle="on">${ar ? 'مع رفيق' : 'With companion'}</button>
      <button class="pick ${profile.soloPet ? 'selected' : ''}" data-pet-toggle ${profile.level < 5 ? 'disabled' : ''}>🦊 ${profile.level < 5 ? (ar ? 'الحيوان يفتح مستوى 5' : 'Pet unlocks Lv5') : (ar ? 'مع لوما' : 'With Luma')}</button>
      ${profile.soloCompanion ? COMPANIONS.map(c => `<button class="pick ${profile.soloCompanionId === c.id ? 'selected' : ''}" data-solo-comp="${c.id}">${ELEMENTS[c.element].icon} ${fName(c)}</button>`).join('') : ''}
    </div>
    <button class="big primary solo-start" id="startSoloBtn" ${progressionUnlocked() ? '' : 'disabled'}>⚔️ ${ar ? 'ابدأ' : 'Start'}: ${ar ? mission.name : mission.nameEn} • ${profile.soloPet ? (ar ? 'أنت + لوما ضد عدو واحد' : 'you + Luma vs one enemy') : profile.soloCompanion ? (ar ? 'مع رفيق ضد عدو واحد' : 'with companion vs one enemy') : '1v1'}</button>
    <p class="sub">${ar ? 'كل المهمات مفتوحة بأي ترتيب. يمكنك الهروب أو العودة للقرية في أي وقت.' : 'Every mission is open in any order. Flee or return to the village anytime.'}</p>
    <button class="big coop solo-start" id="startNpcTeamBtn" ${progressionUnlocked() ? '' : 'disabled'}>👥 ${ar ? 'العب مع فريق دون أونلاين (رفيقان NPC عشوائيان ضد فريق أعداء NPC)' : 'Play team offline (2 random NPC teammates vs NPC enemy team)'}</button>
    <p class="sub">${ar ? 'الفريق يختاره النظام عشوائيًا كل مرة، والرفقاء يقاتلون بأنفسهم. مختلف عن الفردي 1 ضد 1 وعن الأونلاين مع صديق.' : 'Teammates are chosen randomly each time and fight on their own. Distinct from solo 1v1 and online with a friend.'}</p>`;
  box.querySelectorAll('[data-mission]').forEach(b => b.onclick = () => { profile.soloMission = b.dataset.mission; saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { profile.soloDifficulty = b.dataset.diff; saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-solo-el]').forEach(b => b.onclick = () => { profile.element = b.dataset.soloEl; profile.loadout = profile.loadout.filter(id => LOADOUT_SKILLS[profile.element].some(x => x[0] === id)); buildPickers(); renderPreview(); saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-loadout]').forEach(b => b.onclick = () => { const id = b.dataset.loadout; profile.loadout = profile.loadout.includes(id) ? profile.loadout.filter(x => x !== id) : [...profile.loadout, id].slice(-3); saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-companion-toggle]').forEach(b => b.onclick = () => { profile.soloCompanion = b.dataset.companionToggle === 'on'; if (profile.soloCompanion) profile.soloPet = false; saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-pet-toggle]').forEach(b => b.onclick = () => { profile.soloPet = !profile.soloPet; if (profile.soloPet) profile.soloCompanion = false; saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-solo-comp]').forEach(b => b.onclick = () => { profile.soloCompanionId = b.dataset.soloComp; saveProfile(); renderSolo(); AudioFX.sfx('tap'); });
  const startBtn = $('#startSoloBtn'); if (startBtn) startBtn.onclick = () => createRoom('solo', mission.stage);
  const teamBtn = $('#startNpcTeamBtn'); if (teamBtn) teamBtn.onclick = () => createRoom('team', mission.stage);
}
async function createRoom(mode, stage, options = {}) {
  AudioFX.ensure(); AudioFX.sfx('tap');
  $('#homeError').textContent = '';
  try { await connect(); send({ type: 'create_room', mode, stage: stage || 1, missionId: mode === 'solo' ? (options.missionId || profile.soloMission) : null, difficulty: mode === 'solo' ? profile.soloDifficulty : 'normal', player: playerPayload() }); }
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


let storyDialogueState = null;
function storyArt(key) { return key === 'hero' ? CUT[profile.gender === 'female' ? 'female' : 'male'] : (CUT[key] || ART[key] || CUT.scout); }
function renderStory() {
  const box = $('#storyChapters'); if (!box) return;
  const ar = lang === 'ar';
  box.innerHTML = `<div class="mission-grid">${STORY_CHAPTERS.map(ch => {
    const unlocked = ch.n <= (profile.storyChapter || 1);
    const done = profile.storyCompleted.includes(ch.n);
    return `<button class="mission-card story-card ${done ? 'done' : ''}" data-chapter="${ch.n}" ${unlocked && progressionUnlocked() ? '' : 'disabled'}>
      <img src="${storyArt(ch.enemyArt)}" alt=""><span class="mission-name">${unlocked ? '📖' : '🔒'} ${ar ? ch.title : ch.titleEn}</span>
      <small>${ar ? 'الشخصية:' : 'NPC:'} ${ar ? ch.npc : ch.npcEn} ${done ? '• ✅ ' + (ar ? 'مكتمل' : 'Complete') : unlocked ? '• ▶ ' + (ar ? 'ابدأ الحوار' : 'Start dialogue') : '• ' + (ar ? 'أكمل الفصل السابق' : 'Finish previous chapter')}</small>
    </button>`;
  }).join('')}</div>`;
  box.querySelectorAll('[data-chapter]').forEach(b => b.onclick = () => openStoryDialogue(Number(b.dataset.chapter)));
  if (profile.pendingOutro) {
    const ch = STORY_CHAPTERS.find(x => x.n === profile.pendingOutro);
    if (ch) showStoryOutro(ch);
  }
}
function openStoryDialogue(n) {
  const ch = STORY_CHAPTERS.find(x => x.n === n); if (!ch) return;
  storyDialogueState = { chapter: ch, index: -1, choice: null };
  renderStoryDialogue();
  $('#storyDialogue').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function renderStoryDialogue() {
  const box = $('#storyDialogue'); if (!box || !storyDialogueState) return;
  const ar = lang === 'ar'; const { chapter: ch, index } = storyDialogueState;
  const scene = STORY_SCENES[ch.n] || {};
  const total = ch.intro.length + 2; /* scene card + lines + choice */
  const stepNo = Math.min(total, index + 2);
  box.classList.remove('hidden');
  const head = `<div class="dialogue-head"><strong>📖 ${ar ? ch.title : ch.titleEn}</strong><span>${stepNo}/${total}</span></div>
    <div class="story-progress"><i style="width:${Math.round(100 * stepNo / total)}%"></i></div>`;
  const start = () => { const mission = SOLO_MISSIONS.find(m => m.id === ch.mission); profile.soloMission = ch.mission; profile.pendingStory = ch.n; saveProfile(); createRoom('solo', mission ? mission.stage : ch.n, { missionId: ch.mission }); };
  let body = '', actions = '';
  if (index < 0) {
    /* cinematic chapter card: place + narrator scene-setting */
    body = `<div class="story-scene"><div class="story-place">${ar ? scene.place : scene.placeEn}</div>
      <img class="story-scene-art" src="${storyArt(ch.enemyArt)}" alt="">
      <p class="story-narrator">🎬 ${ar ? scene.narr : scene.narrEn}</p>
      <p class="sub">${ar ? 'الهدف: واجه ' : 'Objective: face '}<strong>${ar ? ch.intro[ch.intro.length - 1][0] : ch.intro[ch.intro.length - 1][1]}</strong> ${ar ? 'في قتال 1 ضد 1' : 'in a 1v1 battle'}</p></div>`;
    actions = `<button class="big primary" id="storyNext">${ar ? 'ابدأ المشهد ▶' : 'Begin scene ▶'}</button>`;
  } else if (index < ch.intro.length) {
    const line = ch.intro[index];
    const isHero = line[2] === 'hero';
    body = `<div class="dialogue-body ${isHero ? 'hero-line' : ''}"><img src="${storyArt(line[2])}" alt=""><div><strong>${ar ? line[0] : line[1]}</strong><p class="dialogue-text">«${ar ? line[3] : line[4]}»</p></div></div>`;
    actions = `<button class="big primary" id="storyNext">${index < ch.intro.length - 1 ? (ar ? 'التالي ▶' : 'Next ▶') : (ar ? 'قرارك ▶' : 'Your decision ▶')}</button>`;
  } else if (storyDialogueState.choice == null) {
    const choices = ar ? scene.choice : scene.choiceEn;
    body = `<div class="dialogue-body hero-line"><img src="${storyArt('hero')}" alt=""><div><strong>${ar ? 'ماذا تقول قبل القتال؟' : 'What do you say before the battle?'}</strong>
      <div class="story-choices">${(choices || []).map((c, i) => `<button class="big ghost story-choice" data-choice="${i}">${c}</button>`).join('')}</div></div></div>`;
    actions = '';
  } else {
    const choices = ar ? scene.choice : scene.choiceEn;
    body = `<div class="dialogue-body hero-line"><img src="${storyArt('hero')}" alt=""><div><strong>${ar ? 'أنت' : 'You'}</strong><p class="dialogue-text">${choices[storyDialogueState.choice]}</p>
      <p class="story-narrator">${ar ? scene.resp : scene.respEn}</p></div></div>`;
    actions = `<button class="big primary" id="storyStart">⚔️ ${ar ? 'ابدأ قتال الفصل 1 ضد 1' : 'Start chapter 1v1 battle'}</button>`;
  }
  box.innerHTML = head + body + `<div class="actions">${actions}
      <button class="big ghost" id="storySkip">${ar ? 'تخطي الحوار والقتال' : 'Skip dialogue & fight'}</button>
      <button class="big ghost" id="storyClose">${ar ? 'عودة للقرية' : 'Back to village'}</button>
    </div>`;
  const next = $('#storyNext'); if (next) next.onclick = () => { storyDialogueState.index += 1; AudioFX.sfx('tap'); renderStoryDialogue(); };
  box.querySelectorAll('[data-choice]').forEach(b => b.onclick = () => { storyDialogueState.choice = Number(b.dataset.choice); AudioFX.sfx('tap'); renderStoryDialogue(); });
  const startBtn = $('#storyStart'); if (startBtn) startBtn.onclick = start;
  $('#storySkip').onclick = start;
  $('#storyClose').onclick = () => { box.classList.add('hidden'); storyDialogueState = null; };
}
function showStoryOutro(ch) {
  const box = $('#storyDialogue'); if (!box) return;
  const ar = lang === 'ar';
  box.classList.remove('hidden');
  box.innerHTML = `<div class="dialogue-head"><strong>🏆 ${ar ? ch.title : ch.titleEn}</strong></div>
    <div class="dialogue-body hero-line"><img src="${storyArt('hero')}" alt=""><div><strong>🏆 ${ar ? 'نهاية الفصل' : 'Chapter complete'}</strong><p class="dialogue-text">${ar ? ch.outro : (STORY_OUTROS_EN[ch.n] || 'Chapter complete.')}</p>
    <p class="sub">${ch.n < 10 ? (ar ? '▶ الفصل التالي فُتح في القرية — القصة مستمرة...' : '▶ The next chapter is unlocked in the village — the story continues...') : (ar ? '🌙 اكتملت أسطورة قرية ضوء القمر!' : '🌙 The legend of Moonlight Village is complete!')}</p></div></div>
    <div class="actions"><button class="big primary" id="outroClose">${ar ? 'متابعة في القرية' : 'Continue in village'}</button></div>`;
  $('#outroClose').onclick = () => { profile.pendingOutro = null; saveProfile(); box.classList.add('hidden'); renderStory(); };
}
function renderPetGarden() {
  const box = $('#petGardenBody'); if (!box) return;
  const ar = lang === 'ar';
  const level = petLevelOf(profile.petXp); const stage = petStageOf(level);
  const unlocked = profile.level >= 5;
  const nextXp = level >= 20 ? profile.petXp : Math.pow(level, 2) * 60;
  box.innerHTML = `<div class="pet-card">
    <img src="${CUT['pet' + stage]}" alt="">
    <div><strong>🦊 ${ar ? 'لوما ثعلب القمر' : 'Luma, Moon Fox'}</strong>
    <p>${unlocked ? `${ar ? 'مستوى الحيوان' : 'Pet level'} ${level} • ${ar ? 'التطور' : 'Evolution'} ${stage}/3 • XP ${profile.petXp}/${nextXp}` : `🔒 ${ar ? 'يفتح عند مستوى اللاعب 5' : 'Unlocks at player level 5'} (${ar ? 'مستواك' : 'you'} ${profile.level})`}</p>
    <p>${ar ? 'الإحصائيات:' : 'Stats:'} HP ${75 + level * 17} • ${ar ? 'هجوم' : 'ATK'} ${8 + level * 2} • ${ar ? 'علاج تلقائي عند انخفاض صحتك، وهجوم في دوره.' : 'Auto-heals when your HP is low, otherwise attacks on its turn.'}</p>
    <p>${ar ? 'التطور: مستوى حيوان 5 = ذيلان، مستوى 10 = الشكل الملكي بثلاثة ذيول.' : 'Evolution: pet Lv5 = two tails, Lv10 = royal three-tail form.'}</p>
    <div class="actions">
      <button class="big ${profile.soloPet ? 'primary' : 'ghost'}" id="petToggleBtn" ${unlocked ? '' : 'disabled'}>${profile.soloPet ? '✅ ' + (ar ? 'لوما معك في الفردي' : 'Luma joins solo') : (ar ? 'اصطحب لوما في الفردي' : 'Bring Luma in solo')}</button>
      <button class="big coop" id="petTrainBtn" ${unlocked && profile.gold >= 100 ? '' : 'disabled'}>🍖 ${ar ? 'إطعام وتدريب' : 'Feed & train'} — 🪙100 (+60 XP)</button>
      <button class="big ghost" id="openSummonsBtn">🐉 ${ar ? 'الاستدعاءات' : 'Summons'}</button>
    </div></div></div>`;
  const toggle = $('#petToggleBtn'); if (toggle) toggle.onclick = () => { profile.soloPet = !profile.soloPet; if (profile.soloPet) profile.soloCompanion = false; saveProfile(); renderPetGarden(); renderSolo(); };
  const train = $('#petTrainBtn'); if (train) train.onclick = () => { if (profile.gold < 100) return; profile.gold -= 100; profile.petXp += 60; saveProfile(); renderPetGarden(); renderSolo(); AudioFX.sfx('win'); };
  const summons = $('#openSummonsBtn'); if (summons) summons.onclick = () => { if (window.MetaUI) MetaUI.open('summons'); };
}
const TUTORIAL_STEPS = [
 ['attack','⚔️ الخطوة 1 من 5: اضغط «هجوم»','⚔️ Step 1 of 5: Tap Attack','الهجوم الأساسي: تركض لدمية التدريب وتضربها بكومبو. الدمية لا ترد، فجرّب بلا خوف. الزر المطلوب ينبض بالأصفر تحت.','Basic attack: you run to the dummy and strike with a combo. It never hits back, so try freely. The needed button pulses yellow below.'],
 ['charge','💙 الخطوة 2 من 5: اضغط «شحن»','💙 Step 2 of 5: Tap Charge','الشحن يرفع الشاكرا (الطاقة الزرقاء CP) مع هالة حولك، لأن المهارات القوية تحتاج شاكرا. الشحن يستهلك دورك.','Charge raises chakra (blue CP energy) with an aura, because strong skills need chakra. Charging uses your turn.'],
 ['ninjutsu','🤟 الخطوة 3 من 5: افتح «نينجتسو» واختر مهارة','🤟 Step 3 of 5: Open Ninjutsu and pick a skill','راقب أختام اليد تظهر واحدًا تلو الآخر مع اسم كل ختم، ثم تنطلق الضربة العنصرية نحو الهدف.','Watch the hand seals appear one by one with each seal name, then the elemental strike flies to the target.'],
 ['defend','🛡️ الخطوة 4 من 5: اضغط «دفاع»','🛡️ Step 4 of 5: Tap Defend','الدفاع يقلّل الضرر الذي تتلقاه في الدور التالي. استعمله عندما تتوقع ضربة قوية.','Defend reduces the damage you take next turn. Use it when you expect a strong hit.'],
 ['flee','🏃 الخطوة 5 من 5: اضغط «هروب»','🏃 Step 5 of 5: Tap Run','الهروب يعيدك بأمان إلى القرية دون خسارة. بعدها تواجه المعلم رينجي في المرحلة الثانية، ثم تُفتح القصة والمهام والأونلاين.','Run returns you safely to the village with no loss. Next you face Teacher Renji in stage two, then story, missions and online unlock.'],
];
function renderTraining() {
  const box = $('#trainingBody'); if (!box) return;
  const ar = lang === 'ar';
  const stage = profile.tutorialDone ? 2 : (profile.trainingStage || 0);
  const stageLabel = stage === 0
    ? (ar ? '🎯 المرحلة 1: ضد دمية تدريب ثابتة لا ترد الضربات' : '🎯 Stage 1: vs a static training dummy that never strikes back')
    : stage === 1
      ? (ar ? '🏫 المرحلة 2: ضد المعلم رينجي — يقاتلك بلطف ويشجعك ويعالجك إن ضعفت' : '🏫 Stage 2: vs Teacher Renji — he fights gently, encourages and heals you if weak')
      : (ar ? '✅ أكملت مرحلتي التدريب: الدمية الثابتة ثم المعلم' : '✅ Both training stages complete: dummy, then teacher');
  box.innerHTML = `<p class="sub"><strong>${stageLabel}</strong></p><div class="actions">
    <button class="big primary" id="startTrainingBtn">${stage === 0 ? '🎯 ' + (ar ? 'ابدأ ضد الدمية الثابتة' : 'Start vs static dummy') : stage === 1 ? '🏫 ' + (ar ? 'واجه المعلم رينجي' : 'Face Teacher Renji') : '🎯 ' + (ar ? 'إعادة التدريب من الدمية' : 'Replay training from the dummy')}</button>
    ${stage === 1 ? `<button class="big ghost" id="replayDummyBtn">🎯 ${ar ? 'إعادة الدمية أولًا' : 'Replay dummy first'}</button>` : ''}
    <button class="big ghost" id="skipTrainingBtn">${ar ? 'تخطي التدريب' : 'Skip tutorial'}</button>
    <button class="big coop" id="academySkillsBtn">🌳 ${ar ? 'شجرة المهارات' : 'Skill tree'}</button>
  </div><p class="sub">${ar ? 'التسلسل: دمية ثابتة تتعلم عليها الهجوم والشحن والأختام والدفاع والهرب، ثم معلم يرد عليك بلطف. بعدهما تُفتح القصة والمهام والأونلاين.' : 'Sequence: a static dummy to learn attack, charge, seals, defend and flee, then a teacher who fights back gently. Then story, missions and online unlock.'}</p>`;
  $('#startTrainingBtn').onclick = () => {
    if (stage === 2) { profile.tutorialDone = false; profile.trainingStage = 0; }
    profile.tutorialStep = 0;
    const missionId = (profile.trainingStage || 0) >= 1 ? 'teacher' : 'training';
    profile.soloMission = missionId; saveProfile(); createRoom('solo', 0, { missionId });
  };
  const replay = $('#replayDummyBtn');
  if (replay) replay.onclick = () => { profile.trainingStage = 0; profile.tutorialStep = 0; profile.soloMission = 'training'; saveProfile(); createRoom('solo', 0, { missionId: 'training' }); };
  $('#skipTrainingBtn').onclick = () => { profile.tutorialDone = true; profile.trainingStage = 2; profile.tutorialStep = TUTORIAL_STEPS.length; saveProfile(); renderTraining(); renderStory(); renderMissionRoom(); renderSolo(); applyProgressionLocks(); toast(ar ? 'تم تخطي التدريب. يمكنك إعادته من الأكاديمية.' : 'Tutorial skipped. Replay it from the academy anytime.'); };
  $('#academySkillsBtn').onclick = () => { renderSkillTree(); show('skills'); };
}
function renderTutorialBanner() {
  const banner = $('#tutorialBanner'); if (!banner) return;
  const ar = lang === 'ar';
  const inDummy = state && state.mode === 'solo' && state.missionId === 'training' && !profile.tutorialDone && state.phase === 'battle';
  const inTeacher = state && state.mode === 'solo' && state.missionId === 'teacher' && state.phase === 'battle';
  banner.classList.toggle('hidden', !(inDummy || inTeacher));
  if (inDummy) {
    const idx = Math.min(profile.tutorialStep || 0, TUTORIAL_STEPS.length - 1);
    const step = TUTORIAL_STEPS[idx];
    const dots = TUTORIAL_STEPS.map((_, i) => `<span class="tut-dot ${i < idx ? 'done' : i === idx ? 'now' : ''}">${i < idx ? '✅' : i + 1}</span>`).join('');
    banner.innerHTML = `<div class="tut-head">${ar ? step[1] : step[2]} <button id="tutorialSkipBattle" class="chip btn">${ar ? 'تخطي التدريب' : 'Skip training'}</button></div>
      <div class="tut-hint">💡 ${ar ? step[3] : step[4]}</div>
      <div class="tut-dots">${dots}<span class="tut-stage">${ar ? 'المرحلة 1: الدمية الثابتة 🎯 ثم المعلم 🏫' : 'Stage 1: static dummy 🎯 then teacher 🏫'}</span></div>`;
    const skip = $('#tutorialSkipBattle'); if (skip) skip.onclick = () => { profile.trainingStage = Math.max(profile.trainingStage || 0, 1); profile.tutorialStep = TUTORIAL_STEPS.length; saveProfile(); renderTutorialBanner(); };
  } else if (inTeacher) {
    banner.innerHTML = `<div class="tut-head">🏫 ${ar ? 'المرحلة 2: ضد المعلم رينجي' : 'Stage 2: vs Teacher Renji'}</div>
      <div class="tut-hint">💡 ${ar ? 'طبّق ما تعلمته: هجوم، شحن، نينجتسو بالأختام، ودفاع. المعلم يضرب بلطف ويعالجك إن ضعفت — الهدف أن تتعلم، لا أن تخسر.' : 'Use what you learned: attack, charge, ninjutsu with seals, and defend. The teacher strikes gently and heals you if weak — the goal is learning, not losing.'}</div>
      <div class="tut-dots"><span class="tut-dot done">✅</span><span class="tut-dot now">2</span><span class="tut-stage">${ar ? 'بعد المعلم: تُفتح القصة والمهام والأونلاين 📖' : 'After the teacher: story, missions and online unlock 📖'}</span></div>`;
  }
}
function advanceTutorial(actionType) {
  if (!state || state.missionId !== 'training' || profile.tutorialDone) return;
  const step = TUTORIAL_STEPS[profile.tutorialStep || 0];
  if (!step || step[0] !== actionType) return;
  profile.tutorialStep = (profile.tutorialStep || 0) + 1;
  if (profile.tutorialStep >= TUTORIAL_STEPS.length) profile.trainingStage = Math.max(profile.trainingStage || 0, 1);
  saveProfile(); renderTutorialBanner();
}


function renderProfile() {
  const box = $('#profileBody'); if (!box) return;
  const ar = lang === 'ar';
  const pts = profile.elementPoints;
  const earned = Math.max(0, (profile.level - 1) * 3);
  const spent = Object.values(pts).reduce((a, b) => a + (b || 0), 0);
  const left = Math.max(0, earned - spent);
  const maxHp = 110 + profile.level * 14 + pts.water * 8 + pts.earth * 6;
  const maxCp = 55 + profile.level * 6 + pts.water * 2;
  const atk = Math.round((13 + profile.level * 2) * 1.15) + pts.fire;
  const def = 3 + Math.floor(profile.level / 2) + Math.floor(pts.earth / 2);
  const agility = 10 + Math.floor(profile.level / 3) + 3 + Math.floor(pts.lightning / 2) + Math.floor(pts.wind / 3);
  const crit = Math.round((0.20 + pts.lightning * 0.004) * 100);
  const dodge = Math.round((0.08 + pts.wind * 0.004) * 100);
  const xpNext = Math.pow(profile.level, 2) * 50;
  const petLevel = petLevelOf(profile.petXp);
  box.innerHTML = `<div class="profile-card">
    <div class="profile-main"><img src="${CUT[profile.gender === 'female' ? 'female' : 'male']}" alt="">
      <div><strong>${escapeHtml(profile.name || (ar ? 'نينجا جديد' : 'New Ninja'))}</strong>
      <p>${ELEMENTS[profile.element].icon} ${elName(profile.element)} • ${ar ? 'مستوى' : 'Level'} ${profile.level} • 🏆 ${profile.wins} • 🪙 ${profile.gold}</p>
      <div class="profile-bars">
        <label>HP ${maxHp}<span class="bar hp"><i style="width:100%"></i></span></label>
        <label>CP ${maxCp}<span class="bar chakra"><i style="width:100%"></i></span></label>
        <label>XP ${profile.xp}/${xpNext}<span class="bar xp"><i style="width:${Math.min(100, Math.round(profile.xp / xpNext * 100))}%"></i></span></label>
      </div>
      <p>⚔️ ${ar ? 'هجوم' : 'ATK'} ${atk} • 🛡️ ${ar ? 'دفاع' : 'DEF'} ${def} • 🏃 ${ar ? 'رشاقة' : 'Agility'} ${agility} • 💥 ${ar ? 'نقدي' : 'Crit'} ${crit}% • 💨 ${ar ? 'تفادٍ' : 'Dodge'} ${dodge}%</p>
      <p>🦊 ${ar ? 'لوما' : 'Luma'}: ${profile.level >= 5 ? (ar ? 'مستوى' : 'Lv') + ' ' + petLevel : '🔒 Lv5'} • 📖 ${ar ? 'القصة' : 'Story'} ${profile.storyCompleted.length}/10</p></div>
    </div>
    <h3>✨ ${ar ? 'نقاط العناصر' : 'Element points'} — ${ar ? 'المتبقي' : 'Left'}: ${left} <small>(${ar ? 'تكسب 3 نقاط كل مستوى' : 'earn 3 points per level'})</small></h3>
    <div class="element-points">${Object.entries(ELEMENTS).map(([id, e]) => `<div class="element-point">
      <span>${e.icon} ${elName(id)}</span><strong>${pts[id] || 0}</strong>
      <button class="pick" data-point-minus="${id}" ${pts[id] <= 0 ? 'disabled' : ''}>−</button>
      <button class="pick" data-point-plus="${id}" ${left <= 0 ? 'disabled' : ''}>+</button>
      <small>${{fire:ar?'هجوم +1':'ATK +1',water:ar?'HP/CP':'HP/CP',lightning:ar?'سرعة/نقدي':'Speed/crit',earth:ar?'دفاع/HP':'DEF/HP',wind:ar?'تفادٍ/سرعة':'Dodge/speed'}[id]}</small>
    </div>`).join('')}</div>
    <div class="profile-bottom-menu">
      <button data-profile-go="profile">👤<span>${ar ? 'الملف' : 'Profile'}</span></button>
      <button data-profile-go="pets">🦊<span>${ar ? 'الحيوانات' : 'Pets'}</span></button>
      <button data-profile-go="gear">🎒<span>${ar ? 'المعدات' : 'Gear'}</span></button>
      <button data-profile-go="jutsu">🤟<span>${ar ? 'الجتسو' : 'Jutsu'}</span></button>
      <button data-profile-go="talent">🌳<span>${ar ? 'الموهبة' : 'Talent'}</span></button>
      <button data-profile-go="option">⚙️<span>${ar ? 'الخيارات' : 'Option'}</span></button>
    </div>
  </div>`;
  box.querySelectorAll('[data-point-plus]').forEach(b => b.onclick = () => { if (left <= 0) return; profile.elementPoints[b.dataset.pointPlus] += 1; saveProfile(); renderProfile(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-point-minus]').forEach(b => b.onclick = () => { const id = b.dataset.pointMinus; if (profile.elementPoints[id] <= 0) return; profile.elementPoints[id] -= 1; saveProfile(); renderProfile(); AudioFX.sfx('tap'); });
  box.querySelectorAll('[data-profile-go]').forEach(b => b.onclick = () => {
    const k = b.dataset.profileGo;
    if (k === 'profile') $('#profileSection').scrollIntoView({ behavior: 'smooth' });
    else if (k === 'pets') $('#petGarden').scrollIntoView({ behavior: 'smooth' });
    else if (k === 'gear') { if (window.MetaUI) MetaUI.open('bag'); }
    else if (k === 'jutsu' || k === 'talent') { renderSkillTree(); show('skills'); }
    else if (k === 'option') $('#settingsPanel').classList.toggle('hidden');
  });
}


let missionRoomTab = 'story';
let missionRoomPage = 0;
function renderMissionRoom() {
  const box = $('#missionRoomBody'); if (!box) return;
  const ar = lang === 'ar';
  const dailyMission = SOLO_MISSIONS[new Date().getDate() % SOLO_MISSIONS.length];
  const gradeOf = m => m.stage <= 2 ? 'C' : m.stage <= 4 ? 'B' : 'A';
  const gradeLevel = { C: 1, B: 3, A: 5 };
  let missions = [];
  if (missionRoomTab === 'story') missions = STORY_CHAPTERS.map(ch => { const m = SOLO_MISSIONS.find(x => x.id === ch.mission); return { ...m, title: ar ? ch.title : ch.titleEn, locked: ch.n > (profile.storyChapter || 1), lockText: ar ? 'أكمل الفصل السابق' : 'Finish previous chapter', chapter: ch.n }; });
  else if (missionRoomTab === 'daily') missions = [{ ...dailyMission, title: (ar ? 'المهمة اليومية: ' : 'Daily: ') + (ar ? dailyMission.name : dailyMission.nameEn) }];
  else if (missionRoomTab === 'training') missions = [
    { stage: 0, id: 'training', name: 'دمية التدريب الثابتة', nameEn: 'Static Training Dummy', icon: '🎯', art: 'dummy', level: 1, xp: 30, gold: 40, title: ar ? 'تدريب 1: دمية ثابتة لا ترد' : 'Training 1: static dummy' },
    { stage: 0, id: 'teacher', name: 'المعلم رينجي', nameEn: 'Teacher Renji', icon: '🏫', art: 'teacher', level: 1, xp: 45, gold: 55, title: ar ? 'تدريب 2: ضد المعلم (يقاتل بلطف)' : 'Training 2: vs teacher (gentle)' },
  ];
  else if (missionRoomTab === 'hunting') missions = SOLO_MISSIONS.filter(m => m.hunt).map(m => ({ ...m, title: (ar ? '🏹 بيت الصيد — زعيم ' : '🏹 Hunting House — Boss ') + m.hunt + ': ' + (ar ? m.name : m.nameEn), locked: profile.level < m.level, lockText: (ar ? 'يفتح مستوى ' : 'Unlocks Lv') + m.level }));
  else if (missionRoomTab === 'special') missions = [{ ...SOLO_MISSIONS.find(m => m.id === 'dragon'), title: ar ? 'حدث خاص: تنين القمر الأسطوري' : 'Special Event: Legendary Moon Dragon' }, { ...dailyMission, title: ar ? 'حدث ضوء القمر اليومي' : 'Moonlight Daily Event' }];
  else missions = SOLO_MISSIONS.filter(m => !m.hunt && gradeOf(m) === missionRoomTab).map(m => ({ ...m, title: (ar ? 'درجة ' : 'Grade ') + missionRoomTab + ': ' + (ar ? m.name : m.nameEn), locked: profile.level < gradeLevel[missionRoomTab], lockText: (ar ? 'يفتح مستوى ' : 'Unlocks Lv') + gradeLevel[missionRoomTab] }));
  const pageSize = 4;
  const pages = Math.max(1, Math.ceil(missions.length / pageSize));
  missionRoomPage = Math.min(missionRoomPage, pages - 1);
  const pageMissions = missions.slice(missionRoomPage * pageSize, missionRoomPage * pageSize + pageSize);
  const tabs = [['story','📖 '+(ar?'القصة':'Story')],['daily','🌅 '+(ar?'يومية':'Daily')],['special','🎉 '+(ar?'أحداث خاصة':'Special')],['training','🎯 '+(ar?'تدريب TP':'TP Training')],['C','📜 C'],['B','📜 B'],['A','📜 A'],['hunting','🏹 '+(ar?'بيت الصيد':'Hunting House')]];
  box.innerHTML = `
    <div class="recruit-slots">
      <div class="recruit-slot filled"><img src="${CUT[profile.gender === 'female' ? 'female' : 'male']}" alt=""><span>${escapeHtml(profile.name || (ar ? 'أنت' : 'You'))}</span><small>${ar ? 'القائد' : 'Leader'}</small></div>
      <button class="recruit-slot ${profile.soloCompanion ? 'filled' : ''}" id="recruitCompanion">${profile.soloCompanion ? `<img src="${ART[profile.soloCompanionId]}" alt="">` : '<span class="plus">+</span>'}<span>${ar ? 'استقطاب رفيق' : 'Recruit companion'}</span><small>${profile.soloCompanion ? (ar ? 'اختياري — مفعّل' : 'Optional — on') : (ar ? 'اختياري — مطفأ' : 'Optional — off')}</small></button>
      <button class="recruit-slot ${profile.soloPet ? 'filled' : ''}" id="recruitPet" ${profile.level < 5 ? 'disabled' : ''}>${profile.soloPet ? `<img src="${CUT['pet' + petStageOf(petLevelOf(profile.petXp))]}" alt="">` : '<span class="plus">+</span>'}<span>🦊 ${ar ? 'استقطاب لوما' : 'Recruit Luma'}</span><small>${profile.level < 5 ? '🔒 Lv5' : profile.soloPet ? (ar ? 'اختياري — مفعّل' : 'Optional — on') : (ar ? 'اختياري — مطفأ' : 'Optional — off')}</small></button>
      <button class="recruit-slot" id="recruitFriend"><span class="plus">🌐</span><span>${ar ? 'صديق أونلاين' : 'Online friend'}</span><small>${ar ? 'اختياري تمامًا' : 'Fully optional'}</small></button>
    </div>
    <div class="mission-tabs">${tabs.map(([id,label]) => `<button class="pick ${missionRoomTab === id ? 'selected' : ''}" data-mission-tab="${id}">${label}</button>`).join('')}</div>
    <div class="mission-scroll-list">${pageMissions.map(m => `<div class="mission-scroll ${m.locked ? 'locked' : ''}">
      <img src="${CUT[m.art]}" alt=""><div><strong>${m.icon} ${m.title}</strong>
      <p>${ar ? 'مستوى مقترح' : 'Suggested Lv'} ${m.level} • ⭐ ${m.xp} XP • 🪙 ${m.gold} ${ar ? 'ذهب' : 'gold'} ${m.locked ? '• 🔒 ' + m.lockText : ''}</p></div>
      <button class="big ${m.locked ? 'ghost' : 'primary'}" data-room-mission="${m.id}" data-room-chapter="${m.chapter || ''}" ${m.locked || (!progressionUnlocked() && !['training','teacher'].includes(m.id)) ? 'disabled' : ''}>${m.locked ? '🔒' : '⚔️ ' + (ar ? 'ابدأ' : 'Start')}</button>
    </div>`).join('')}</div>
    <div class="actions"><button class="big ghost" id="missionPrev" ${missionRoomPage <= 0 ? 'disabled' : ''}>◀ ${ar ? 'السابق' : 'Prev'}</button><span>${missionRoomPage + 1}/${pages}</span><button class="big ghost" id="missionNext" ${missionRoomPage >= pages - 1 ? 'disabled' : ''}>${ar ? 'التالي' : 'Next'} ▶</button>
    <button class="big coop" id="missionWorldBtn">🗺️ ${ar ? 'العالم والمهام اليومية' : 'World & quests'}</button></div>`;
  box.querySelectorAll('[data-mission-tab]').forEach(b => b.onclick = () => { missionRoomTab = b.dataset.missionTab; missionRoomPage = 0; renderMissionRoom(); });
  const prev = $('#missionPrev'); if (prev) prev.onclick = () => { missionRoomPage -= 1; renderMissionRoom(); };
  const next = $('#missionNext'); if (next) next.onclick = () => { missionRoomPage += 1; renderMissionRoom(); };
  box.querySelectorAll('[data-room-mission]').forEach(b => b.onclick = () => {
    const id = b.dataset.roomMission;
    if (b.dataset.roomChapter) { openStoryDialogue(Number(b.dataset.roomChapter)); $('#storySection').scrollIntoView({ behavior: 'smooth' }); return; }
    if (id === 'training') { if (profile.tutorialDone) { profile.tutorialDone = false; profile.trainingStage = 0; } profile.tutorialStep = 0; }
    if (id === 'teacher' && profile.tutorialDone) { profile.tutorialDone = false; profile.trainingStage = 1; }
    profile.soloMission = id; saveProfile();
    const mission = SOLO_MISSIONS.find(m => m.id === id);
    createRoom('solo', mission ? mission.stage : 0, { missionId: id });
  });
  $('#recruitCompanion').onclick = () => { profile.soloCompanion = !profile.soloCompanion; if (profile.soloCompanion) profile.soloPet = false; saveProfile(); renderMissionRoom(); renderSolo(); };
  const petBtn = $('#recruitPet'); if (petBtn) petBtn.onclick = () => { profile.soloPet = !profile.soloPet; if (profile.soloPet) profile.soloCompanion = false; saveProfile(); renderMissionRoom(); renderSolo(); renderPetGarden(); };
  $('#recruitFriend').onclick = () => $('#createCoopBtn').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#missionWorldBtn').onclick = () => { if (window.MetaUI) MetaUI.open('world'); };
}


function applyProgressionLocks() {
  const unlocked = progressionUnlocked();
  const ar = lang === 'ar';
  const lockedKeys = ['solo', 'world', 'arena', 'online', 'clan'];
  document.querySelectorAll('[data-lobby]').forEach(el => {
    const locked = !unlocked && lockedKeys.includes(el.dataset.lobby);
    el.classList.toggle('locked-building', locked);
    el.title = locked ? (ar ? '🔒 أكمل تدريب الأكاديمية أولًا' : '🔒 Complete academy training first') : '';
    let badge = el.querySelector('.lock-badge');
    if (locked && !badge) { badge = document.createElement('span'); badge.className = 'lock-badge'; badge.textContent = '🔒'; el.appendChild(badge); }
    if (!locked && badge) badge.remove();
  });
  ['createArenaBtn', 'createCoopBtn', 'createTeamBtn'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) { btn.disabled = !unlocked; btn.title = unlocked ? '' : (ar ? 'يفتح بعد تدريب الأكاديمية' : 'Unlocks after academy training'); }
  });
  const noteId = 'progressionLockNote';
  let note = document.getElementById(noteId);
  if (!unlocked && !note) {
    note = document.createElement('div'); note.id = noteId; note.className = 'progression-lock-note';
    const training = $('#trainingSection'); if (training) training.prepend(note);
  }
  if (note) {
    note.classList.toggle('hidden', unlocked);
    note.innerHTML = unlocked ? '' : `🔒 <strong>${ar ? 'ابدأ بتدريب الأكاديمية' : 'Start with academy training'}</strong> — ${ar ? 'بعده تُفتح القصة والمهام والأرينا والأونلاين والعشيرة بحرية كاملة. يمكنك تخطي التدريب إن كنت خبيرًا.' : 'then story, missions, arena, online and clan unlock with full freedom. Experienced players may skip training.'}`;
  }
}

function applyQuality(q) {
  q = ['low', 'medium', 'high'].includes(q) ? q : 'high';
  localStorage.setItem('shinobi-quality', q);
  document.body.dataset.quality = q;
  document.body.classList.toggle('quality-low', q === 'low');
  if (q === 'low') document.body.classList.add('fx-off');
  const sel = $('#qualitySel'); if (sel) sel.value = q;
}
const INTRO_STEPS = [
  ['🏯 القرية: اضغط المباني للتنقل — الأكاديمية للتدريب، غرفة المهام للقصة، الأرينا للقتال، و🌍 للعالم المفتوح.', '🏯 Village: tap buildings — Academy to train, Mission Room for story, Arena to fight, 🌍 for the open world.'],
  ['⚔️ المعركة: الأزرار الدائرية تحت هي حركاتك. هجوم، شحن شاكرا 🔵، نينجتسو، تايجتسو، دفاع، جرعة. الزر المعطل يشرح سببه عند لمسه.', '⚔️ Battle: round buttons below are your moves. Attack, charge chakra 🔵, ninjutsu, taijutsu, defend, potion. Disabled buttons explain why.'],
  ['👐 الأختام: عند النينجتسو نفّذ ترتيب الأختام المعروض بسرعة. Perfect = قوة أكبر! راقب شريط الوقت.', '👐 Seals: during ninjutsu, input the shown seal sequence fast. Perfect = more power! Watch the timer.'],
  ['❤️ الصحة HP خضراء ثم صفراء ثم حمراء. 🔵 الشاكرا CP تُصرف على المهارات وتُشحن بالشحن. اهزم العدو قبل أن تسقط!', '❤️ HP goes green → yellow → red. 🔵 Chakra CP pays for skills; charge to refill. Beat the foe before you fall!'],
  ['👥 الأونلاين: أنشئ غرفة وشارك الرمز، أو ادخل العالم المفتوح لترى لاعبين حقيقيين وتكوّن فريقًا وتجمع الكنوز.', '👥 Online: create a room and share the code, or enter the open world to see real players, party up and collect treasure.'],
];
function maybeTutorial() {
  if (localStorage.getItem('shinobi-tutorial-done') === '1') return;
  const ov = $('#tutorialOverlay'); if (!ov) return;
  let step = 0;
  const renderStep = () => { $('#tutorialStepText').textContent = (lang === 'ar' ? INTRO_STEPS[step][0] : INTRO_STEPS[step][1]) + ` (${step + 1}/${INTRO_STEPS.length})`; $('#tutorialNext').textContent = step === INTRO_STEPS.length - 1 ? (lang === 'ar' ? 'ابدأ اللعب 🥷' : 'Start playing 🥷') : (lang === 'ar' ? 'التالي ▶' : 'Next ▶'); };
  ov.classList.remove('hidden'); renderStep();
  const done = () => { localStorage.setItem('shinobi-tutorial-done', '1'); ov.classList.add('hidden'); };
  $('#tutorialNext').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); step += 1; if (step >= INTRO_STEPS.length) done(); else renderStep(); };
  $('#tutorialSkip').onclick = done;
}
function init() {
  applyQuality(localStorage.getItem('shinobi-quality') || 'high');
  if ('requestIdleCallback' in window) requestIdleCallback(() => preloadArt(), { timeout: 4000 }); else setTimeout(preloadArt, 1500);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (AudioFX.musicTimer) clearInterval(AudioFX.musicTimer); AudioFX.musicTimer = null; const m = AudioFX.mode; AudioFX.mode = null; AudioFX._resumeMode = m; }
    else if (AudioFX._resumeMode) AudioFX.music(AudioFX._resumeMode);
  });
  const qSel = $('#qualitySel'); if (qSel) qSel.addEventListener('change', () => applyQuality(qSel.value));
  const lr = $('#loadingRetry'); if (lr) lr.onclick = () => { try { if (ws) ws.close(); } catch {} ws = null; setLoading(false); toast(lang === 'ar' ? 'جرّب الضغط على العب مرة أخرى' : 'Tap Play to try again'); };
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
  const teamBtn2 = $('#createTeamBtn'); if (teamBtn2) teamBtn2.onclick = () => { if (!progressionUnlocked()) { toast(lang === 'ar' ? '🔒 أكمل تدريب الأكاديمية أولًا' : '🔒 Complete academy training first'); return; } createRoom('team'); };
  $('#joinBtn').onclick = () => joinRoom($('#joinCodeInput').value);
  $('#joinCodeInput').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(e.target.value); });
  $('#skillTreeBtn').onclick = () => { renderSkillTree(); show('skills'); };
  $('#skillsBackBtn').onclick = () => show(state ? (state.phase === 'lobby' ? 'room' : 'battle') : 'home');
  $('#readyBtn').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); const me = myPlayer(); send({ type: 'ready', ready: !(me && me.ready) }); };
  $('#leaveBtn').onclick = leaveRoom;
  $('#backHomeBtn').onclick = leaveRoom; const vb = $('#battleVillageBtn'); if (vb) vb.onclick = leaveRoom;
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
    if (!progressionUnlocked() && ['solo','world','arena','online','clan'].includes(k)) { toast(lang === 'ar' ? '🔒 أكمل تدريب الأكاديمية أولًا — أو تخطَّه إن كنت خبيرًا.' : '🔒 Complete academy training first — or skip it if experienced.'); scrollTo('#trainingSection'); return; }
    const scrollTo = sel => { const el = $(sel); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    if (k === 'solo') scrollTo('#storySection');
    else if (k === 'summons') scrollTo('#petGarden');
    else if (k === 'world') scrollTo('#missionRoom');
    else if (k === 'online') scrollTo('#createCoopBtn');
    else if (k === 'arena') $('#createArenaBtn').click();
    else if (k === 'team') scrollTo('#companionGrid');
    else if (k === 'skills') scrollTo('#trainingSection');
    else if (k === 'settings') $('#settingsPanel').classList.toggle('hidden');
    else if (k === 'openworld') { show('world'); if (window.ShinobiWorld) ShinobiWorld.start(); }
    else if (window.MetaUI) MetaUI.open(k);
  });
  const enterVillage = () => { AudioFX.ensure(); AudioFX.sfx('win'); show('home'); AudioFX.music('lobby'); maybeTutorial(); };
  $('#playBtn').onclick = enterVillage;
  $('#guestBtn').onclick = enterVillage;
  $('#splashLoginBtn').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); if (window.MetaUI) MetaUI.open('account'); };
  const ssb=$('#splashSettingsBtn'); if(ssb) ssb.onclick=()=>{AudioFX.ensure();AudioFX.sfx('tap');$('#settingsPanel').classList.toggle('hidden');};
  $('#howBtn').onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); $('#howCards').classList.toggle('hidden'); };
  const fxBtn = $('#fxToggleBtn');
  const applyFx = () => { const off = localStorage.getItem('shinobi-fx-off') === '1'; document.body.classList.toggle('fx-off', off); if (fxBtn) fxBtn.textContent = off ? '✨ مؤثرات: إيقاف' : '✨ مؤثرات: تشغيل'; };
  if (fxBtn) fxBtn.onclick = () => { localStorage.setItem('shinobi-fx-off', localStorage.getItem('shinobi-fx-off') === '1' ? '0' : '1'); applyFx(); };
  applyFx();
  const sealCancel = $('#sealCancelBtn'); if (sealCancel) sealCancel.onclick = () => send({ type: 'seal_cancel' });
  const worldExit = $('#worldExitBtn'); if (worldExit) worldExit.onclick = () => { if (window.ShinobiWorld) ShinobiWorld.stop(); show('home'); };
  document.querySelectorAll('[data-w]').forEach(b => {
    const w = b.dataset.w;
    const on = e => { e.preventDefault(); if (!window.ShinobiWorld) return; if (w === 'left') ShinobiWorld.keys.left = true; else if (w === 'right') ShinobiWorld.keys.right = true; else if (w === 'dash') ShinobiWorld.keys.dash = true; else if (w === 'jump') ShinobiWorld.jump(); else if (w === 'interact') ShinobiWorld.interact(); };
    const off = () => { if (!window.ShinobiWorld) return; if (w === 'left') ShinobiWorld.keys.left = false; if (w === 'right') ShinobiWorld.keys.right = false; if (w === 'dash') ShinobiWorld.keys.dash = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  });
  window.ShinobiWorldReward = msg => { if (!(window.MetaUI && MetaUI.account)) { profile.gold += msg.gold || 0; profile.xp += msg.xp || 0; saveProfile(); renderProfileChip(); } };
  window.ShinobiWorldBattle = missionId => { const m = SOLO_MISSIONS.find(x => x.id === missionId); profile.soloMission = missionId; saveProfile(); createRoom('solo', m ? m.stage : 1, { missionId }); };
  renderPreview();
  show('splash');
  AudioFX.music('lobby');
}
function leaveRoom() {
  if (state && state.phase === 'battle' && !window.confirm(lang === 'ar' ? 'مغادرة المعركة الآن؟ ستخسر هذه المواجهة.' : 'Leave the battle now? You will lose this fight.')) return;
  send({ type: 'leave' });
  sessionStorage.removeItem('ninja-online-session');
  state = null; myId = null; selectedTarget = null; selectedAlly = null;
  render(); renderStory(); renderPetGarden(); renderTraining(); renderProfile(); renderMissionRoom(); applyProgressionLocks(); renderSolo();
}
document.addEventListener('DOMContentLoaded', init);
