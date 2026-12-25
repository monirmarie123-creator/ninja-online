'use strict';
/* SHINOBI LEGENDS — Open World Alpha prototype (phase 1).
   Separate side-scrolling mode: village + training forest, movement/jump/
   double-jump/chakra dash, camera, parallax, NPC dialogue, wandering foes
   that hand off to the existing battle system. Original drawn scenery.
   Real-player presence via existing WebSocket: server-validated position/zone, interpolation, party/chat, exploration collectibles. */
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
  let myWorldId = null, remotes = new Map(), objects = [], party = null, lastSent = 0, chatLog = [];
  const ar = () => document.documentElement.lang !== 'en';
  function wsend(obj) { if (typeof send === 'function') send(obj); }
  function renderPanel() {
    const pl = document.getElementById('worldPlayers');
    if (pl) {
      const list = [...remotes.values()];
      pl.innerHTML = '<strong>' + (ar() ? '🌍 لاعبون حقيقيون هنا: ' : '🌍 Real players here: ') + (list.length + 1) + '</strong>' +
        list.map(r => `<div class="wp-row"><span>🥷 ${r.name} Lv${r.level}</span><span><button data-wp-invite="${r.id}">👥 ${ar() ? 'فريق' : 'Party'}</button><button data-wp-mute="${r.id}">🔇</button></span></div>`).join('');
      pl.querySelectorAll('[data-wp-invite]').forEach(b => b.onclick = () => wsend({ type: 'world_party_invite', targetId: b.dataset.wpInvite }));
      pl.querySelectorAll('[data-wp-mute]').forEach(b => b.onclick = () => wsend({ type: 'world_mute', targetId: b.dataset.wpMute }));
    }
    const pi = document.getElementById('worldPartyInfo');
    if (pi) pi.innerHTML = party ? '<strong>👥 ' + (ar() ? 'فريقك' : 'Your party') + ' (' + party.members.length + '/4):</strong> ' + party.members.map(m => m.name + (m.id === party.leaderId ? ' 👑' : '')).join('، ') : (ar() ? '👥 لا فريق — ادعُ لاعبًا من القائمة' : '👥 No party — invite a player above');
    const cl = document.getElementById('worldChatLog');
    if (cl) { cl.innerHTML = chatLog.slice(-8).map(m => `<div>${m.channel === 'party' ? '👥' : '🌍'} <strong>${m.fromName}:</strong> ${m.text}</div>`).join(''); cl.scrollTop = 1e6; }
    const map = document.getElementById('worldMap');
    if (map && !map.classList.contains('hidden')) {
      const pct = x => Math.round(100 * x / 2600);
      map.innerHTML = `<h3>🗺️ ${ar() ? 'خريطة العالم' : 'World Map'}</h3>
        <div class="wmap-zone ${zone === 'village' ? 'here' : ''}">🏯 ${ar() ? 'قرية ضوء القمر' : 'Moonlight Village'} ${zone === 'village' ? '📍' + pct(P.x) + '%' : ''}<span>⛩️ →</span></div>
        <div class="wmap-zone ${zone === 'forest' ? 'here' : ''}">🌲 ${ar() ? 'غابة التدريب' : 'Training Forest'} ${zone === 'forest' ? '📍' + pct(P.x) + '%' : ''}<span>🐺 👹</span></div>
        <div class="wmap-zone locked">🏔️ ${ar() ? 'الجبال المتجمدة — قريبًا' : 'Frozen Mountains — soon'} 🔒</div>
        <div class="wmap-zone locked">🏜️ ${ar() ? 'الصحراء المنسية — قريبًا' : 'Forgotten Desert — soon'} 🔒</div>
        <div class="wmap-zone locked">🕳️ ${ar() ? 'الكهوف السرية — قريبًا' : 'Secret Caves — soon'} 🔒</div>
        ${party ? '<div>👥 ' + party.members.map(m => m.name + ' (' + m.zone + ' ' + pct(m.x) + '%)').join('، ') + '</div>' : ''}`;
    }
  }
  function onMessage(msg) {
    if (msg.type === 'world_joined') { myWorldId = msg.id; objects = msg.objects || []; applyPlayers(msg.players); renderPanel(); return true; }
    if (msg.type === 'world_state') { if (msg.zone === zone) { objects = msg.objects || objects; applyPlayers(msg.players); renderPanel(); } return true; }
    if (msg.type === 'world_chat') { chatLog.push(msg); renderPanel(); return true; }
    if (msg.type === 'world_party') { party = msg.party; renderPanel(); return true; }
    if (msg.type === 'world_party_invite') {
      if (window.confirm((ar() ? '👥 ' + msg.fromName + ' يدعوك لفريقه. قبول؟' : '👥 ' + msg.fromName + ' invites you to their party. Accept?'))) wsend({ type: 'world_party_accept', partyId: msg.partyId });
      else wsend({ type: 'world_party_reject', partyId: msg.partyId });
      return true;
    }
    if (msg.type === 'world_collected') {
      toastWorld('🎁 ' + (ar() ? msg.name : msg.nameEn) + ': +' + msg.gold + ' 🪙 +' + msg.xp + ' ⭐');
      if (window.AudioFX) AudioFX.sfx('collect');
      if (window.ShinobiWorldReward) window.ShinobiWorldReward(msg);
      return true;
    }
    return false;
  }
  function applyPlayers(list) {
    const seen = new Set();
    for (const r of list || []) {
      if (r.id === myWorldId) continue;
      seen.add(r.id);
      const ex = remotes.get(r.id);
      if (ex) { ex.tx = r.x; ex.ty = r.y; ex.face = r.face; ex.state = r.state; ex.name = r.name; ex.level = r.level; ex.partyId = r.partyId; }
      else remotes.set(r.id, { ...r, x: r.x, tx: r.x, ty: r.y });
    }
    for (const id of [...remotes.keys()]) if (!seen.has(id)) remotes.delete(id);
  }
  const P = { x: 200, y: 0, vx: 0, vy: 0, face: 1, jumps: 0, dashCd: 0, chakra: 100 };
  const keys = {};
  const heroImg = new Image(); heroImg.src = 'assets/cut/hero-male.webp';
  const PLATFORMS = [{ x: 600, y: 150, w: 220 }, { x: 1050, y: 210, w: 220 }, { x: 1600, y: 150, w: 240 }, { x: 2050, y: 220, w: 220 }];
  function groundY(h) { return h - 90; }
  function toastWorld(t) { const el = document.getElementById('worldToast'); if (el) { el.textContent = t; el.classList.remove('hidden'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 4200); } }
  function near(list, d) { return list.find(n => Math.abs(n.x - P.x) < (d || 90)); }
  function interact() {
    const ar = document.documentElement.lang !== 'en';
    const obj = objects.find(o => o.available && Math.abs(o.x - P.x) < 130);
    if (obj) { wsend({ type: 'world_collect', objectId: obj.id }); return; }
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
    for (const r of remotes.values()) { r.x += (r.tx - r.x) * 0.18; if (Math.abs(r.tx - r.x) < 0.5) r.x = r.tx; }
    if (Date.now() - lastSent > 100 && myWorldId) { lastSent = Date.now(); wsend({ type: 'world_move', zone, x: Math.round(P.x), y: Math.round(gy - P.y), face: P.face, state: Math.abs(P.vx) > 9 ? 'dash' : P.y < gy - 4 ? 'jump' : Math.abs(P.vx) > 5 ? 'run' : Math.abs(P.vx) > 0 ? 'walk' : 'idle' }); }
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
    for (const o of objects) if (o.available) { const sx = o.x - cam; if (sx > -60 && sx < W + 60) { ctx.font = '40px serif'; ctx.textAlign = 'center'; ctx.fillText(o.icon, sx, gy - 26 + Math.sin(Date.now() / 400) * 5); ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(ar() ? o.name : o.nameEn, sx, gy - 72); } }
    for (const r of remotes.values()) drawChar(r.x, gy - (r.ty || 0), heroImg, '🥷', '🥷 ' + r.name + ' Lv' + r.level + (party && r.partyId === party.id ? ' 👥' : ''), r.face < 0);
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
  function start() { if (running) return; running = true; zone = 'village'; P.x = 200; P.y = 0;
    if (typeof connect === 'function') connect().then(() => wsend({ type: 'world_join', player: (typeof playerPayload === 'function' ? playerPayload() : {}) })).catch(() => toastWorld(ar() ? '📴 لا اتصال — العالم دون لاعبين الآن' : '📴 Offline — no players right now'));
    bindPanel(); renderPanel(); step(); toastWorld(document.documentElement.lang !== 'en' ? '🌍 العالم المفتوح (ألفا): تحرّك بالأسهم/الأزرار، اقفز مرتين، داش بالشاكرا، وتفاعل مع الشخصيات والبوابة' : '🌍 Open World Alpha: move, double-jump, chakra dash, interact with NPCs and the gate'); }
  function stop() { if (running && myWorldId) wsend({ type: 'world_leave' }); myWorldId = null; remotes.clear(); party = null; running = false; cancelAnimationFrame(raf); }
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
  let panelBound = false;
  function bindPanel() {
    if (panelBound) return; panelBound = true;
    const sendChat = () => { const inp = document.getElementById('worldChatInput'); const ch = document.getElementById('worldChatChannel'); if (inp && inp.value.trim()) { wsend({ type: 'world_chat', channel: ch ? ch.value : 'world', text: inp.value.trim() }); inp.value = ''; } };
    const sb = document.getElementById('worldChatSend'); if (sb) sb.onclick = sendChat;
    const inp = document.getElementById('worldChatInput'); if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); e.stopPropagation(); });
    const lv = document.getElementById('worldPartyLeave'); if (lv) lv.onclick = () => wsend({ type: 'world_party_leave' });
    const pb = document.getElementById('worldPartyBattle'); if (pb) pb.onclick = () => { if (!party) { toastWorld(ar() ? '👥 كوّن فريقًا أولًا من قائمة اللاعبين' : '👥 Form a party first'); return; } stop(); wsend({ type: 'world_party_battle', missionId: 'wolf' }); };
    const mb = document.getElementById('worldMapBtn'); if (mb) mb.onclick = () => { const m = document.getElementById('worldMap'); if (m) { m.classList.toggle('hidden'); renderPanel(); } };
  }
  window.ShinobiWorld = { start, stop, interact, jump, keys, onMessage, _state: () => ({ zone, x: Math.round(P.x), running, remotes: remotes.size, party: party ? party.members.length : 0 }) };
})();
