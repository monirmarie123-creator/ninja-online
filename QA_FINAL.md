# SHINOBI LEGENDS — QA Report, final cumulative update (orders 8–18 + open world)
Date: 2026-12-25. Existing project only; backup in `backup-final-20261225/`. Not deployed by this agent — parent uploads/verifies live.

## Implemented
- **Order 8 Enemy AI**: tiers Easy/Normal/Hard/Boss from difficulty+boss kind. Visible-state decisions only (HP/chakra/element/status/cooldown): target selection (random→weakest→element-advantage finisher), defend at low HP, charge when chakra-starved, support heal, no consecutive repeat action, easy mistakes (weakest skill).
- **Order 9 Multiplayer**: existing rooms/invite/ready/reconnect kept; added host tracking + host transfer on leave/disconnect, maxPlayers, duplicate-join rejection, duplicate `actionId` dedupe (no double damage), WS rate limit (40 msg/s), error ring-buffer log + `/health` errors/worldPlayers.
- **Order 10 Accounts/save**: scrypt hashing + timing-safe compare (existing), login rate limit, account field migration (`ensureAccount`), `.bak` copy before DB overwrite, periodic backup (daily file copy / Postgres row id=2), server-validated rewards once per battle (existing). **Permanent DB still NOT activated** — `DATABASE_URL` support only; needs user's free Postgres account. Storage honestly reports `json-file`.
- **Order 11 Performance**: lazy/idle art preload, Low quality skips preload + fx-off + reduced animation, Low/Medium/High setting persisted local+account, music pauses when tab hidden, lazy lobby images, existing cache headers. Public assets ~6.5MB (unchanged art).
- **Order 12 UX**: first-time 5-step tutorial overlay (village/battle/seals/HP-CP/online, AR/EN, skip), confirm before leaving battle, disconnect banner, existing loading overlay, RTL/LTR preserved.
- **Order 13 Sound**: distinct seal-success/seal-fail, boss-warn/boss-phase, collect, heal/potion (existing), boss music mode (faster taiko), separate music/SFX volumes + mute saved local+account (existing).
- **Order 14 Quests/achievements**: added training/online/clan/exploration/perfect-seals quests; achievements perfect seals, clan join, first chapter, explorer. Rewards server-side, claim-once (existing guards). Perfect-seal count tracked per battle server-side.
- **Order 15 Bosses**: 3 phases (100/60/30%), phase log/event/sound, phase-2 speed+ATK up, phase-3 chakra refill + telegraphed final attack with one-turn warning (defend halves it), special boss HP bar with phase + warning, boss music.
- **Order 16 Clans**: points (+25/member win), level from points, activity log, ranking list (rank+points), weekly clan reward claim once/week at 100+ points, server permission checks (existing leader/officer).
- **Order 17 PvP**: challenge → accept/reject (confirm dialog), matchmaking prefers close rating (±250) + level (±4), expanding after 20s wait; monthly season points/wins + tier reward claim (100/300/600, once each); history + Elo (existing).
- **Order 18 QA**: this report; automated suite below.
- **Open world**: real presence over existing WebSocket — join/move with server clamp + anti-teleport speed check + portal-only zone transfer, zone interest management (only same-zone players sent), 120ms broadcast, client interpolation, names/levels drawn; world+party chat (rate-limited, mute), party invite/accept/reject/leave/kick (leader), max 4; world map (village/forest + locked mountains/desert/caves, player/party positions); exploration collectibles (herbs/chests, proximity-validated, respawn 60s, no repeat, account rewards server-side / guest profile); party battle integration (2–4 real players vs scaled foe in existing battle system). Friends: existing account friends + world party invite by presence; accountId exposed for friend requests.

## Tests actually performed
- `npm test` — **ALL PASSED** (106 `check(` calls in suite). New functional checks: AI tier/boss phase helpers, boss bar fields, two-client world presence both directions, collect proximity + no-repeat, world chat, party invite/accept/form, party battle 2 real players, duplicate actionId no double-apply, PvP challenge delivery + accept creates arena, clan points/activity/ranking. All pre-existing checks still pass (arena/co-op/solo/team/training/story/seals/accounts persistence across restart/ranked/summons/redeem).
- `node --check` on server.js, meta.js, public/app.js, public/world.js, public/meta.js, test file.
- Local smoke: server boot + `/health` + page/world.js HTTP 200 (see parent handoff).

## Not verified / honest partials
- No real iPhone touch/sound/FPS test; no two physical devices (two simulated WS clients instead).
- Permanent database not activated (needs user's free DB account + `DATABASE_URL`).
- Clan wars, mountains/desert/caves zones, world boss events: not built (map shows locked; alpha zones only, per orders).
- Frame-drawn animation still heroes only; other fighters CSS pose variants; seal hands SVG.
- Matchmaking expansion after 20s not separately timed in tests; season/clan reward claim paths code-reviewed, threshold claims not exercised end-to-end (points accrual tested via fields only).
- Guest world rewards are client-profile only (accounts are server-side).

## Changed files
server.js, meta.js, public/app.js, public/world.js, public/meta.js, public/index.html, public/style.css, test/multiplayer.test.js, QA_FINAL.md (new), SHINOBI_LEGENDS_STATUS.md
