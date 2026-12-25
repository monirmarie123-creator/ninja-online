'use strict';
/* SHINOBI LEGENDS meta hub: account, inventory/shop, world/quests, summons,
 * friends/clans/DMs, mail/achievements/titles, daily/events, PvP matchmaking. */
const MetaUI = (() => {
  let account = null, catalogs = null, tab = 'account', searchResults = [], clanList = [], leaderboard = [];
  let bagFilter = 'all', bagSort = 'rarity', compareUid = null;
  const L = (ar, en) => (lang === 'ar' ? ar : en);
  const nm = o => (lang === 'ar' ? o.name : (o.nameEn || o.name));
  const itemById = id => catalogs && catalogs.items.find(i => i.id === id);
  const rarityName = r => (lang === 'ar' ? (catalogs.rarityAr[r] || r) : r);
  const statsText = st => Object.entries(st || {}).map(([k, v]) =>
    `${{ attack: '⚔️', defense: '🛡️', hp: '❤️', chakra: '🔵', speed: '💨', crit: '🎯', dodge: '🌪️' }[k] || k} ${k === 'crit' || k === 'dodge' ? Math.round(v * 100) + '%' : v}`).join(' ');

  async function ensureWs() { await connect(); }
  async function meta(action, extra) { await ensureWs(); send(Object.assign({ type: 'meta', action }, extra || {})); }
  function open(which) {
    tab = which || tab;
    show('meta');
    render();
    if (!account) ensureWs().catch(() => {});
  }

  function onMessage(msg) {
    if (msg.type === 'account') {
      account = msg.account; catalogs = msg.catalogs || catalogs;
      if (msg.redeem) { AudioFX.ensure(); AudioFX.sfx('win'); showRedeemCelebration(msg.redeem); }
      if (account && Array.isArray(account.redeemedCodes)) {
        const left = guestCodes().filter(c => !account.redeemedCodes.includes(c));
        localStorage.setItem('shinobi-guest-codes', JSON.stringify(left));
      }
      if (msg.token) localStorage.setItem('shinobi-token', msg.token);
      if (!account) localStorage.removeItem('shinobi-token');
      if (account) {
        Object.assign(profile, {
          name: account.character.name, gender: account.character.gender, element: account.character.element,
          color: account.character.color, team: account.character.team, xp: account.xp, gold: account.gold, wins: account.wins,
        });
        saveProfile(); buildPickers(); renderPreview();
        applySettings(account.settings);
      }
      renderNav();
      if (!$('#screen-meta').classList.contains('hidden')) render();
      return true;
    }
    if (msg.type === 'search_results') { searchResults = msg.results; render(); return true; }
    if (msg.type === 'clan_list') { clanList = msg.clans; render(); return true; }
    if (msg.type === 'leaderboard') { leaderboard = msg.top; render(); return true; }
    if (msg.type === 'notify') { toast(lang === 'ar' ? msg.text : (msg.textEn || msg.text)); return true; }
    if (msg.type === 'dm') { toast(`💬 ${msg.fromName}: ${msg.text}`); return true; }
    if (msg.type === 'party_invite') {
      toast(`📨 ${msg.fromName} ${L('يدعوك لغرفة', 'invites you to room')} ${msg.code}`);
      $('#joinCodeInput').value = msg.code;
      return true;
    }
    if (msg.type === 'pvp_challenge') {
      if (window.confirm(`⚔️ ${msg.fromName} (Lv${msg.level}, 🏆${msg.rating}) ${L('يتحداك في PvP. قبول؟', 'challenges you to PvP. Accept?')}`)) meta('pvp_challenge_accept', { targetId: msg.from });
      else meta('pvp_challenge_reject', { targetId: msg.from });
      return true;
    }
    if (msg.type === 'matchmaking') {
      toast(msg.status === 'waiting' ? L('🔎 جارٍ البحث عن خصم...', '🔎 Searching for opponent...') : L('أُلغي البحث', 'Search cancelled'));
      render();
      return true;
    }
    return false;
  }

  function applySettings(s) {
    if (!s) return;
    document.body.dataset.quality = s.quality || 'high'; localStorage.setItem('shinobi-quality', s.quality || 'high'); document.body.classList.toggle('quality-low', s.quality === 'low'); if (s.quality === 'low') document.body.classList.add('fx-off');
    document.body.classList.toggle('no-anim', s.animations === false);
    const q = $('#qualitySel'); if (q) q.value = s.quality || 'high';
    const an = $('#animCheck'); if (an) an.checked = s.animations !== false;
    const no = $('#notifCheck'); if (no) no.checked = s.notifications !== false;
  }
  function pushSettings() {
    const settings = {
      quality: $('#qualitySel').value, animations: $('#animCheck').checked,
      notifications: $('#notifCheck').checked, lang,
      musicVol: AudioFX.musicVol, sfxVol: AudioFX.sfxVol, muted: AudioFX.muted,
    };
    applySettings(settings);
    if (account) meta('save_settings', { settings });
  }

  const TABS = [
    ['hq', '🏯', 'المقر والأكواد', 'Headquarters & Codes'],
    ['account', '👤', 'الحساب', 'Account'], ['bag', '🎒', 'الحقيبة والمتجر', 'Bag & Shop'],
    ['world', '🗺️', 'العالم والمهام', 'World & Quests'], ['summons', '🐉', 'الاستدعاءات', 'Summons'],
    ['social', '👥', 'الأصدقاء', 'Friends'], ['clan', '🛡️', 'العشيرة', 'Clan'],
    ['mail', '📬', 'البريد', 'Mail'], ['achievements', '🏅', 'الإنجازات', 'Achievements'],
    ['pvp', '🏆', 'التصنيف', 'Ranked PvP'], ['events', '🎉', 'الفعاليات', 'Events'],
  ];
  function renderNav() {
    const nav = $('#metaNav');
    if (!nav) return;
    const unread = account ? account.mail.filter(m => !m.read || (m.rewards && !m.claimed)).length : 0;
    nav.innerHTML = TABS.map(([id, icon, ar, en]) =>
      `<button class="chip btn meta-nav-btn" data-tab="${id}">${icon} ${L(ar, en)}${id === 'mail' && unread ? ` (${unread})` : ''}</button>`).join('')
      + (account ? `<span class="chip">👤 ${escapeHtml(account.username)} • 🪙 ${account.gold} • 🏆 ${account.rating}</span>` : `<span class="chip">${L('وضع الضيف', 'Guest mode')}</span>`);
    nav.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { AudioFX.ensure(); AudioFX.sfx('tap'); open(b.dataset.tab); }; });
  }

  function guestHtml() {
    return `<div class="meta-card">
      <h3>${L('سجّل دخولك لحفظ تقدمك على الخادم', 'Log in to save progress on the server')}</h3>
      <p class="sub">${L('الضيف يقدر يلعب، لكن الحساب يحفظ الذهب والمعدات والأصدقاء والعشيرة عبر الأجهزة.', 'Guests can play, but an account saves gold, gear, friends and clan across devices.')}</p>
      <label>${L('اسم المستخدم (إنجليزي)', 'Username')} <input id="authUser" maxlength="20" autocomplete="username"></label>
      <label>${L('كلمة السر', 'Password')} <input id="authPass" type="password" maxlength="64" autocomplete="current-password"></label>
      <div class="actions">
        <button class="big primary" id="loginBtn">${L('دخول', 'Log in')}</button>
        <button class="big" id="registerBtn">${L('إنشاء حساب', 'Register')}</button>
      </div></div>`;
  }
  function bindGuest() {
    const creds = () => ({ username: $('#authUser').value.trim(), password: $('#authPass').value });
    const login = $('#loginBtn'), reg = $('#registerBtn');
    if (login) login.onclick = async () => { await ensureWs(); send(Object.assign({ type: 'auth_login' }, creds())); };
    if (reg) reg.onclick = async () => {
      profile.name = $('#nameInput').value.trim() || profile.name;
      await ensureWs();
      send(Object.assign({ type: 'auth_register', guestCodes: guestCodes(), character: { name: profile.name, gender: profile.gender, element: profile.element, color: profile.color, team: profile.team } }, creds()));
    };
  }

  // Public promo codes (server re-validates for accounts; guests keep them locally)
  const GUEST_CODES = { 'MOONLIGHT2026': 500, 'SHINOBI-START': 300, 'BAMBOO-FEST': 250 };
  const guestCodes = () => { try { return JSON.parse(localStorage.getItem('shinobi-guest-codes') || '[]'); } catch { return []; } };
  function showRedeemCelebration(redeem) {
    const r = redeem.rewards || {};
    const tiles = [];
    if (r.gold) tiles.push(`<div class="reward-tile rarity-rare"><span>🪙</span><strong>${r.gold}</strong><small>${L('ذهب','Gold')}</small></div>`);
    if (r.gems) tiles.push(`<div class="reward-tile rarity-epic"><span>💎</span><strong>${r.gems}</strong><small>${L('جوهرة','Gems')}</small></div>`);
    if (r.xp) tiles.push(`<div class="reward-tile rarity-uncommon"><span>⭐</span><strong>${r.xp} XP</strong><small>${L('خبرة','XP')}</small></div>`);
    for (const it of (r.items || [])) { const id = typeof it === 'string' ? it : it.id; const qty = typeof it === 'string' ? 1 : (it.qty || 1); const item = itemById(id); if (item) tiles.push(`<div class="reward-tile rarity-${item.rarity}"><span>${item.icon}</span><strong>${nm(item)}${qty > 1 ? ' ×' + qty : ''}</strong><small>${rarityName(item.rarity)}</small></div>`); }
    if (r.summon && catalogs) { const s = catalogs.summons.find(x => x.id === r.summon); if (s) tiles.push(`<div class="reward-tile rarity-${s.rarity}"><span>${s.icon}</span><strong>${nm(s)}</strong><small>${rarityName(s.rarity)}</small></div>`); }
    let ov = document.getElementById('redeemOverlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'redeemOverlay'; document.body.appendChild(ov); }
    ov.innerHTML = `<div class="redeem-card"><div class="redeem-confetti">🎉 ✨ 🎊 ✨ 🎉</div>
      <h2>🎁 ${L('مبروك!', 'Congratulations!')}</h2>
      <p>${escapeHtml(lang === 'ar' ? redeem.title : redeem.titleEn)}</p>
      <div class="reward-row">${tiles.join('') || '🎁'}</div>
      <button class="big primary" id="redeemClaim">${L('استلام', 'Claim')} ✅</button></div>`;
    ov.classList.remove('hidden');
    document.getElementById('redeemClaim').onclick = () => { ov.classList.add('hidden'); AudioFX.sfx('tap'); };
  }
  function hqHtml() {
    const used = account ? (account.redeemedCodes || []) : guestCodes();
    return `<div class="meta-card hq-card">
      <h3>🏯 ${L('مقر قرية ضوء القمر', 'Moonlight Village Headquarters')}</h3>
      <p class="sub">${L('أدخل كود مكافأة لاستلام ذهب ومعدات واستدعاءات. كل كود يعمل مرة واحدة لكل حساب.', 'Enter a redeem code for gold, gear and summons. Each code works once per account.')}</p>
      <p>🎉 ${L('كود الاحتفال الحالي', 'Current celebration code')}: <strong class="code">MOONLIGHT2026</strong><br>
      <span class="sub">${L('طقم ناب القمر (نصل + عباءة + قلادة) + بومة ضوء القمر + 500 ذهب + 50 جوهرة', 'Moonfang set (blade + cloak + pendant) + Moonlight Owl + 500 gold + 50 gems')}</span></p>
      <div class="join-row">
        <input id="redeemInput" maxlength="32" placeholder="MOONLIGHT2026" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase">
        <button class="big primary" id="redeemBtn">🎁 ${L('استلام المكافأة', 'Redeem')}</button>
      </div>
      <p id="redeemMsg" class="sub" role="status"></p>
      ${used.length ? `<p class="sub">✅ ${L('أكواد مستعملة', 'Used codes')}: ${used.map(escapeHtml).join(' • ')}</p>` : ''}
      ${account ? '' : `<p class="sub">${L('كضيف: يُحفظ الكود على جهازك ويُضاف الذهب فورًا، وتُطبَّق المعدات والاستدعاء تلقائيًا عند إنشاء حساب.', 'As guest: the code is saved on your device, gold is added now, and gear/summon apply automatically when you register.')}</p>`}
      <div class="actions">
        <button class="big ghost" data-hq-go="world">🗺️ ${L('غرفة المهام', 'Mission room')}</button>
        <button class="big ghost" data-hq-go="bag">🛒 ${L('المتجر والمعدات', 'Shop & gear')}</button>
        <button class="big ghost" data-hq-go="summons">🐉 ${L('الاستدعاءات', 'Summons')}</button>
        <button class="big ghost" data-hq-go="events">🎉 ${L('الفعاليات', 'Events')}</button>
      </div></div>`;
  }
  function bindHq() {
    document.querySelectorAll('[data-hq-go]').forEach(b => { b.onclick = () => { tab = b.dataset.hqGo; render(); }; });
    const btn = $('#redeemBtn'), input = $('#redeemInput'), msg = $('#redeemMsg');
    if (!btn || !input) return;
    const submit = async () => {
      const code = input.value.trim().toUpperCase().replace(/\s+/g, '');
      if (!code) { msg.textContent = '⚠️ ' + L('اكتب الكود أولًا.', 'Type the code first.'); return; }
      AudioFX.ensure();
      if (account) { msg.textContent = '⏳ ' + L('جارٍ التحقق...', 'Checking...'); meta('redeem_code', { code }); return; }
      const used = guestCodes();
      if (used.includes(code)) { msg.textContent = '⚠️ ' + L('استعملت هذا الكود من قبل على هذا الجهاز.', 'You already used this code on this device.'); return; }
      if (!(code in GUEST_CODES)) { msg.textContent = '⚠️ ' + L('الكود غير صحيح. تأكد من كتابته كما هو.', 'Invalid code. Check the spelling.'); return; }
      used.push(code); localStorage.setItem('shinobi-guest-codes', JSON.stringify(used));
      profile.gold += GUEST_CODES[code]; saveProfile(); AudioFX.sfx('win');
      msg.textContent = `🎉 ${L('نجح! أُضيف', 'Success! Added')} 🪙${GUEST_CODES[code]} — ${L('أنشئ حسابًا لتطبيق المعدات والاستدعاء أيضًا.', 'register to also apply the gear and summon.')}`;
      showRedeemCelebration({ title: code, titleEn: code, rewards: { gold: GUEST_CODES[code] } });
    };
    btn.onclick = submit;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  }
  function render() {
    renderNav();
    const tabsEl = $('#metaTabs'), body = $('#metaBody'), title = $('#metaTitle');
    if (!tabsEl || !body) return;
    const cur = TABS.find(t => t[0] === tab) || TABS[0];
    title.textContent = `${cur[1]} ${L(cur[2], cur[3])}`;
    tabsEl.innerHTML = TABS.map(([id, icon, ar, en]) =>
      `<button class="chip btn ${id === tab ? 'selected' : ''}" data-tab="${id}">${icon} ${L(ar, en)}</button>`).join('');
    tabsEl.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; render(); }; });
    if (!account) { body.innerHTML = (tab === 'hq' ? hqHtml() : '') + guestHtml(); bindHq(); bindGuest(); return; }
    if (!catalogs) { body.innerHTML = `<p class="sub">${L('جارٍ التحميل...', 'Loading...')}</p>`; return; }
    body.innerHTML = ({
      hq: hqHtml,
      account: accountHtml, bag: bagHtml, world: worldHtml, summons: summonsHtml,
      social: socialHtml, clan: clanHtml, mail: mailHtml, achievements: achievementsHtml,
      pvp: pvpHtml, events: eventsHtml,
    }[tab] || accountHtml)();
    bindBody(); bindHq();
  }

  function accountHtml() {
    const a = account;
    return `<div class="meta-grid">
      <div class="meta-card"><h3>👤 ${escapeHtml(a.character.name)} ${a.equippedTitle ? `• ${escapeHtml(a.equippedTitle)}` : ''}</h3>
        <p>${L('المستوى', 'Level')} ${a.level} • ⭐ ${a.xp} XP • 🪙 ${a.gold} • 💎 ${a.gems}</p>
        <p>🏆 ${L('تصنيف', 'Rating')} ${a.rating} • ${L('انتصارات', 'Wins')} ${a.wins} • ${L('هزائم', 'Losses')} ${a.losses}</p>
        <p>⚔️ ${L('معارك', 'Battles')} ${a.stats.battles} • 👹 ${L('زعماء', 'Boss kills')} ${a.stats.bossKills} • 🤝 ${L('تعاوني', 'Co-op wins')} ${a.stats.coopWins}</p>
        <div class="actions">
          <button class="big" data-meta="sync_character">${L('مزامنة الشخصية الحالية', 'Sync current character')}</button>
          <button class="big ghost" id="logoutBtn">${L('تسجيل الخروج', 'Log out')}</button>
        </div></div>
      <div class="meta-card"><h3>🎖️ ${L('ألقابي', 'My titles')}</h3>
        ${a.titles.length ? a.titles.map(ti => `<button class="chip btn ${a.equippedTitle === ti ? 'selected' : ''}" data-title="${escapeHtml(ti)}">${escapeHtml(ti)}</button>`).join(' ') : `<p class="sub">${L('أكمل الإنجازات لكسب ألقاب.', 'Complete achievements to earn titles.')}</p>`}
      </div></div>`;
  }

  function bagHtml() {
    const a = account;
    const equippedUids = Object.values(a.equipment);
    let inv = a.inventory.map(e => ({ e, item: itemById(e.itemId) })).filter(x => x.item);
    if (bagFilter !== 'all') inv = inv.filter(x => x.item.slot === bagFilter);
    if (bagSort === 'rarity') inv.sort((x, y) => catalogs.rarities.indexOf(y.item.rarity) - catalogs.rarities.indexOf(x.item.rarity));
    if (bagSort === 'price') inv.sort((x, y) => y.item.price - x.item.price);
    if (bagSort === 'name') inv.sort((x, y) => nm(x.item).localeCompare(nm(y.item)));
    const compare = compareUid ? a.inventory.find(i => i.uid === compareUid) : null;
    const compareItem = compare ? itemById(compare.itemId) : null;
    const currentEquipped = compareItem ? a.inventory.find(i => i.uid === a.equipment[compareItem.slot]) : null;
    return `<p class="sub">🪙 ${a.gold} • ${L('المجهز يؤثر فعليًا في إحصائيات المعركة على الخادم.', 'Equipped gear really affects battle stats server-side.')}</p>
    <div class="row wrap">
      ${['all', 'weapon', 'armor', 'accessory', 'consumable', 'material'].map(f =>
        `<button class="chip btn ${bagFilter === f ? 'selected' : ''}" data-filter="${f}">${{ all: L('الكل', 'All'), weapon: '🗡️', armor: '🦺', accessory: '💍', consumable: '🧪', material: '⛏️' }[f]}</button>`).join('')}
      <select id="bagSort"><option value="rarity">${L('حسب الندرة', 'By rarity')}</option><option value="price">${L('حسب السعر', 'By price')}</option><option value="name">${L('حسب الاسم', 'By name')}</option></select>
    </div>
    ${compareItem ? `<div class="meta-card compare"><h3>⚖️ ${L('مقارنة', 'Compare')}: ${compareItem.icon} ${nm(compareItem)} (${L('مستوى ترقية', 'upgrade')} ${compare.level})</h3>
      <p>${statsText(compareItem.stats)}</p>
      <p>${L('المجهز حاليًا', 'Currently equipped')}: ${currentEquipped ? `${itemById(currentEquipped.itemId).icon} ${nm(itemById(currentEquipped.itemId))} — ${statsText(itemById(currentEquipped.itemId).stats)}` : L('لا شيء', 'nothing')}</p></div>` : ''}
    <h3>🎒 ${L('حقيبتي', 'My bag')}</h3><div class="meta-grid">
    ${inv.map(({ e, item }) => `<div class="meta-card rarity-${item.rarity}">
      <div class="meta-icon">${item.icon}</div><strong>${nm(item)}</strong>
      <div class="sub">${rarityName(item.rarity)} • ${L('ترقية', 'Lv')} ${e.level || 1}${e.qty > 1 ? ` • ×${e.qty}` : ''}</div>
      <div>${statsText(item.stats)}</div>
      <div class="row wrap">
        ${['weapon', 'armor', 'accessory'].includes(item.slot)
          ? (equippedUids.includes(e.uid)
            ? `<button class="chip btn" data-unequip="${item.slot}">${L('فك التجهيز', 'Unequip')} ✅</button>`
            : `<button class="chip btn" data-equip="${e.uid}">${L('تجهيز', 'Equip')}</button>`)
          : ''}
        ${['weapon', 'armor', 'accessory'].includes(item.slot) ? `<button class="chip btn" data-upgrade="${e.uid}">⬆️ ${L('ترقية', 'Upgrade')}</button><button class="chip btn" data-compare="${e.uid}">⚖️</button>` : ''}
        <button class="chip btn" data-sell="${e.uid}">${L('بيع', 'Sell')} 🪙${Math.floor(item.price / 2)}</button>
      </div></div>`).join('') || `<p class="sub">${L('الحقيبة فارغة.', 'Bag is empty.')}</p>`}
    </div>
    <h3>🛒 ${L('المتجر', 'Shop')}</h3><div class="meta-grid">
    ${catalogs.items.map(item => `<div class="meta-card rarity-${item.rarity}">
      <div class="meta-icon">${item.icon}</div><strong>${nm(item)}</strong>
      <div class="sub">${rarityName(item.rarity)}</div><div>${statsText(item.stats)}</div>
      <button class="chip btn" data-buy="${item.id}" ${account.gold < item.price ? 'disabled' : ''}>${L('شراء', 'Buy')} 🪙${item.price}</button>
    </div>`).join('')}</div>`;
  }

  function worldHtml() {
    const a = account;
    return `<h3>🗺️ ${L('خريطة العالم', 'World map')}</h3><div class="meta-grid">
      ${catalogs.regions.map(r => {
        const npc = catalogs.npcs[r.npc];
        const locked = a.level < r.level;
        return `<div class="meta-card ${locked ? 'locked' : ''}"><div class="meta-icon">${r.icon}</div>
          <strong>${nm(r)}</strong><div class="sub">${locked ? `🔒 ${L('مستوى', 'Level')} ${r.level}` : L('مفتوحة', 'Unlocked')}</div>
          ${npc ? `<div class="npc-art"><img class="npc-img" src="assets/${['coach','herbalist'].includes(r.npc) ? 'companion-water' : 'companion-wind'}.webp" alt=""></div><p>${npc.icon} <strong>${nm(npc)}</strong><br>“${escapeHtml((lang === 'ar' ? npc.lines : npc.linesEn)[0])}”</p>
          <button class="chip btn" data-npc="${r.npc}">${L('تحدث', 'Talk')}</button>` : ''}
        </div>`;
      }).join('')}</div>
    <h3>📜 ${L('المهام', 'Quests')}</h3><div class="meta-grid">
      ${catalogs.quests.map(q => {
        const prog = a.quests.active[q.id];
        const doneOnce = (q.kind === 'main' || q.kind === 'side') && a.quests.completed.includes(q.id);
        return `<div class="meta-card"><div class="meta-icon">${q.icon}</div><strong>${nm(q)}</strong>
          <div class="sub">${{ main: L('رئيسية', 'Main'), side: L('جانبية', 'Side'), daily: L('يومية', 'Daily'), weekly: L('أسبوعية', 'Weekly'), repeatable: L('قابلة للتكرار', 'Repeatable'), boss: L('زعيم', 'Boss') }[q.kind]}</div>
          <p>${lang === 'ar' ? q.desc : q.descEn}</p>
          <p>🎁 ⭐${q.rewards.xp || 0} 🪙${q.rewards.gold || 0}${q.rewards.item ? ' + ' + (itemById(q.rewards.item) || {}).icon : ''}</p>
          ${prog ? `<div class="bar"><i style="width:${Math.round(100 * (prog.progress || 0) / q.target)}%"></i></div>
            <p>${prog.progress || 0}/${q.target}</p>
            <button class="chip btn" data-claim-quest="${q.id}" ${(prog.progress || 0) < q.target ? 'disabled' : ''}>${L('استلام المكافأة', 'Claim reward')}</button>
            <button class="chip btn" data-abandon-quest="${q.id}">${L('ترك', 'Abandon')}</button>`
          : doneOnce ? `<p>✅ ${L('مكتملة', 'Completed')}</p>`
          : `<button class="chip btn" data-accept-quest="${q.id}">${L('قبول المهمة', 'Accept quest')}</button>`}
        </div>`;
      }).join('')}</div>
    <h3>🕘 ${L('سجل المهام', 'Quest history')}</h3>
    <p class="sub">${a.quests.history.slice(-8).reverse().map(h => { const q = catalogs.quests.find(x => x.id === h.id); return q ? `${q.icon} ${nm(q)}` : h.id; }).join(' • ') || L('لا مهام مكتملة بعد.', 'No completed quests yet.')}</p>`;
  }

  function summonsHtml() {
    const a = account;
    return `<p class="sub">${L('استدعِ مخلوقك مرة واحدة في كل معركة بزر الاستدعاء.', 'Summon your creature once per battle with the summon button.')}</p>
    <div class="meta-grid">${catalogs.summons.map(s => {
      const owned = a.summons.owned[s.id];
      return `<div class="meta-card rarity-${s.rarity}"><div class="meta-icon big">${s.icon}</div>
        <strong>${nm(s)}</strong><div class="sub">${rarityName(s.rarity)} • ${{ attack: '⚔️', heal: '💚', shield: '🛡️', buff: '⬆️' }[s.kind]}</div>
        ${owned ? `<p>${L('مستوى', 'Level')} ${owned.level}</p>
          <button class="chip btn" data-equip-summon="${s.id}" ${a.summons.equipped === s.id ? 'disabled' : ''}>${a.summons.equipped === s.id ? '✅ ' + L('مجهز', 'Equipped') : L('تجهيز', 'Equip')}</button>
          <button class="chip btn" data-upgrade-summon="${s.id}">⬆️ 🪙${150 * owned.level}</button>`
        : `<button class="chip btn" data-buy-summon="${s.id}" ${a.gold < s.price ? 'disabled' : ''}>${L('شراء', 'Buy')} 🪙${s.price}</button>`}
      </div>`;
    }).join('')}</div>`;
  }

  function playerRow(p, buttons) {
    return `<div class="meta-card"><strong>${p.online ? '🟢' : '⚫'} ${escapeHtml(p.name)}</strong>
      <div class="sub">@${escapeHtml(p.username)} • ${L('مستوى', 'Lv')} ${p.level} • 🏆 ${p.rating}${p.title ? ' • ' + escapeHtml(p.title) : ''}</div>
      <div class="row wrap">${buttons}</div></div>`;
  }
  function socialHtml() {
    const a = account;
    return `<div class="meta-card"><h3>🔎 ${L('بحث عن لاعب', 'Search players')}</h3>
      <div class="row"><input id="searchInput" placeholder="${L('اسم المستخدم أو النينجا', 'Username or ninja name')}">
      <button class="chip btn" id="searchBtn">${L('بحث', 'Search')}</button></div>
      <div class="meta-grid">${searchResults.map(p => playerRow(p,
        a.friends.includes(p.id) ? `<span>✅ ${L('صديق', 'Friend')}</span>`
        : `<button class="chip btn" data-friend-req="${p.id}">👥 ${L('طلب صداقة', 'Add friend')}</button>
           <button class="chip btn" data-block="${p.id}">🚫 ${L('حظر', 'Block')}</button>
           <button class="chip btn" data-report="${p.id}">⚠️ ${L('إبلاغ', 'Report')}</button>`)).join('')}</div></div>
    ${a.requestsIn.length ? `<h3>📨 ${L('طلبات صداقة واردة', 'Incoming requests')}</h3><div class="meta-grid">
      ${a.requestsIn.map(p => playerRow(p, `<button class="chip btn" data-friend-accept="${p.id}">✅ ${L('قبول', 'Accept')}</button>
        <button class="chip btn" data-friend-reject="${p.id}">❌ ${L('رفض', 'Reject')}</button>`)).join('')}</div>` : ''}
    <h3>👥 ${L('أصدقائي', 'My friends')} (${a.friendsList.length})</h3><div class="meta-grid">
      ${a.friendsList.map(p => playerRow(p, `
        <button class="chip btn" data-dm="${p.id}">💬 ${L('رسالة', 'Message')}</button>
        <button class="chip btn" data-invite-friend="${p.id}" ${p.online && state ? '' : 'disabled'}>📨 ${L('دعوة لغرفتي', 'Invite to my room')}</button>
        <button class="chip btn" data-pvp-challenge="${p.id}" ${p.online ? '' : 'disabled'}>⚔️ ${L('تحدي PvP', 'PvP challenge')}</button>
        <button class="chip btn" data-friend-remove="${p.id}">${L('إزالة', 'Remove')}</button>
        <button class="chip btn" data-block="${p.id}">🚫</button>`)).join('') || `<p class="sub">${L('لا أصدقاء بعد. ابحث عن لاعب وأضفه!', 'No friends yet. Search and add one!')}</p>`}
    </div>
    ${a.blocked.length ? `<p class="sub">🚫 ${L('المحظورون', 'Blocked')}: ${a.blocked.length} <button class="chip btn" data-unblock-all="1">${L('فك حظر الكل', 'Unblock all')}</button></p>` : ''}`;
  }

  function clanHtml() {
    const a = account;
    if (!a.clan) {
      return `<div class="meta-card"><h3>🛡️ ${L('أنشئ عشيرتك', 'Create your clan')}</h3>
        <div class="row"><input id="clanName" maxlength="24" placeholder="${L('اسم العشيرة', 'Clan name')}">
        <button class="chip btn" id="clanCreateBtn">${L('إنشاء', 'Create')}</button></div></div>
      <h3>🏰 ${L('العشائر', 'Clans')}</h3>
      <button class="chip btn" id="clanListBtn">${L('تحديث القائمة', 'Refresh list')}</button>
      <div class="meta-grid">${clanList.map(c => `<div class="meta-card"><strong>🛡️ ${escapeHtml(c.name)}</strong>
        <div class="sub">#${c.rank || '-'} • ${L('أعضاء', 'Members')} ${c.members} • ${L('مستوى', 'Lv')} ${c.level} • ⭐ ${c.points || 0} ${L('نقطة', 'pts')}</div>
        ${c.invited ? `<button class="chip btn" data-clan-join="${c.id}">✅ ${L('قبول الدعوة والانضمام', 'Accept invite & join')}</button>` : `<span class="sub">${L('تحتاج دعوة', 'Invite only')}</span>`}
      </div>`).join('')}</div>`;
    }
    const c = a.clan;
    const myRole = (c.members.find(m => m.id === a.id) || {}).role;
    return `<div class="meta-card"><h3>🛡️ ${escapeHtml(c.name)} • ${L('مستوى', 'Lv')} ${c.level} • ⭐ ${c.points || 0} ${L('نقطة عشيرة', 'clan points')}</h3>
      <p class="sub">${L('انتصارات الأعضاء تمنح العشيرة نقاطًا. عند 100 نقطة: مكافأة أسبوعية لكل عضو.', 'Member wins earn clan points. At 100 points: a weekly reward per member.')}</p>
      <button class="chip btn" data-meta="clan_reward_claim">🎁 ${L('مكافأة العشيرة الأسبوعية', 'Weekly clan reward')}</button>
      ${(c.activity || []).length ? `<div class="log">${c.activity.slice(-6).map(x => `<div>${escapeHtml(x.text)}</div>`).join('')}</div>` : ''}
      <p class="sub">${L('دورك', 'Your role')}: ${{ leader: L('قائد', 'Leader'), officer: L('ضابط', 'Officer'), member: L('عضو', 'Member') }[myRole] || myRole}</p>
      <div class="meta-grid">${c.members.map(m => `<div class="meta-card"><strong>${m.online ? '🟢' : '⚫'} ${escapeHtml(m.name)}</strong>
        <div class="sub">@${escapeHtml(m.username)} • ${L('مستوى', 'Lv')} ${m.level} • ${m.role}</div>
        ${myRole === 'leader' && m.id !== a.id ? `<button class="chip btn" data-clan-role="${m.id}" data-role="${m.role === 'officer' ? 'member' : 'officer'}">${m.role === 'officer' ? L('تنزيل لعضو', 'Demote') : L('ترقية لضابط', 'Promote')}</button>` : ''}
        ${['leader', 'officer'].includes(myRole) && m.id !== a.id ? `<button class="chip btn" data-clan-kick="${m.id}">${L('طرد', 'Kick')}</button>` : ''}
      </div>`).join('')}</div>
      ${['leader', 'officer'].includes(myRole) && a.friendsList.length ? `<h4>📨 ${L('ادعُ صديقًا', 'Invite a friend')}</h4>
        ${a.friendsList.map(p => `<button class="chip btn" data-clan-invite="${p.id}">${escapeHtml(p.name)}</button>`).join(' ')}` : ''}
      <div class="actions"><button class="big ghost" data-meta="clan_leave">${L('مغادرة العشيرة', 'Leave clan')}</button></div></div>
    <div class="meta-card"><h3>💬 ${L('دردشة العشيرة', 'Clan chat')}</h3>
      <div class="log">${c.chat.map(m => `<div><strong>${escapeHtml(m.fromName)}:</strong> ${escapeHtml(m.text)}</div>`).join('') || `<span class="sub">${L('لا رسائل بعد.', 'No messages yet.')}</span>`}</div>
      <div class="row"><input id="clanChatInput" maxlength="300" placeholder="${L('اكتب رسالة...', 'Type a message...')}">
      <button class="chip btn" id="clanChatBtn">${L('إرسال', 'Send')}</button></div></div>`;
  }

  function mailHtml() {
    const a = account;
    return `<div class="meta-grid">${a.mail.map(m => `<div class="meta-card ${m.read ? '' : 'unread'}">
      <strong>${escapeHtml(lang === 'ar' ? m.title : (m.titleEn || m.title))}</strong>
      <p>${escapeHtml(lang === 'ar' ? m.body : (m.bodyEn || m.body))}</p>
      ${m.rewards ? `<p>🎁 ⭐${m.rewards.xp || 0} 🪙${m.rewards.gold || 0}${m.rewards.item ? ' + ' + ((itemById(m.rewards.item) || {}).icon || '') : ''}</p>
        <button class="chip btn" data-mail-claim="${m.id}" ${m.claimed ? 'disabled' : ''}>${m.claimed ? '✅ ' + L('تم الاستلام', 'Claimed') : L('استلام', 'Claim')}</button>` : ''}
      ${!m.read ? `<button class="chip btn" data-mail-read="${m.id}">${L('تعليم كمقروء', 'Mark read')}</button>` : ''}
    </div>`).join('') || `<p class="sub">${L('البريد فارغ.', 'Mailbox is empty.')}</p>`}</div>`;
  }

  function achievementsHtml() {
    const a = account;
    return `<div class="meta-grid">${catalogs.achievements.map(ach => {
      const val = ach.stat === 'wins' ? a.wins : (a.stats[ach.stat] || 0);
      const done = !!a.achievements[ach.id];
      return `<div class="meta-card ${done ? '' : 'locked'}"><div class="meta-icon">${ach.icon}</div>
        <strong>${nm(ach)}</strong><div class="sub">🎖️ ${lang === 'ar' ? ach.title : ach.titleEn} • 🎁 🪙${ach.rewards.gold}</div>
        <div class="bar"><i style="width:${Math.min(100, Math.round(100 * val / ach.target))}%"></i></div>
        <p>${Math.min(val, ach.target)}/${ach.target} ${done ? '✅' : ''}</p></div>`;
    }).join('')}</div>`;
  }

  function pvpHtml() {
    const a = account;
    return `<div class="meta-card"><h3>🏆 ${L('تصنيفي', 'My rating')}: ${a.rating}</h3>
      <p>${L('مصنفة', 'Ranked')}: ✅ ${a.rankedWins} • ❌ ${a.rankedLosses}</p>
      <p>🏅 ${L('الموسم الحالي', 'Current season')}: ⭐ ${(a.season && a.season.points) || 0} ${L('نقطة', 'points')} • ✅ ${(a.season && a.season.wins) || 0} ${L('انتصار', 'wins')} <button class="chip btn" data-meta="season_claim">🎁 ${L('مكافأة موسمية (100/300/600)', 'Season reward (100/300/600)')}</button></p>
      <p class="sub">${L('المطابقة تراعي المستوى والتصنيف القريب أولًا.', 'Matchmaking prefers close level and rating first.')}</p>
      <div class="actions">
        <button class="big primary" id="rankedBtn">🏆 ${L('بحث عن مباراة مصنفة', 'Find ranked match')}</button>
        <button class="big" id="casualBtn">⚔️ ${L('بحث عن مباراة ودية', 'Find casual match')}</button>
        <button class="big ghost" id="matchCancelBtn">${L('إلغاء البحث', 'Cancel search')}</button>
      </div>
      <p class="sub">${L('المباريات المصنفة تغيّر تصنيفك (Elo) وتُحسب على الخادم.', 'Ranked matches change your Elo rating, computed server-side.')}</p></div>
    <div class="meta-card"><h3>📜 ${L('سجل مبارياتي', 'My match history')}</h3>
      ${a.pvpHistory.map(h => `<div>${h.won ? '✅' : '❌'} ${h.ranked ? '🏆' : '⚔️'} ${new Date(h.at).toLocaleString()} • ${h.rating}</div>`).join('') || `<p class="sub">${L('لا مباريات بعد.', 'No matches yet.')}</p>`}</div>
    <div class="meta-card"><h3>👑 ${L('المتصدرون', 'Leaderboard')}</h3>
      <button class="chip btn" id="leaderboardBtn">${L('تحديث', 'Refresh')}</button>
      ${leaderboard.map((p, i) => `<div>${i + 1}. ${p.online ? '🟢' : '⚫'} ${escapeHtml(p.name)} (@${escapeHtml(p.username)}) — 🏆 ${p.rating}</div>`).join('')}</div>`;
  }

  function eventsHtml() {
    const a = account;
    const today = new Date().toISOString().slice(0, 10);
    const claimedToday = a.daily.lastClaim === today;
    return `<div class="meta-card"><h3>☀️ ${L('مكافأة الدخول اليومية', 'Daily login reward')}</h3>
      <p>${L('سلسلة أيام', 'Streak')}: ${a.daily.streak} • ${catalogs.dailyRewards.map((g, i) => `<span class="${i < a.daily.streak ? 'done-day' : ''}">🪙${g}</span>`).join(' ')}</p>
      <button class="big primary" data-meta="daily_claim" ${claimedToday ? 'disabled' : ''}>${claimedToday ? '✅ ' + L('استلمت اليوم', 'Claimed today') : L('استلام مكافأة اليوم', 'Claim daily reward')}</button></div>
    <div class="meta-grid">${catalogs.events.map(ev => {
      const active = Date.now() >= ev.startsAt && Date.now() <= ev.endsAt;
      const claimed = a.eventsClaimed.includes(ev.id);
      return `<div class="meta-card"><div class="meta-icon">${ev.icon}</div><strong>${nm(ev)}</strong>
        <p>${lang === 'ar' ? ev.desc : ev.descEn}</p>
        <p class="sub">${new Date(ev.startsAt).toLocaleDateString()} ← ${new Date(ev.endsAt).toLocaleDateString()}</p>
        <p>🎁 ⭐${ev.rewards.xp || 0} 🪙${ev.rewards.gold || 0}${ev.rewards.item ? ' + ' + ((itemById(ev.rewards.item) || {}).icon || '') : ''}</p>
        <button class="chip btn" data-event-claim="${ev.id}" ${!active || claimed ? 'disabled' : ''}>${claimed ? '✅ ' + L('تم الاستلام', 'Claimed') : active ? L('استلام', 'Claim') : L('غير نشطة', 'Inactive')}</button></div>`;
    }).join('')}</div>`;
  }

  function bindBody() {
    const on = (sel, fn) => document.querySelectorAll(sel).forEach(el => { el.onclick = () => fn(el); });
    on('[data-meta]', el => {
      if (el.dataset.meta === 'sync_character') {
        profile.name = $('#nameInput').value.trim() || profile.name; saveProfile();
        meta('sync_character', { character: { name: profile.name, gender: profile.gender, element: profile.element, color: profile.color, team: profile.team } });
      } else meta(el.dataset.meta);
    });
    const logout = $('#logoutBtn');
    if (logout) logout.onclick = async () => { await ensureWs(); send({ type: 'auth_logout', token: localStorage.getItem('shinobi-token') }); };
    on('[data-title]', el => meta('equip_title', { title: el.dataset.title }));
    on('[data-filter]', el => { bagFilter = el.dataset.filter; render(); });
    const sort = $('#bagSort');
    if (sort) { sort.value = bagSort; sort.onchange = () => { bagSort = sort.value; render(); }; }
    on('[data-buy]', el => meta('buy_item', { itemId: el.dataset.buy, qty: 1 }));
    on('[data-sell]', el => meta('sell_item', { uid: el.dataset.sell, qty: 1 }));
    on('[data-equip]', el => meta('equip', { uid: el.dataset.equip }));
    on('[data-unequip]', el => meta('unequip', { slot: el.dataset.unequip }));
    on('[data-upgrade]', el => meta('upgrade_item', { uid: el.dataset.upgrade }));
    on('[data-compare]', el => { compareUid = compareUid === el.dataset.compare ? null : el.dataset.compare; render(); });
    on('[data-npc]', el => {
      const npc = catalogs.npcs[el.dataset.npc];
      const lines = lang === 'ar' ? npc.lines : npc.linesEn;
      toast(`${npc.icon} ${nm(npc)}: ${lines[Math.floor(Math.random() * lines.length)]}`);
    });
    on('[data-accept-quest]', el => meta('accept_quest', { questId: el.dataset.acceptQuest }));
    on('[data-claim-quest]', el => meta('claim_quest', { questId: el.dataset.claimQuest }));
    on('[data-abandon-quest]', el => meta('abandon_quest', { questId: el.dataset.abandonQuest }));
    on('[data-buy-summon]', el => meta('buy_summon', { summonId: el.dataset.buySummon }));
    on('[data-equip-summon]', el => meta('equip_summon', { summonId: el.dataset.equipSummon }));
    on('[data-upgrade-summon]', el => meta('upgrade_summon', { summonId: el.dataset.upgradeSummon }));
    const searchBtn = $('#searchBtn');
    if (searchBtn) searchBtn.onclick = () => meta('search_player', { query: $('#searchInput').value });
    on('[data-friend-req]', el => meta('friend_request', { targetId: el.dataset.friendReq }));
    on('[data-friend-accept]', el => meta('friend_accept', { targetId: el.dataset.friendAccept }));
    on('[data-friend-reject]', el => meta('friend_reject', { targetId: el.dataset.friendReject }));
    on('[data-friend-remove]', el => meta('friend_remove', { targetId: el.dataset.friendRemove }));
    on('[data-block]', el => meta('block', { targetId: el.dataset.block }));
    on('[data-unblock-all]', () => { (account.blocked || []).forEach(id => meta('unblock', { targetId: id })); });
    on('[data-report]', el => { const reason = prompt(L('سبب الإبلاغ:', 'Report reason:')); if (reason) meta('report', { targetId: el.dataset.report, reason }); });
    on('[data-dm]', el => { const text = prompt(L('اكتب رسالتك:', 'Type your message:')); if (text) meta('dm', { targetId: el.dataset.dm, text }); });
    on('[data-invite-friend]', el => { if (state) meta('party_invite', { targetId: el.dataset.inviteFriend, code: state.code }); });
    on('[data-pvp-challenge]', el => meta('pvp_challenge', { targetId: el.dataset.pvpChallenge }));
    const clanCreate = $('#clanCreateBtn');
    if (clanCreate) clanCreate.onclick = () => meta('clan_create', { name: $('#clanName').value });
    const clanListBtn = $('#clanListBtn');
    if (clanListBtn) clanListBtn.onclick = () => meta('clan_list');
    on('[data-clan-join]', el => meta('clan_join', { clanId: el.dataset.clanJoin }));
    on('[data-clan-invite]', el => meta('clan_invite', { targetId: el.dataset.clanInvite }));
    on('[data-clan-role]', el => meta('clan_role', { targetId: el.dataset.clanRole, role: el.dataset.role }));
    on('[data-clan-kick]', el => meta('clan_kick', { targetId: el.dataset.clanKick }));
    const clanChatBtn = $('#clanChatBtn');
    if (clanChatBtn) clanChatBtn.onclick = () => meta('clan_chat', { text: $('#clanChatInput').value });
    on('[data-mail-claim]', el => meta('mail_claim', { mailId: el.dataset.mailClaim }));
    on('[data-mail-read]', el => meta('mail_read', { mailId: el.dataset.mailRead }));
    on('[data-event-claim]', el => meta('event_claim', { eventId: el.dataset.eventClaim }));
    const rankedBtn = $('#rankedBtn'), casualBtn = $('#casualBtn'), cancelBtn = $('#matchCancelBtn'), lbBtn = $('#leaderboardBtn');
    const startMatch = async mode => { await ensureWs(); send({ type: 'matchmake', mode, player: playerPayload() }); };
    if (rankedBtn) rankedBtn.onclick = () => startMatch('ranked');
    if (casualBtn) casualBtn.onclick = () => startMatch('casual');
    if (cancelBtn) cancelBtn.onclick = async () => { await ensureWs(); send({ type: 'matchmake_cancel' }); };
    if (lbBtn) lbBtn.onclick = () => meta('leaderboard');
  }

  function init() {
    renderNav();
    const back = $('#metaBackBtn');
    if (back) back.onclick = () => show(state ? (state.phase === 'lobby' ? 'room' : 'battle') : 'home');
    ['qualitySel', 'animCheck', 'notifCheck'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.onchange = pushSettings;
    });
    const token = localStorage.getItem('shinobi-token');
    if (token) connect().then(() => send({ type: 'auth_resume', token })).catch(() => {});
  }
  document.addEventListener('DOMContentLoaded', init);

  return { onMessage, open, get account() { return account; } };
})();
window.MetaUI = MetaUI;
