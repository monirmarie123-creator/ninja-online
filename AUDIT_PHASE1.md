# SHINOBI LEGENDS — Phase 1 Audit (2026-12-25)

Scope: existing project only, no rebuild, no feature deletion. Backup of modified
files: `backup-phase1-20261225/`. Method: full file inventory, `node --check`
on server/meta/client, `npm test` (all checks passed before and after),
asset-reference scan (48 referenced assets, 0 missing), code review of battle
logic, seals, HP, accounts/save, multiplayer, performance sizes.
Not verified (no live browser / real iPhone in this environment): console
errors in a real browser, touch feel, audible sound on iPhone, FPS on weak
phones, two-device open-world presence. These are marked unverified, not passed.

## Findings by priority

### P0 — critical
- None found. Server-authoritative battle math, HP clamped at 0
  (`server.js` dealDamage/DoT), heals clamped at maxHp, chakra never negative
  (cost checked before deduction), defeated fighters cannot act (turn owner +
  alive checks), duplicate rewards guarded (rewardApplied / claim checks in meta).

### P1 — important
1. **Hand seals were display-only** (`server.js` skill branch applied damage
   immediately; client only animated the sequence). User order 4 requires
   player input. **Fixed in phase 1:** server-generated random sequence
   (12 zodiac seals incl. dog/hare), per-input server validation, timer,
   Perfect/Great/Good/Failed rating multiplying power (1.25/1.1/1.0/0.6–0.7),
   cancel, debounce, disconnect cleanup, no other action during challenge.
2. **Permanent saving not activated:** `DATABASE_URL` Postgres support exists
   in `meta.js`, but production still runs `storage: json-file` on ephemeral
   Render disk — accounts can be lost on redeploy. Needs user's free DB
   account + env var (later phase, with user). Not claimed as done.
3. **Disabled skill buttons gave no reason** and double-tap could send two
   actions. **Fixed:** reason toast (level/cooldown/chakra/items), 1.3s
   action lock.

### P2 — medium
4. HP bar had only a low state; no green/yellow/red progression or %.
   **Fixed:** proportional bar, green >55%, yellow >28%, red + pulse below,
   numbers + percent, smooth transition, clamped display.
5. Battle action bar sizing/spacing inconsistent across breakpoints.
   **Improved:** uniform 68px circular buttons (60px small phones), 14px gaps,
   hover/press feedback, bottom bar wrap. Full multi-device visual QA unverified.
6. Asset weight: `public/` ≈6.5MB; town images ≈500KB each, app.js ≈165KB,
   style.css ≈83KB. Acceptable for now; lazy-loading/compression is order 11
   (later phase). Cache headers already set (images 7d immutable).
7. Enemy/NPC AI is weighted-random (order 8, later phase); boss phases are
   order 15 (later phase).

### P3 — cosmetic
8. Seal hands are original SVG poses, not hand-drawn frame animation;
   non-hero fighters use CSS pose variants. Frame sheets per character remain
   future work.
9. Story choices affect dialogue only, not branching outcomes.

## Phase 1 implemented (orders 2–7 highest value + open-world prototype)
- Battle UI: uniform circular bottom bar, spacing, hover/press, disabled
  reasons, double-tap lock, effects on/off toggle (persisted).
- HP bars as above; chakra bar already proportional with numbers.
- Interactive hand seals as above; auto-battle answers seals; training
  highlights the next seal; rating shown in skill banner and log (AR/EN).
- Element techniques: existing balance kept (cost/cooldown/power/status per
  tier, element advantage ±20%); skill info tooltip already present; seal
  rating adds tactical variance so strongest skill is not always best.
- Animation/VFX: existing wind-up/travel/impact, shake, banners kept;
  effects toggle added. No heavy new effects (FPS-safe).
- Battle logic: existing tests extended — bot now answers seal challenges;
  new checks for seals UI, HP colors, reasons, lock, fx toggle, world file.
  `npm test`: ALL PASSED (88 check calls in suite).
- Open World Alpha prototype (`public/world.js`, separate mode from village
  hotspot 🌍): side-scrolling Moonlight Village + Training Forest, camera,
  parallax, walk/run, jump + double jump, chakra dash, platforms/gravity/
  collision bounds, 3 NPCs with dialogue, torii gate zone transfer, wandering
  foes in forest that hand off to existing solo battles, touch + keyboard
  controls, exit to village. Original canvas-drawn scenery (reference images
  style only). **Not yet:** real players visible in world, friends/party in
  world, world chat, server position sync — those are the multiplayer
  open-world orders for later phases; not faked.

## Remaining orders (later phases, awaiting approval)
8 enemy AI tiers/boss behavior · 9 multiplayer audit depth · 10 accounts/
permanent DB activation + backup · 11 performance + graphics settings ·
12 UX onboarding · 13 sound depth · 14 quests/achievements depth ·
15 boss phases · 16 clans depth · 17 PvP matchmaking/seasons ·
18 full QA matrix · open-world real-time presence, friends/party/chat,
world map/zones beyond village+forest, world quests/exploration,
mountains/desert/caves after alpha stabilizes.
