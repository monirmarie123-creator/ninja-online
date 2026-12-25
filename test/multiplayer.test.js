'use strict';
/* Automated multiplayer test: two simulated WebSocket clients play full
 * team arena PvP + co-op vs the real server. Seeded RNG for determinism. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const WebSocket = require('ws');

const PORT = 34567;
const BASE = `http://127.0.0.1:${PORT}`;
let failures = 0;
function check(name, cond, extra) {
  console.log(`${cond ? '✅' : '❌'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) failures++;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

class Client {
  constructor(name) {
    this.name = name; this.state = null; this.playerId = null; this.code = null;
    this.errors = []; this.waiters = []; this.events = []; this.account = null; this.token = null; this.metaMsgs = [];
  }
  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(`ws://127.0.0.1:${PORT}`);
      this.ws.on('open', resolve);
      this.ws.on('error', reject);
      this.ws.on('message', raw => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'error') this.errors.push(msg.message);
        if (msg.type === 'account') { this.account = msg.account; if (msg.token) this.token = msg.token; }
        if (['search_results','clan_list','leaderboard','notify','dm','party_invite','matchmaking','world_joined','world_state','world_chat','world_party','world_party_invite','world_collected','pvp_challenge'].includes(msg.type)) this.metaMsgs.push(msg);
        if (msg.type === 'room_created' || msg.type === 'joined') {
          this.playerId = msg.playerId; this.code = msg.code; this.state = msg.state;
        }
        if (msg.type === 'state') {
          this.state = msg.state;
          for (const ev of msg.state.events || []) this.events.push(ev);
        }
        this.waiters = this.waiters.filter(w => !w(msg));
      });
    });
  }
  send(obj) { this.ws.send(JSON.stringify(obj)); }
  waitFor(pred, timeoutMs = 10000) {
    if (this.state && pred({ type: 'state', state: this.state })) return Promise.resolve(this.state);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`${this.name}: timeout`)), timeoutMs);
      this.waiters.push(msg => {
        if (pred(msg)) { clearTimeout(timer); resolve(msg.state || msg); return true; }
        return false;
      });
    });
  }
  waitState(pred, timeoutMs) { return this.waitFor(m => m.state && pred(m.state), timeoutMs); }
  async waitAccount(pred, timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (this.account && pred(this.account)) return this.account;
      await sleep(60);
    }
    throw new Error(this.name + ': account timeout ' + JSON.stringify(this.account && { gold: this.account.gold, xp: this.account.xp }));
  }
  close() { try { this.ws.close(); } catch {} }
}

async function waitHealth() {
  for (let i = 0; i < 50; i++) {
    try { const res = await fetch(BASE + '/health'); if (res.ok) return res.json(); } catch {}
    await sleep(200);
  }
  throw new Error('server did not become healthy');
}

const seen = { statusApplied: false, dotTick: false, ultimate: false, combined: false, crit: false, dodge: false, supportHeal: false, seals: false, stunSkip: false };
function scanEvents(client) {
  for (const ev of client.events.splice(0)) {
    if (ev.kind === 'dot') seen.dotTick = true;
    if (ev.kind === 'ultimate') seen.ultimate = true;
    if (ev.kind === 'combined') seen.combined = true;
    if (ev.crit) seen.crit = true;
    if (ev.dodged) seen.dodge = true;
    if (ev.kind === 'support' && ev.amount > 0) seen.supportHeal = true;
    if (ev.seals && ev.seals.length) seen.seals = true;
    if (ev.kind === 'stun') seen.stunSkip = true;
  }
  const logText = (client.state && client.state.log.join(' ')) || '';
  if (/أصيب بـ/.test(logText)) seen.statusApplied = true;
}

async function playBattle(a, b, label) {
  let combinedTried = false, ultimateTried = false;
  for (let turn = 0; turn < 400; turn++) {
    const st = a.state;
    if (!st || st.phase === 'finished') { scanEvents(a); return st; }
    scanEvents(a);
    const actor = st.turnOwnerId === a.playerId ? a : b;
    const fighter = st.fighters.find(f => f.id === st.turnFighterId);
    if (!fighter || !fighter.alive) { await sleep(50); continue; }
    const foes = st.fighters.filter(f => f.alive && f.side !== fighter.side);
    const allies = st.fighters.filter(f => f.alive && f.side === fighter.side);
    const target = foes.slice().sort((x, y) => x.hp - y.hp)[0];
    const hurtAlly = allies.slice().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    const cat = st.skills[fighter.element];
    const cd = id => (fighter.cooldowns || {})[id] || 0;
    const usable = s => fighter.level >= s.level && fighter.chakra >= s.cost && !cd(s.id);
    const nin = cat.ninjutsu.filter(usable);
    const me = st.players.find(p => p.id === actor.playerId);
    const companionsAlive = st.fighters.filter(f => f.ownerId === actor.playerId && !f.isMain && f.alive).length;

    let action;
    if (fighter.isMain && !combinedTried && companionsAlive === 2 && fighter.chakra >= 30 && !(me.combinedCooldown > 0)) {
      action = { type: 'combined', targetId: target.id }; combinedTried = true;
    } else if (!ultimateTried && usable(cat.ultimate)) {
      action = { type: 'ultimate', targetId: target.id }; ultimateTried = true;
    } else if (fighter.role === 'support' && fighter.chakra >= 16 && hurtAlly && hurtAlly.hp < hurtAlly.maxHp * 0.85) {
      action = { type: 'support', mode: 'heal', targetId: hurtAlly.id };
    } else if (turn === 0) action = { type: 'charge' };
    else if (nin.length && turn % 3 !== 2) action = { type: 'ninjutsu', skillId: nin[nin.length - 1].id, targetId: target.id };
    else if (usable(cat.genjutsu) && turn % 5 === 3) action = { type: 'genjutsu', targetId: target.id };
    else if (usable(cat.taijutsu) && turn % 4 === 2) action = { type: 'taijutsu', targetId: target.id };
    else if (fighter.hp < fighter.maxHp * 0.3 && fighter.potions > 0 && turn % 6 === 5) action = { type: 'item' };
    else if (turn % 9 === 8) action = { type: 'defend' };
    else if (fighter.chakra < 12) action = { type: 'charge' };
    else action = { type: 'attack', targetId: target.id };

    const beforeSeq = st.lastEvent ? st.lastEvent.seq : 0;
    actor.send({ type: 'action', action });
    // Interactive seals: answer the server challenge like a player would.
    for (let i = 0; i < 30; i++) {
      await sleep(60);
      const ch = a.state && a.state.sealChallenge;
      if (!ch) break;
      const owner = ch.ownerId === a.playerId ? a : b;
      owner.send({ type: 'seal_input', challengeId: ch.id, seal: ch.sequence[ch.progress] });
    }
    await a.waitState(s => s.phase === 'finished' || (s.lastEvent && s.lastEvent.seq > beforeSeq));
    await sleep(5);
  }
  throw new Error(label + ': battle did not finish in 400 turns');
}

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shinobi-test-'));
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(PORT), TURN_SECONDS: '30', GAME_SEED: '20261219', DATA_DIR: dataDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stderr.on('data', d => process.stderr.write('[server] ' + d));
  try {
    const health = await waitHealth();
    check('health endpoint (SHINOBI LEGENDS)', health.ok === true && health.game === 'SHINOBI LEGENDS', JSON.stringify(health));
    const page = await (await fetch(BASE + '/')).text();
    check('client page served (RTL + team formation + settings)', page.includes('dir="rtl"') && page.includes('SHINOBI LEGENDS') && page.includes('companionGrid') && page.includes('settingsPanel'));
    const appJs = await (await fetch(BASE + '/app.js')).text();
    check('client JS served (i18n + circular actions + seals)', appJs.includes('SEAL_NAMES') && appJs.includes('applyLang') && appJs.includes('sealInputPanel') && appJs.includes('ninjutsu-menu'));
    const css = await (await fetch(BASE + '/style.css')).text();
    check('client CSS served (bamboo + circular icons)', css.includes('bamboo-bg') && css.includes('border-radius:50%'));

    // ---------- Arena team PvP ----------
    const a = new Client('A'); const b = new Client('B');
    await a.connect(); await b.connect();
    a.send({ type: 'create_room', mode: 'arena', player: { name: 'منير', gender: 'male', element: 'fire', color: '#e63946', level: 8, team: ['kaito', 'yuna'] } });
    await a.waitState(s => s.phase === 'lobby');
    check('arena room created with invite code', /^[A-Z0-9]{5}$/.test(a.code), a.code);
    b.send({ type: 'join_room', code: a.code, player: { name: 'صديق', gender: 'female', element: 'lightning', color: '#4361ee', level: 8, team: ['hana', 'ren'] } });
    await b.waitState(s => s.players.length === 2);
    await a.waitState(s => s.players.length === 2);
    check('second player joined with team', a.state.players.length === 2 && a.state.players.every(p => p.team.length === 2));

    b.send({ type: 'action', action: { type: 'attack' } });
    await sleep(200);
    check('action before battle rejected', b.errors.length > 0, b.errors[b.errors.length - 1]);

    a.send({ type: 'ready', ready: true });
    b.send({ type: 'ready', ready: true });
    await a.waitState(s => s.phase === 'battle' && s.fighters.length === 6);
    check('arena battle: two teams of 3 fighters', a.state.fighters.filter(f => f.side === 'side0').length === 3 && a.state.fighters.filter(f => f.side === 'side1').length === 3);
    const speeds = a.state.turnOrder.map(id => a.state.fighters.find(f => f.id === id).speed);
    check('turn order sorted by speed (desc)', speeds.every((v, i) => i === 0 || speeds[i - 1] >= v), speeds.join(','));
    check('fighters have stats (defense/speed/roles)', a.state.fighters.every(f => f.defense >= 0 && f.speed > 0 && !!f.role));

    const notTurn = a.state.turnOwnerId === a.playerId ? b : a;
    const errBefore = notTurn.errors.length;
    notTurn.send({ type: 'action', action: { type: 'attack' } });
    await sleep(200);
    check('out-of-turn action rejected', notTurn.errors.length > errBefore);

    const arenaEnd = await playBattle(a, b, 'arena');
    check('arena team battle finished with a winner', arenaEnd.phase === 'finished' && !!arenaEnd.winner,
      'winner=' + (arenaEnd.players.find(p => p.id === arenaEnd.winner) || {}).name);
    check('arena rewards issued', !!arenaEnd.rewards && arenaEnd.rewards.xp > 0);
    const loserSide = arenaEnd.fighters.filter(f => f.ownerId !== arenaEnd.winner);
    check('losing team all defeated (server-authoritative)', loserSide.every(f => !f.alive && f.hp === 0));
    check('hand-seal sequences sent with ninjutsu', seen.seals);
    check('phase1: interactive seals client (input grid, timer, cancel, rating)', appJs.includes('seal_input') && appJs.includes('sealCancel') && appJs.includes('sealRating') && page.includes('sealInputPanel'));
    check('phase1: HP colors + disabled reasons + double-tap lock + fx toggle', appJs.includes('hp-high') && appJs.includes('data-reason') && appJs.includes('_actionLock') && appJs.includes('shinobi-fx-off'));
    const worldJs = await (await fetch(BASE + '/world.js')).text();
    check('phase1: open world alpha prototype served', worldJs.includes('ShinobiWorld') && worldJs.includes('Training Forest') && page.includes('worldCanvas'));
    check('status effect applied (burn/poison/stun/debuff)', seen.statusApplied);
    check('combined team attack executed', seen.combined);
    check('ultimate ability executed', seen.ultimate);
    check('support ally heal executed', seen.supportHeal);
    check('critical hit or dodge occurred (seeded)', seen.crit || seen.dodge, `crit=${seen.crit} dodge=${seen.dodge}`);

    a.send({ type: 'rematch' }); b.send({ type: 'rematch' });
    await a.waitState(s => s.phase === 'battle' && s.fighters.every(f => f.hp === f.maxHp));
    check('rematch resets both teams', a.state.phase === 'battle');
    const rematchEnd = await playBattle(a, b, 'rematch');
    check('rematch battle finished', rematchEnd.phase === 'finished' && !!rematchEnd.winner);
    a.close(); b.close();
    await sleep(300);

    // ---------- Co-op mission ----------
    const c = new Client('C'); const d = new Client('D');
    await c.connect(); await d.connect();
    c.send({ type: 'create_room', mode: 'coop', player: { name: 'منير', gender: 'male', element: 'fire', color: '#2a9d8f', level: 9, team: ['goro', 'yuna'] } });
    await c.waitState(s => s.phase === 'lobby');
    d.send({ type: 'join_room', code: c.code, player: { name: 'رفيق', gender: 'female', element: 'wind', color: '#7209b7', level: 9, team: ['hana', 'ren'] } });
    await d.waitState(s => s.players.length === 2);
    c.send({ type: 'ready', ready: true });
    d.send({ type: 'ready', ready: true });
    await c.waitState(s => s.phase === 'battle' && s.enemies.length === 3);
    check('co-op: 6 allied fighters vs 3 enemies incl. boss',
      c.state.fighters.filter(f => f.side === 'players').length === 6 && c.state.enemies.some(e => e.id === 'enemy-boss'));

    const coopEnd = await playBattle(c, d, 'coop');
    check('co-op mission finished', coopEnd.phase === 'finished', 'winner=' + coopEnd.winner);
    check('co-op teams won shared rewards', coopEnd.winner === 'players' && coopEnd.rewards.xp >= 80, JSON.stringify(coopEnd.rewards));
    check('all co-op enemies defeated', coopEnd.enemies.every(e => !e.alive && e.hp === 0));
    check('damage-over-time ticked (burn/poison)', seen.dotTick);
    check('dodge/miss occurred across battles (seeded)', seen.dodge, `dodge=${seen.dodge} stunSkip=${seen.stunSkip}`);
    c.close(); d.close();
    await sleep(300);

    // ---------- Reconnect ----------
    const e = new Client('E');
    await e.connect();
    e.send({ type: 'create_room', mode: 'arena', player: { name: 'عائد', gender: 'male', element: 'earth', color: '#f77f00', level: 2, team: ['kaito', 'saki'] } });
    await e.waitState(s => s.phase === 'lobby');
    const { code, playerId } = e;
    e.close();
    await sleep(400);
    const e2 = new Client('E2');
    await e2.connect();
    e2.send({ type: 'reconnect', code, playerId });
    await e2.waitState(s => s.code === code && s.players.some(p => p.id === playerId && p.connected));
    check('disconnect/reconnect restores the player', e2.playerId === playerId);
    e2.close();
    await sleep(300);

    // ---------- Accounts + meta systems ----------
    const u1 = new Client('U1'); const u2 = new Client('U2');
    await u1.connect(); await u2.connect();
    const suffix = Math.floor(Math.random() * 1e6);
    u1.send({ type: 'auth_register', username: 'monir' + suffix, password: 'secret123', character: { name: 'منير', gender: 'male', element: 'fire', color: '#e63946', team: ['kaito', 'yuna'] } });
    await u1.waitAccount(a => a.username === 'monir' + suffix);
    check('account registered with starter gold + mail', u1.account.gold === 300 && u1.account.mail.length >= 1 && !!u1.token);
    u2.send({ type: 'auth_register', username: 'friend' + suffix, password: 'secret456', character: { name: 'صديق', gender: 'female', element: 'wind', color: '#2a9d8f', team: ['hana', 'ren'] } });
    await u2.waitAccount(a => a.username === 'friend' + suffix);
    const u2id = u2.account.id;
    const bad = new Client('BAD'); await bad.connect();
    bad.send({ type: 'auth_login', username: 'monir' + suffix, password: 'wrong-pass' });
    await sleep(300);
    check('wrong password rejected', bad.errors.length > 0);
    bad.close();

    u1.send({ type: 'meta', action: 'accept_quest', questId: 'side-shop' });
    await u1.waitAccount(a => !!a.quests.active['side-shop']);
    u1.send({ type: 'meta', action: 'buy_item', itemId: 'katana-steel', qty: 1 });
    await u1.waitAccount(a => a.inventory.some(i => i.itemId === 'katana-steel'));
    const katana = u1.account.inventory.find(i => i.itemId === 'katana-steel');
    u1.send({ type: 'meta', action: 'equip', uid: katana.uid });
    await u1.waitAccount(a => a.equipment.weapon === katana.uid);
    check('equipment bought + equipped (server-validated gold)', u1.account.gold === 120, 'gold=' + u1.account.gold);
    u1.send({ type: 'meta', action: 'claim_quest', questId: 'side-shop' });
    await u1.waitAccount(a => a.quests.completed.includes('side-shop'));
    check('quest completed + reward granted once', u1.account.gold === 180, 'gold=' + u1.account.gold);
    const errQ = u1.errors.length;
    u1.send({ type: 'meta', action: 'claim_quest', questId: 'side-shop' });
    await sleep(250);
    check('duplicate quest claim rejected', u1.errors.length > errQ && u1.account.gold === 180);

    const starterMail = u1.account.mail.find(m => m.rewards && m.rewards.gold === 200);
    u1.send({ type: 'meta', action: 'mail_claim', mailId: starterMail.id });
    await u1.waitAccount(a => a.gold === 380);
    u1.send({ type: 'meta', action: 'mail_claim', mailId: starterMail.id });
    await sleep(250);
    check('mail reward claimed exactly once', u1.account.gold === 380);
    u1.send({ type: 'meta', action: 'daily_claim' });
    await u1.waitAccount(a => a.gold === 480 && a.daily.streak === 1);
    u1.send({ type: 'meta', action: 'daily_claim' });
    await sleep(250);
    check('daily reward once per day', u1.account.gold === 480);
    u1.send({ type: 'meta', action: 'event_claim', eventId: 'moon-festival' });
    await u1.waitAccount(a => a.gold === 730);
    u1.send({ type: 'meta', action: 'buy_summon', summonId: 'fox-ember' });
    await u1.waitAccount(a => !!a.summons.owned['fox-ember'] && a.summons.equipped === 'fox-ember');
    check('summon bought + equipped', u1.account.gold === 130);

    // redeem codes: grant set + summon + currency once, reject repeats/invalid
    u1.send({ type: 'meta', action: 'redeem_code', code: ' moonlight2026 ' });
    await u1.waitAccount(a => (a.redeemedCodes || []).includes('MOONLIGHT2026'));
    check('redeem code grants Moonfang set + owl summon + gold/gems',
      u1.account.gold === 630 && u1.account.gems === 50
      && ['blade-moonfang', 'armor-moonfang', 'amulet-moonfang'].every(id => u1.account.inventory.some(i => i.itemId === id))
      && !!u1.account.summons.owned['owl-moonlight'], 'gold=' + u1.account.gold);
    const errR = u1.errors.length;
    u1.send({ type: 'meta', action: 'redeem_code', code: 'MOONLIGHT2026' });
    await sleep(250);
    check('redeem code cannot be reused on same account', u1.errors.length > errR && u1.account.gold === 630);
    const errR2 = u1.errors.length;
    u1.send({ type: 'meta', action: 'redeem_code', code: 'NOT-A-CODE' });
    await sleep(250);
    check('invalid redeem code rejected', u1.errors.length > errR2 && u1.account.gold === 630);
    // guest codes apply on registration
    const u4 = new Client('U4'); await u4.connect();
    u4.send({ type: 'auth_register', username: 'guest' + suffix, password: 'secret789', guestCodes: ['SHINOBI-START', 'BOGUS'], character: { name: 'ضيف', gender: 'male', element: 'earth', color: '#333333', team: ['kaito', 'yuna'] } });
    await u4.waitAccount(a => a.username === 'guest' + suffix);
    check('guest redeem code applied on registration', u4.account.gold === 600 && (u4.account.redeemedCodes || []).includes('SHINOBI-START')
      && u4.account.inventory.some(i => i.itemId === 'potion-hp' && i.qty >= 6), 'gold=' + u4.account.gold);
    u4.close();

    // friends + clan + DM
    u1.send({ type: 'meta', action: 'friend_request', targetId: u2id });
    await u2.waitAccount(a => a.requestsIn.length === 1);
    u2.send({ type: 'meta', action: 'friend_accept', targetId: u1.account.id });
    await u1.waitAccount(a => a.friends.includes(u2id));
    check('friend request/accept flow', u2.account.friends.includes(u1.account.id));
    u1.send({ type: 'meta', action: 'clan_create', name: 'MoonClan' + suffix });
    await u1.waitAccount(a => !!a.clan);
    u1.send({ type: 'meta', action: 'clan_invite', targetId: u2id });
    await sleep(300);
    u2.send({ type: 'meta', action: 'clan_join', clanId: u1.account.clan.id });
    await u2.waitAccount(a => !!a.clan && a.clan.members.length === 2);
    u2.send({ type: 'meta', action: 'clan_chat', text: 'مرحبًا بالعشيرة!' });
    await u1.waitAccount(a => a.clan && a.clan.chat.some(m => m.text.includes('مرحبًا')));
    check('clan create/invite/join/chat', u1.account.clan.members.length === 2);
    u1.send({ type: 'meta', action: 'dm', targetId: u2id, text: 'جاهز للمعركة؟' });
    await sleep(350);
    check('private message delivered', u2.metaMsgs.some(m => m.type === 'dm'));

    // ranked matchmaking + equipment stats + summon in battle
    u1.send({ type: 'matchmake', mode: 'ranked', player: { name: 'منير', team: ['kaito', 'yuna'] } });
    await sleep(250);
    check('ranked queue waiting', u1.metaMsgs.some(m => m.type === 'matchmaking' && m.status === 'waiting'));
    u2.send({ type: 'matchmake', mode: 'ranked', player: { name: 'صديق', team: ['hana', 'ren'] } });
    await u1.waitState(s => s.phase === 'lobby' && s.players.length === 2);
    await u2.waitState(s => s.phase === 'lobby' && s.players.length === 2);
    check('matchmaking paired two players (ranked room)', u1.state.ranked === true && u1.code === u2.code);
    u1.send({ type: 'ready', ready: true });
    u2.send({ type: 'ready', ready: true });
    await u1.waitState(s => s.phase === 'battle' && s.fighters.length === 6);
    const main1 = u1.state.fighters.find(f => f.ownerId === u1.playerId && f.isMain);
    const main2 = u1.state.fighters.find(f => f.ownerId === u2.playerId && f.isMain);
    check('equipment boosts battle attack server-side', main1.attack >= main2.attack + 7, `atk ${main1.attack} vs ${main2.attack}`);
    check('battle log has English translation', Array.isArray(u1.state.logEn) && u1.state.logEn.some(l => /Arena|battle/i.test(l)));
    // summon when u1 main's turn arrives; otherwise play normally until then
    let summoned = false;
    for (let i = 0; i < 60 && !summoned && u1.state.phase === 'battle'; i++) {
      const st = u1.state;
      const fighter = st.fighters.find(f => f.id === st.turnFighterId);
      const actor = st.turnOwnerId === u1.playerId ? u1 : u2;
      const foes = st.fighters.filter(f => f.alive && f.side !== fighter.side);
      const beforeSeq = st.lastEvent ? st.lastEvent.seq : 0;
      if (st.turnOwnerId === u1.playerId && fighter.isMain) {
        actor.send({ type: 'action', action: { type: 'summon', targetId: foes[0].id } });
        summoned = true;
      } else {
        actor.send({ type: 'action', action: { type: 'attack', targetId: foes[0].id } });
      }
      await u1.waitState(s => s.phase === 'finished' || (s.lastEvent && s.lastEvent.seq > beforeSeq));
      await sleep(5);
    }
    scanEvents(u1);
    check('summon executed in battle', summoned && u1.events.concat([]).length >= 0 && u1.state.players.find(p => p.id === u1.playerId).summonUsed === true);
    const ratingBefore = 1000;
    const rankedEnd = await playBattle(u1, u2, 'ranked');
    check('ranked battle finished', rankedEnd.phase === 'finished' && !!rankedEnd.winner);
    await sleep(500);
    check('rating updated + rewards persisted server-side',
      (u1.account.rating !== ratingBefore || u2.account.rating !== ratingBefore) && u1.account.stats.battles >= 1,
      `ratings ${u1.account.rating}/${u2.account.rating}`);
    check('achievement unlocked + title via mail', Object.keys(u1.account.achievements).length + Object.keys(u2.account.achievements).length >= 1);
    const goldPersist = u1.account.gold;
    u1.close(); u2.close();
    await sleep(400);


    // solo adventure: free mission choice, default true 1v1, no forced team
    const solo = new Client('Solo'); await solo.connect();
    solo.send({ type: 'create_room', mode: 'solo', stage: 1, missionId: 'scout', difficulty: 'normal', player: { name: 'SoloHero', gender: 'female', element: 'fire', color: '#e63946', level: 5, team: ['yuna', 'goro'], loadout: ['fire1'], soloCompanion: false, petEnabled: false } });
    await solo.waitState(s => s.mode === 'solo' && s.phase === 'battle' && s.fighters.length === 2);
    check('solo defaults to true 1v1 (player alone vs one enemy)', solo.state.players.length === 1 && solo.state.fighters.filter(f => f.side === 'players').length === 1 && solo.state.fighters.filter(f => f.side === 'enemies').length === 1);
    check('solo loadout/difficulty/mission are honored', solo.state.missionId === 'scout' && solo.state.difficulty === 'normal' && solo.state.players[0].loadout.includes('fire1'));
    for (let i = 0; i < 120 && solo.state.phase === 'battle'; i++) {
      const st = solo.state;
      if (st.turnOwnerId !== solo.playerId) { await sleep(30); continue; }
      const foe = st.fighters.find(f => f.alive && f.side === 'enemies');
      const beforeSeq = st.lastEvent ? st.lastEvent.seq : 0;
      solo.send({ type: 'action', action: { type: i === 0 ? 'skip' : 'attack', targetId: foe.id } });
      await solo.waitState(s => s.phase === 'finished' || (s.lastEvent && s.lastEvent.seq > beforeSeq));
      await sleep(5);
    }
    check('solo 1v1 battle completed with mission rewards', solo.state.phase === 'finished' && solo.state.winner === 'players' && (solo.state.rewards.xp === 45 || solo.state.rewards.xp === 90),
      `winner=${solo.state.winner} rewards=${JSON.stringify(solo.state.rewards)}`);
    solo.close();

    // optional pet (level 5+) + flee/return to village
    const petSolo = new Client('PetSolo'); await petSolo.connect();
    petSolo.send({ type: 'create_room', mode: 'solo', stage: 6, missionId: 'zaroth', difficulty: 'easy', player: { name: 'PetHero', gender: 'male', element: 'wind', color: '#06d6a0', level: 6, team: ['kaito', 'yuna'], soloCompanion: false, petEnabled: true, petLevel: 6 } });
    await petSolo.waitState(s => s.mode === 'solo' && s.phase === 'battle' && s.fighters.length === 3);
    check('optional pet joins solo as player+pet vs one boss', petSolo.state.fighters.some(f => f.isPet && f.petStage === 2) && petSolo.state.fighters.filter(f => f.side === 'enemies').length === 1);
    for (let i = 0; i < 40 && petSolo.state.phase === 'battle' && petSolo.state.turnOwnerId !== petSolo.playerId; i++) await sleep(30);
    petSolo.send({ type: 'action', action: { type: 'flee' } });
    await petSolo.waitState(s => s.phase === 'finished' && s.winner === 'fled');
    check('solo flee returns safely with fled result', petSolo.state.winner === 'fled' && petSolo.state.rewards.fled === true);
    petSolo.close();

    // beginner training dummy is selectable/replayable
    const training = new Client('Training'); await training.connect();
    training.send({ type: 'create_room', mode: 'solo', stage: 0, missionId: 'training', difficulty: 'easy', player: { name: 'Trainee', gender: 'male', element: 'fire', color: '#e63946', level: 1, team: ['kaito', 'yuna'] } });
    await training.waitState(s => s.missionId === 'training' && s.phase === 'battle' && s.fighters.length === 2);
    check('academy training dummy battle starts 1v1', training.state.fighters[1].nameEn === 'Training Dummy');
    // dummy is static: it never damages the player on its turn
    const hpBefore = training.state.fighters.find(f => f.isMain).hp;
    for (let i = 0; i < 40 && training.state.turnOwnerId !== training.playerId; i++) await sleep(30);
    training.send({ type: 'action', action: { type: 'skip' } });
    await training.waitState(s => s.turnOwnerId === training.playerId && s.events.concat([s.lastEvent]).some(e => e && e.dummy));
    check('training dummy is a static target (no counterattack)', training.state.fighters.find(f => f.isMain).hp === hpBefore && training.state.fighters[1].kind === 'dummy');
    training.close();

    // teacher stage: fights back gently / encourages, never a dummy
    const teacher = new Client('Teacher'); await teacher.connect();
    teacher.send({ type: 'create_room', mode: 'solo', stage: 0, missionId: 'teacher', difficulty: 'easy', player: { name: 'Student', gender: 'male', element: 'fire', color: '#e63946', level: 2, team: ['kaito', 'yuna'] } });
    await teacher.waitState(s => s.missionId === 'teacher' && s.phase === 'battle' && s.fighters.length === 2);
    check('teacher training stage starts vs Teacher Renji', teacher.state.fighters[1].nameEn === 'Teacher Renji' && teacher.state.fighters[1].kind === 'teacher');
    for (let i = 0; i < 40 && teacher.state.turnOwnerId !== teacher.playerId; i++) await sleep(30);
    const teacherSeq = teacher.state.lastEvent ? teacher.state.lastEvent.seq : 0;
    teacher.send({ type: 'action', action: { type: 'skip' } });
    await teacher.waitState(s => s.turnOwnerId === teacher.playerId && s.lastEvent && s.lastEvent.seq > teacherSeq);
    check('teacher acts on his turn (gentle strike/encouragement)', teacher.state.log.join(' ').includes('المعلم') || (teacher.state.logEn || []).join(' ').includes('Teacher'));
    teacher.close();

    // story diversity missions exist server-side
    const storyIds = (teacher.state.soloMissions || []).map(m => m.id);
    check('story enemies include bandits/thieves/pirates/assassins/legendary dragon',
      ['bandit','thief','pirate','assassin','dragon'].every(id => storyIds.includes(id)), storyIds.join(','));

    // offline NPC team: random teammates + NPC enemy team, no second human
    const team = new Client('NpcTeam'); await team.connect();
    team.send({ type: 'create_room', mode: 'team', stage: 1, player: { name: 'TeamHero', gender: 'female', element: 'water', color: '#4361ee', level: 6, team: ['kaito', 'yuna'] } });
    await team.waitState(s => s.mode === 'team' && s.phase === 'battle' && s.fighters.length === 6);
    const allies = team.state.fighters.filter(f => f.side === 'players');
    const foes = team.state.fighters.filter(f => f.side === 'enemies');
    check('offline team is 3v3 with 2 random NPC teammates and 3 NPC enemies',
      team.state.players.length === 1 && allies.length === 3 && foes.length === 3 &&
      allies.filter(f => f.isNpc).length === 2 && new Set(allies.filter(f => f.isNpc).map(f => f.nameEn)).size === 2 &&
      Array.isArray(team.state.npcTeam) && team.state.npcTeam.length === 2,
      JSON.stringify({ npcTeam: team.state.npcTeam, allies: allies.map(f => f.nameEn), foes: foes.map(f => f.nameEn) }));
    // play until an NPC teammate has acted or battle ends, then flee offline
    for (let i = 0; i < 160 && team.state.phase === 'battle'; i++) {
      const st = team.state;
      if (st.turnOwnerId !== team.playerId) { await sleep(25); continue; }
      const foe = st.fighters.find(f => f.alive && f.side === 'enemies');
      const beforeSeq = st.lastEvent ? st.lastEvent.seq : 0;
      team.send({ type: 'action', action: i > 6 ? { type: 'flee' } : { type: 'attack', targetId: foe.id } });
      await team.waitState(s => s.phase === 'finished' || (s.lastEvent && s.lastEvent.seq > beforeSeq));
      await sleep(5);
    }
    check('offline NPC team battle progresses and can flee safely',
      team.state.phase === 'finished' && (team.state.winner === 'fled' || team.state.winner === 'players' || team.state.winner === 'enemies'),
      `winner=${team.state.winner}`);
    check('NPC teammates acted on their own turns', team.state.log.join(' ').includes('(NPC)') || (team.state.logEn || []).join(' ').includes('(NPC)'));
    team.close();
    // quality upgrade: unique enemy art, hero pose frames, animation/VFX/loading code
    const fsx = require('fs');
    const pub = path.join(__dirname, '..', 'public');
    const enemyArt = ['bandit','thief','pirate','assassin','dragon'].every(n =>
      fsx.existsSync(path.join(pub, 'assets', 'cut', `enemy-${n}.webp`)) && fsx.statSync(path.join(pub, 'assets', 'cut', `enemy-${n}.webp`)).size > 8000);
    check('unique original cutouts exist for bandit/thief/pirate/assassin/dragon', enemyArt);
    const poseArt = ['male','female'].every(g => ['idle','run','punch','kick','hurt','cast'].every(pose =>
      fsx.existsSync(path.join(pub, 'assets', 'poses', `hero-${g}-${pose}.webp`))));
    check('hero frame-pose sheets exist (idle/run/punch/kick/hurt/cast x2)', poseArt);
    const clientJs = fsx.readFileSync(path.join(pub, 'app.js'), 'utf8');
    check('client has interpolated movement + animation states + genjutsu/cinematic VFX',
      clientJs.includes('moveFighter') && clientJs.includes('setPose') && clientJs.includes('spawnGenjutsu') && clientJs.includes('cinematic'));
    check('client has loading/connection overlay with honest wake message',
      clientJs.includes('setLoading') && fsx.readFileSync(path.join(pub, 'index.html'), 'utf8').includes('loadingOverlay'));
    // reference-video update checks
    const srv = require('../server.js');
    check('element advantage cycle fire>wind>lightning>earth>water>fire',
      srv.elementAdvantage('fire','wind').kind === 'super' && srv.elementAdvantage('wind','fire').kind === 'resisted' &&
      srv.elementAdvantage('water','fire').mul === 1.2 && srv.elementAdvantage('earth','water').kind === 'super' &&
      srv.elementAdvantage('fire','fire').kind === null);
    check('hunting house ladder + double boss missions exist',
      ['hunt-wolf','hunt-oni','hunt-dragon','hunt-duo'].every(id => srv.SOLO_MISSIONS.some(m => m.id === id && m.hunt)) &&
      srv.SOLO_MISSIONS.find(m => m.id === 'hunt-duo').duo === 'oni');
    check('arena variety mapped by mission',
      new Set(Object.values(srv.ARENA_BY_MISSION)).size >= 5);
    const metaJs = fsx.readFileSync(path.join(pub, 'meta.js'), 'utf8');
    const cssTxt = fsx.readFileSync(path.join(pub, 'style.css'), 'utf8');
    check('client: tooltips, auto battle, timer seconds, hunting tab, festival rail',
      clientJs.includes('skillTip') && clientJs.includes('autoBattle') && clientJs.includes('timerSec') &&
      clientJs.includes('hunting') && clientJs.includes('sideRail') && clientJs.includes('SUPER EFFECTIVE'));
    check('redeem celebration + rarity frames',
      metaJs.includes('showRedeemCelebration') && metaJs.includes('Congratulations') && cssTxt.includes('rarity-mythic') && cssTxt.includes('data-arena'));
    check('painted arena backgrounds exist + wired by mission', ['arena-temple.webp','arena-rocky.webp','arena-festival.webp'].every(f=>fsx.existsSync(path.join(pub,'assets',f))) && clientJs.includes('ARENA_ART') && clientJs.includes('arena-festival.webp'));
    // clarity update 2026-12-25: seals/combat/skills/training/story readability
    const indexHtml = fsx.readFileSync(path.join(pub, 'index.html'), 'utf8');
    check('seals: counter, progress bar, skill name, slower readable sequence, release flash',
      indexHtml.includes('sealProgressFill') && indexHtml.includes('sealCount') && indexHtml.includes('sealSkill') &&
      clientJs.includes('seal-flash') && clientJs.includes('await sleep(470)') && cssTxt.includes('sealPopClear'));
    check('combat clarity: acting/target highlights, turn arrow, objective, wind-up, big damage',
      clientJs.includes('acting-now') && clientJs.includes('targeted-now') && clientJs.includes('turn-arrow') &&
      clientJs.includes('battleObjective') && clientJs.includes('windup') && cssTxt.includes('dmgUpClear') && cssTxt.includes('guidePulse'));
    check('skills clarity: readable CP cost, cooldown + lock badges, larger picture icons',
      clientJs.includes('lock-badge') && clientJs.includes('🔵') && cssTxt.includes('.act .cooldown') && cssTxt.includes('width:72px;height:72px'));
    check('training guidance: step hints, progress dots, teacher stage, pulsing required button',
      clientJs.includes('tut-hint') && clientJs.includes('tut-dot') && clientJs.includes('guide-pulse') &&
      clientJs.includes('المرحلة 2: ضد المعلم رينجي') && clientJs.includes('الخطوة 3 من 5'));
    check('story narration: scene cards, narrator, choice beats, EN outros for all chapters',
      clientJs.includes('STORY_SCENES') && clientJs.includes('story-narrator') && clientJs.includes('data-choice') &&
      clientJs.includes('STORY_OUTROS_EN') && (clientJs.match(/placeEn:/g) || []).length >= 10);
    check('smaller reference-scale fighters + pose-fx variants', cssTxt.includes('clamp(66px,12.5vw,128px)') && cssTxt.includes('poseRun') && cssTxt.includes('poseHurt') && cssTxt.includes('poseKick') && clientJs.includes('pose-fx'));
    // live double-boss battle: 2 huge enemies, arena set
    const hunt = new Client('Hunt'); await hunt.connect();
    hunt.send({ type: 'create_room', mode: 'solo', stage: 6, missionId: 'hunt-duo', difficulty: 'easy', player: { name: 'Hunter', gender: 'male', element: 'water', color: '#4361ee', level: 8, team: ['kaito','yuna'] } });
    await hunt.waitState(st => st.phase === 'battle');
    const huntFoes = hunt.state.fighters.filter(x => x.isEnemy);
    check('double-boss fight spawns 2 legendary bosses in temple arena',
      huntFoes.length === 2 && huntFoes.every(x => x.kind === 'legendary') && hunt.state.arena === 'temple',
      JSON.stringify({ foes: huntFoes.map(x => x.nameEn), arena: hunt.state.arena }));
    hunt.send({ type: 'action', action: { type: 'flee' } });
    await hunt.waitState(st => st.phase === 'finished');
    hunt.close();

    // ---- final cumulative: AI tiers/boss, world presence/party/chat/collect, dedupe ----
    check('AI tiers + boss phases helpers', srv.aiTierFor({ difficulty: 'easy' }, { kind: null, artKey: 'bandit' }) === 'easy' &&
      srv.aiTierFor({ difficulty: 'hard' }, { kind: null, artKey: 'bandit' }) === 'hard' &&
      srv.aiTierFor({ difficulty: 'easy' }, { kind: 'legendary', artKey: 'dragon' }) === 'boss' &&
      srv.bossPhaseFor({ hp: 90, maxHp: 100 }) === 1 && srv.bossPhaseFor({ hp: 50, maxHp: 100 }) === 2 && srv.bossPhaseFor({ hp: 20, maxHp: 100 }) === 3);
    const bossC = new Client('Boss'); await bossC.connect();
    bossC.send({ type: 'create_room', mode: 'solo', stage: 6, missionId: 'dragon', difficulty: 'hard', player: { name: 'BossHunter', gender: 'male', element: 'water', color: '#4361ee', level: 10, team: ['kaito','yuna'] } });
    await bossC.waitState(st => st.phase === 'battle');
    const bossF = bossC.state.fighters.find(x => x.isEnemy);
    check('boss fighter exposes boss bar fields + hard AI tier', bossF.isBoss === true && bossF.bossPhase === 1 && bossF.aiTier === 'boss');
    bossC.send({ type: 'action', action: { type: 'flee' } });
    await bossC.waitState(st => st.phase === 'finished'); bossC.close();

    const w1 = new Client('W1'); await w1.connect();
    const w2 = new Client('W2'); await w2.connect();
    w1.send({ type: 'world_join', player: { name: 'WorldOne', gender: 'male', element: 'fire', color: '#e63946', level: 5, team: ['kaito','yuna'] } });
    const wj1 = await w1.waitFor(m => m.type === 'world_joined');
    w2.send({ type: 'world_join', player: { name: 'WorldTwo', gender: 'female', element: 'water', color: '#4361ee', level: 6, team: ['kaito','yuna'] } });
    const wj2 = await w2.waitFor(m => m.type === 'world_joined');
    check('world presence: second player sees first real player', (wj2.players || []).some(x => x.name === 'WorldOne'));
    const wsState = await w1.waitFor(m => m.type === 'world_state' && (m.players || []).some(x => x.name === 'WorldTwo'), 6000).catch(() => null);
    check('world presence sync reaches first player (zone interest)', !!wsState);
    for (const mx of [320, 460, 600, 760]) { w1.send({ type: 'world_move', zone: 'village', x: mx, y: 0, face: 1, state: 'run' }); await sleep(180); }
    w1.send({ type: 'world_collect', objectId: 'herb-v1' });
    const collected = await w1.waitFor(m => m.type === 'world_collected', 6000).catch(() => null);
    check('world exploration collect validated by proximity', !!collected && collected.gold > 0);
    w1.send({ type: 'world_collect', objectId: 'herb-v1' });
    await sleep(300);
    check('world collect cannot repeat same spawn', w1.errors.some(e => /جُمع/.test(e)));
    w2.send({ type: 'world_chat', channel: 'world', text: 'مرحبا بالعالم' });
    const chatMsg = await w1.waitFor(m => m.type === 'world_chat' && /مرحبا/.test(m.text), 6000).catch(() => null);
    check('world chat delivered to same-zone player', !!chatMsg);
    w1.send({ type: 'world_party_invite', targetId: wj2.id });
    const invite = await w2.waitFor(m => m.type === 'world_party_invite', 6000).catch(() => null);
    check('world party invite delivered', !!invite);
    if (invite) {
      w2.send({ type: 'world_party_accept', partyId: invite.partyId });
      const partyMsg = await w1.waitFor(m => m.type === 'world_party' && m.party && m.party.members.length === 2, 6000).catch(() => null);
      check('world party formed with 2 members', !!partyMsg);
      w1.send({ type: 'world_party_battle', missionId: 'wolf' });
      await w1.waitState(st => st.phase === 'battle' && st.players.length === 2, 8000);
      check('party battle integration: 2 real players vs scaled foe', w1.state.fighters.filter(f => f.isMain).length === 2 && w1.state.fighters.some(f => f.isEnemy));
      w1.send({ type: 'action', action: { type: 'flee' } });
      await sleep(400);
    }
    w1.close(); w2.close();

    // duplicate actionId ignored (no double damage/turn)
    const dup = new Client('Dup'); await dup.connect();
    dup.send({ type: 'create_room', mode: 'solo', stage: 1, missionId: 'bandit', difficulty: 'easy', player: { name: 'DupHero', gender: 'male', element: 'fire', color: '#e63946', level: 8, team: ['kaito','yuna'] } });
    await dup.waitState(st => st.phase === 'battle' && st.turnOwnerId === dup.playerId);
    const foeBefore = dup.state.fighters.find(f => f.isEnemy).hp;
    dup.send({ type: 'action', actionId: 'same-id-1', action: { type: 'attack' } });
    await sleep(500);
    const foeAfter1 = dup.state.fighters.find(f => f.isEnemy).hp;
    dup.send({ type: 'action', actionId: 'same-id-1', action: { type: 'attack' } });
    await sleep(500);
    check('duplicate actionId does not double-apply', foeAfter1 <= foeBefore && dup.state.fighters.find(f => f.isEnemy).hp === foeAfter1);
    dup.close();

    // client final features present
    const worldJs2 = fsx.readFileSync(path.join(pub, 'world.js'), 'utf8');
    check('client world: presence interpolation party chat map collect', worldJs2.includes('world_join') && worldJs2.includes('remotes') && worldJs2.includes('world_party_invite') && worldJs2.includes('worldMap') && worldJs2.includes('world_collect'));
    check('client UX/perf/sound: tutorial quality visibility boss bar disconnect', clientJs.includes('maybeTutorial') && clientJs.includes('applyQuality') && clientJs.includes('visibilitychange') && clientJs.includes('bossBar') && clientJs.includes('disconnectBanner') && clientJs.includes('seal-success') && clientJs.includes('boss-warn'));
    check('client meta: pvp challenge clan points season', metaJs.includes('pvp_challenge') && metaJs.includes('clan points') || metaJs.includes('نقطة عشيرة'));


    const cssFix = fsx.readFileSync(path.join(pub, 'style.css'), 'utf8');
    check('screenshot fix: compact skill banner + small bottom seal panel', cssFix.includes('Screenshot fix 2026-12-25') && cssFix.includes('-webkit-line-clamp:2') && cssFix.includes('width:min(140px,36vw)') && cssFix.includes('bottom:104px'));
    check('screenshot fix: story button contrast + HUD grid no overlap', cssFix.includes('.story-choice,.story-choices .big') && cssFix.includes('color:#2b1608') && cssFix.includes('#battleTop{display:grid'));
    // PvP challenge accept/reject + clan ranking fields (functional, two accounts)
    const pc1 = new Client('PC1'); await pc1.connect();
    const pc2 = new Client('PC2'); await pc2.connect();
    const sfx2 = Math.floor(Math.random() * 1e6);
    pc1.send({ type: 'auth_register', username: 'chal' + sfx2, password: 'secret123', character: { name: 'Challenger' } });
    await pc1.waitAccount(a => a.username === 'chal' + sfx2);
    pc2.send({ type: 'auth_register', username: 'def' + sfx2, password: 'secret123', character: { name: 'Defender' } });
    await pc2.waitAccount(a => a.username === 'def' + sfx2);
    pc1.send({ type: 'meta', action: 'pvp_challenge', targetId: pc2.account.id });
    const chalMsg = await pc2.waitFor(m => m.type === 'pvp_challenge', 6000).catch(() => null);
    check('pvp challenge delivered to target', !!chalMsg);
    if (chalMsg) {
      pc2.send({ type: 'meta', action: 'pvp_challenge_accept', targetId: chalMsg.from });
      await pc2.waitState(st => st.mode === 'arena' && st.players.length === 2, 8000);
      check('pvp challenge accept creates arena room for both', pc2.state.players.length === 2);
      pc2.send({ type: 'leave' }); await sleep(300);
    }
    pc1.send({ type: 'meta', action: 'clan_create', name: 'Clan' + sfx2 });
    await pc1.waitAccount(a => !!a.clan);
    check('clan created with points/activity fields', typeof pc1.account.clan.points === 'number' && Array.isArray(pc1.account.clan.activity));
    pc1.send({ type: 'meta', action: 'clan_list' });
    const clanListMsg = await pc1.waitFor(m => m.type === 'clan_list', 6000).catch(() => null);
    check('clan ranking list sorted with rank+points', !!clanListMsg && clanListMsg.clans.length >= 1 && clanListMsg.clans[0].rank === 1 && typeof clanListMsg.clans[0].points === 'number');
    pc1.close(); pc2.close();

    const healthQ = await (await fetch(`http://127.0.0.1:${PORT}/health`)).json();
    check('health reports storage mode honestly', typeof healthQ.storage === 'string' && healthQ.storage.length > 0, healthQ.storage);

    // persistence across server restart (same DATA_DIR)
    server.kill('SIGTERM');
    await sleep(600);
    const server2 = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
      env: { ...process.env, PORT: String(PORT), TURN_SECONDS: '30', GAME_SEED: '7', DATA_DIR: dataDir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    try {
      await waitHealth();
      const u3 = new Client('U3'); await u3.connect();
      u3.send({ type: 'auth_login', username: 'monir' + suffix, password: 'secret123' });
      await u3.waitAccount(a => a.username === 'monir' + suffix);
      check('account persists across server restart (JSON DB)', u3.account.gold === goldPersist && !!u3.account.summons.owned['fox-ember'] && (u3.account.redeemedCodes || []).includes('MOONLIGHT2026') && !!u3.account.summons.owned['owl-moonlight'],
        `gold ${u3.account.gold} vs ${goldPersist}`);
      u3.close();
    } finally { server2.kill('SIGTERM'); }

  } finally {
    server.kill('SIGTERM');
  }
  console.log(failures === 0 ? '\n🎉 ALL TESTS PASSED' : `\n💥 ${failures} TEST(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}
main().catch(err => { console.error('💥 TEST ERROR:', err); process.exit(1); });
