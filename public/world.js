'use strict';
/* SHINOBI LEGENDS — Open World Alpha prototype (phase 1).
   Separate side-scrolling mode: village + training forest, movement/jump/
   double-jump/chakra dash, camera, parallax, NPC dialogue, wandering foes
   that hand off to the existing battle system. Original drawn scenery.
   Real-player presence in the world is a later phase (not faked here). */
(function () {
  const cv = () => document.getElementById('worldCanvas');
  const ZONES = {
    village: { w: 2600, sky: ['#7ec8f7', '#dff4ff'], far: '#8fb8d8', mid: '#e8a2c8', ground: '#5d9c59', path: '#cbb27a' },
    forest: { w: 2600, sky: ['#2e6b4f', '#bfe8c9'], far: '#3f7d5a', mid: '#2f6b46', ground: '#3c7a44', path: '#a98f5f' },
  };
  const NPCS = [
    { x: 420, name: 'المعلم رينجي', nameEn: 'Teacher Renji', icon: '🏫', text: 'أهلًا بك في قرية ضوء القمر! تدرّب في الأكاديمية ثم واجه قطاع الطرق عند الجسر.', textEn: 'Welcome to Moonlight Village! Train at the academy, then face the bandits at the bridge.' },
    { x: 1150, name: 'بائعة الأدوات ساكي', nameEn: 'Tool Seller Saki', icon: '🛒', text: 'جرعات وأسلحة في المتجر من القرية الرئيسية. احمل دائمًا جرعة قبل المهمة!', textEn: 'Potions and weapons are in the village shop. Always carry a potion!' },
    { x: 1900, name: 'حارس البوابة غورو', nameEn: 'Gate Guard Goro', icon: '⛩️', text: 'بوابة غابة التدريب على يمينك. احذر الذئاب الظلية هناك.', textEn: 'The training forest gate is to your right. Beware the shadow wolves.' },
  ];
  const FOES = [
    { x: 700, name: 'ذئب ظلي', nameEn: 'Shadow Wolf', mission: 'wolf', icon: '🐺' },
    { x: 1500, name: 'قاطع طريق', nameEn: 'Bandit', mission: 'bandit', icon: '🗡️' },
    { x: 2150, name: 'لص الفوانيس', nameEn: 'Lantern Thief', mission: 'thief', icon: '🏮' },
  ];
  let running = false, raf = 0, zone = 'village';
  const P = { x: 200, y: 0, vx: 0, vy: 0, face: 1, jumps: 0, dashCd: 0, chakra: 100 };
  const keys = {};
  const heroImg = new Image(); heroImg.src = 'assets/cut/hero-male.webp';
  const PLATFORMS = [{ x: 600, y: 150, w: 220 }, { x: 1050, y: 210, w: 220 }, { x: 1600, y: 150, w: 240 }, { x: 2050, y: 220, w: 220 }];
  function groundY(h) { return h - 90; }
  function toastWorld(t) { const el = document.getElementById('worldToast'); if (el) { el.textContent = t; el.classList.remove('hidden'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 4200); } }
  function near(list, d) { return list.find(n => Math.abs(n.x - P.x) < (d || 90)); }
  function interact() {
    const ar = document.documentElement.lang !== 'en';
    if (zone === 'village' && P.x > ZONES.village.w - 220) { zone = 'forest'; P.x = 160; toastWorld(ar ? '🌲 غابة التدريب — أعداء متجولون! اقترب واضغط تفاعل للقتال' : '🌲 Training Forest — wandering foes! Approach and interact to fight'); return; }
    if (zone === 'forest' && P.x < 220) { zone = 'village'; P.x = ZONES.village.w - 300; toastWorld(ar ? '🏯 عدت إلى القرية' : '🏯 Back to the village'); return; }
    const npc = zone === 'village' ? near(NPCS) : null;
    if (npc) { toastWorld(npc.icon + ' ' + (ar ? npc.name : npc.nameEn) + ': ' + (ar ? npc.text : npc.textEn)); return; }
    const foe = zone === 'forest' ? near(FOES, 110) : null;
    if (foe && window.ShinobiWorldBattle) { stop(); window.ShinobiWorldBattle(foe.mission); return; }
    toastWorld(ar ? 'اقترب من شخصية أو بوابة ثم اضغط تفاعل' : 'Approach a character or gate, then interact');
  }
  function step() {
    const c = cv(); if (!c || !running) return;
    const ctx = c.getContext('2d');
    const W = c.width = c.clientWidth * (window.devicePixelRatio > 1 ? 1.5 : 1);
    const H = c.height = c.clientHeight * (window.devicePixelRatio > 1 ? 1.5 : 1);
    const gy = groundY(H), z = ZONES[zone];
    const speed = keys.shift ? 7.5 : 4.6;
    P.vx = (keys.left ? -speed : 0) + (keys.right ? speed : 0);
    if (P.vx) P.face = Math.sign(P.vx);
    if (keys.dash && P.dashCd <= 0 && P.chakra >= 20) { P.vx = P.face * 17; P.chakra -= 20; P.dashCd = 50; }
    P.dashCd = Math.max(0, P.dashCd - 1); P.chakra = Math.min(100, P.chakra + 0.35);
    P.vy += 0.65; P.x += P.vx; P.y += P.vy;
    let floor = gy;
    for (const pl of PLATFORMS) if (P.x > pl.x && P.x < pl.x + pl.w && P.vy >= 0 && gy - P.y >= pl.y - 26 && gy - P.y <= pl.y + 30) floor = gy - pl.y;
    if (P.y >= floor) { P.y = floor; P.vy = 0; P.jumps = 0; }
    P.x = Math.max(40, Math.min(z.w - 40, P.x));
    const cam = Math.max(0, Math.min(z.w - W, P.x - W / 2));
    const grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, z.sky[0]); grad.addColorStop(1, z.sky[1]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // parallax mountains + sakura/trees
    ctx.fillStyle = z.far;
    for (let i = 0; i < 8; i++) { const x = i * 420 - (cam * 0.25 % 420); ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + 210, gy - 300); ctx.lineTo(x + 420, gy); ctx.fill(); }
    ctx.fillStyle = z.mid;
    for (let i = 0; i < 14; i++) { const x = i * 240 - (cam * 0.55 % 240); ctx.beginPath(); ctx.arc(x + 60, gy - 150, 62, 0, 7); ctx.fill(); ctx.fillRect(x + 54, gy - 150, 12, 150); }
    // buildings / torii (village) or bamboo (forest)
    for (let i = 0; i < 7; i++) {
      const x = 260 + i * 380 - cam; if (x < -320 || x > W + 80) continue;
      if (zone === 'village') {
        ctx.fillStyle = '#f3e2c2'; ctx.fillRect(x, gy - 150, 190, 150);
        ctx.fillStyle = '#7a3b2e'; ctx.beginPath(); ctx.moveTo(x - 24, gy - 150); ctx.lineTo(x + 95, gy - 225); ctx.lineTo(x + 214, gy - 150); ctx.fill();
        ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + 28, gy - 112, 42, 52); ctx.fillRect(x + 118, gy - 112, 42, 52);
        ctx.fillStyle = '#5b3a29'; ctx.fillRect(x + 78, gy - 92, 36, 92);
      } else {
        ctx.fillStyle = '#2e7d4f'; for (let b = 0; b < 5; b++) ctx.fillRect(x + b * 34, gy - 300 - (b % 3) * 40, 13, 300 + (b % 3) * 40);
      }
    }
    // torii gate at zone edge
    const gx = (zone === 'village' ? z.w - 180 : 120) - cam;
    ctx.fillStyle = '#c0392b'; ctx.fillRect(gx, gy - 230, 16, 230); ctx.fillRect(gx + 120, gy - 230, 16, 230); ctx.fillRect(gx - 26, gy - 252, 190, 20); ctx.fillRect(gx - 8, gy - 196, 154, 14);
    // ground + path + platforms
    ctx.fillStyle = z.ground; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = z.path; ctx.fillRect(0, gy + 8, W, 26);
    ctx.fillStyle = '#8a5a33'; for (const pl of PLATFORMS) ctx.fillRect(pl.x - cam, gy - pl.y, pl.w, 14);
    const drawChar = (x, y, img, icon, name, flip) => {
      const sx = x - cam; if (sx < -120 || sx > W + 120) return;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, gy + 12, 34, 9, 0, 0, 7); ctx.fill();
      if (img && img.complete && img.naturalWidth) { ctx.save(); ctx.translate(sx, y); ctx.scale(flip ? -1 : 1, 1); ctx.drawImage(img, -42, -118, 84, 118); ctx.restore(); }
      else { ctx.font = '54px serif'; ctx.textAlign = 'center'; ctx.fillText(icon, sx, y - 40); }
      ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,16,40,.72)'; const tw = ctx.measureText(name).width + 18; ctx.fillRect(sx - tw / 2, y - 152, tw, 26);
      ctx.fillStyle = '#fff'; ctx.fillText(name, sx, y - 133);
    };
    const ar = document.documentElement.lang !== 'en';
    if (zone === 'village') NPCS.forEach(n => drawChar(n.x, gy, null, n.icon, ar ? n.name : n.nameEn, false));
    else FOES.forEach((f, i) => drawChar(f.x + Math.sin(Date.now() / 700 + i * 2) * 46, gy, null, f.icon, ar ? f.name : f.nameEn, false));
    if (keys.dash || Math.abs(P.vx) > 9) { ctx.fillStyle = 'rgba(76,201,240,.5)'; ctx.beginPath(); ctx.ellipse(P.x - cam - P.face * 44, P.y - 58, 46, 30, 0, 0, 7); ctx.fill(); }
    drawChar(P.x, P.y, heroImg, '🥷', ar ? 'أنت' : 'You', P.face < 0);
    // HUD
    ctx.fillStyle = 'rgba(20,16,40,.72)'; ctx.fillRect(14, 14, 250, 58);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText((zone === 'village' ? '🏯 ' : '🌲 ') + (ar ? (zone === 'village' ? 'قرية ضوء القمر' : 'غابة التدريب') : (zone === 'village' ? 'Moonlight Village' : 'Training Forest')), 26, 40);
    ctx.fillStyle = '#4361ee'; ctx.fillRect(26, 50, 210 * P.chakra / 100, 12);
    ctx.strokeStyle = '#fff'; ctx.strokeRect(26, 50, 210, 12);
    raf = requestAnimationFrame(step);
  }
  function jump() { if (P.jumps < 2) { P.vy = P.jumps === 0 ? -15.5 : -13; P.jumps++; } }
  function start() { if (running) return; running = true; zone = 'village'; P.x = 200; P.y = 0; step(); toastWorld(document.documentElement.lang !== 'en' ? '🌍 العالم المفتوح (ألفا): تحرّك بالأسهم/الأزرار، اقفز مرتين، داش بالشاكرا، وتفاعل مع الشخصيات والبوابة' : '🌍 Open World Alpha: move, double-jump, chakra dash, interact with NPCs and the gate'); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  window.addEventListener('keydown', e => {
    if (!running) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keys.left = true;
    if (k === 'arrowright' || k === 'd') keys.right = true;
    if (k === 'shift') keys.shift = true;
    if (k === ' ') { e.preventDefault(); jump(); }
    if (k === 'e') interact();
    if (k === 'q') keys.dash = true;
  });
  window.addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    if (k === 'arrowright' || k === 'd') keys.right = false;
    if (k === 'shift') keys.shift = false;
    if (k === 'q') keys.dash = false;
  });
  window.ShinobiWorld = { start, stop, interact, jump, keys, _state: () => ({ zone, x: Math.round(P.x), running }) };
})();
