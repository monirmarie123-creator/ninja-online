# 🥷 SHINOBI LEGENDS — نينجا أونلاين

لعبة RPG نينجا أونلاين بفريق 3 شخصيات: **أرينا فريق ضد فريق** أو **مهمة مشتركة** (6 حلفاء ضد 3 أعداء وزعيم).
Online ninja RPG with 3-character teams: **team-vs-team arena** or **co-op mission** (6 allies vs 3 enemies incl. boss).

- غرف برمز دعوة قصير + رابط مشاركة (`?room=CODE`) — Invite-code rooms + shareable link
- معارك بالتناوب يديرها الخادم (لا غش): ترتيب بالسرعة، نقدي/تفادٍ، تأثيرات حالة، نينجتسو بأختام يد مسماة، تايجتسو، غينجتسو، ألتميت، هجوم مشترك، علاج/درع حليف، **شحن شاكرا بهالة زرقاء**
- Server-authoritative battles: speed turn order, crit/dodge, status effects, named hand-seal ninjutsu, taijutsu, genjutsu, ultimates, combined team attack, ally heal/shield, **blue-aura chakra charge**
- فريق رئيسي + رفيقان (مهاجم/داعم/مدافع) تختارهما من 6 رفقاء — Main + 2 companions (attacker/support/defender) picked from 6
- عربي/إنجليزي مع RTL/LTR وإعدادات حجم موسيقى/مؤثرات — Arabic/English toggle, music/SFX volume settings
- 5 عناصر (نار/ماء/برق/أرض/ريح)، ذكر/أنثى، ألوان زي، **شجرة مهارات** تُفتح بالمستوى
- 5 elements, male/female, outfit colors, **skill tree** with level unlocks
- رسومات أنمي أصلية بملامح وجه، حركات أختام يد، مقذوفات عنصرية، أزرار أيقونات
- Original anime-style art with faces, hand-seal animations, element projectiles, icon buttons
- موسيقى يابانية في اللوبي وموسيقى أكشن في القتال (مولّدة برمجيًا، بدون أصوات بشرية) + مؤثرات وزر كتم
- Generated Japanese-style lobby music + action battle music (instrumental only) + SFX + mute
- شاشة أفقية مناسبة للآيفون، تقدّمك محفوظ على جهازك (localStorage)
- Landscape iPhone-friendly UI; progress saved on your device (localStorage)
- **حسابات وخادم تقدّم**: تسجيل/دخول (كلمات سر مشفرة scrypt)، حفظ على الخادم في `data/db.json`، وضع ضيف ما زال يعمل
- **Accounts + server persistence**: register/login (scrypt-hashed passwords), saved in `data/db.json`; guest mode still works
- **معدات وحقيبة ومتجر**: أسلحة/دروع/إكسسوارات/جرعات/مواد، ندرة عادي→خرافي، تجهيز/مقارنة/بيع/ترقية بالمواد — تؤثر فعليًا في المعركة
- **Equipment/inventory/shop**: weapons/armor/accessories/consumables/materials, common→mythic rarity, equip/compare/sell/upgrade — real battle stats
- **خريطة عالم ومهام وNPC**: 7 مناطق، مهام رئيسية/جانبية/يومية/أسبوعية/قابلة للتكرار/زعيم بمكافآت على الخادم
- **World map, quests, NPCs**: 7 regions; main/side/daily/weekly/repeatable/boss quests with server rewards
- **استدعاءات**: 6 مخلوقات أصلية (هجوم/علاج/درع/تقوية) تُستدعى مرة في المعركة
- **Summons**: 6 original creatures (attack/heal/shield/buff), once per battle
- **اجتماعي**: أصدقاء (طلب/قبول/حظر/إبلاغ)، رسائل خاصة، دعوة صديق لغرفتك، عشائر (إنشاء/دعوة/أدوار/دردشة/طرد)
- **Social**: friends (request/accept/block/report), DMs, room invites, clans (create/invite/roles/chat/kick)
- **بريد وإنجازات وألقاب ومكافأة يومية وفعاليات** — كل المطالبات على الخادم ومن دون تكرار
- **Mail, achievements, titles, daily rewards, events** — server-validated, no duplicate claims
- **بحث مباراة وتصنيف Elo**: مباريات ودية ومصنفة، سجل ومتصدرون
- **Matchmaking + Elo rating**: casual & ranked queues, history, leaderboard
- إعدادات: حجم موسيقى/مؤثرات، جودة رسوم، حركات، إشعارات، لغة عربي/إنجليزي (سجل القتال مترجم أيضًا)
- Settings: music/SFX volume, graphics quality, animations, notifications, ar/en (battle log translated too)

> ⚠️ **تنبيه الحفظ على Render المجاني**: نظام الملفات مؤقت — `data/db.json` قد يُمسح عند إعادة النشر/إعادة التشغيل. للإطلاق العام: قرص دائم (persistent disk) أو PostgreSQL خارجي.
> ⚠️ **Render free persistence**: the filesystem is ephemeral — `data/db.json` can be wiped on redeploy/restart. For public launch use a persistent disk or external Postgres.

---

## التشغيل محليًا — Run locally

```bash
cd ninja-online
npm install
npm start
# افتح http://localhost:3000
```

للعب مع صديق على نفس الشبكة: افتح `http://<عنوان-IP-جهازك>:3000` من هاتفه.
Same-network play: open `http://<your-computer-IP>:3000` on your friend's phone.

## الاختبارات — Tests

```bash
npm test
```

يشغّل خادمًا حقيقيًا ولاعبَين محاكاة عبر WebSocket (49 فحصًا): فرق 3، ترتيب سرعة، أختام يد، تأثيرات حالة ونزيف، ألتميت، هجوم مشترك، علاج حليف، نقدي/تفادٍ، معركتا أرينا ومهمة مشتركة حتى النصر، رفض الحركات خارج الدور، وقطع/عودة الاتصال، حسابات/حفظ عبر إعادة تشغيل الخادم، معدات في المعركة، مهام/بريد/يومي بلا تكرار، استدعاء، أصدقاء/عشيرة/رسائل، وبحث مباراة مصنفة وتصنيف.
Runs the real server with two simulated WebSocket clients (28 checks): 3-fighter teams, speed order, hand seals, status effects/DoT, ultimate, combined attack, ally heal, crit/dodge, two arena battles + co-op to victory, out-of-turn rejection, reconnect.

---

## النشر على الإنترنت — Deploy online (so friends can join from anywhere)

> ⚠️ تحتاج حسابًا واحدًا فقط تنشئه بنفسك عند مزوّد الاستضافة. لا تشارك كلمة مرورك مع أحد.
> ⚠️ You only need **one account that you create yourself** at a hosting provider. Never share your password.

### الخيار 1: Render (الأسهل — مجاني للبدء) — Option 1: Render (easiest, free to start)

1. أنشئ حسابًا على [render.com](https://render.com) (يمكن الدخول بحساب GitHub أو Google).
   Create an account at [render.com](https://render.com).
2. ارفع مجلد `ninja-online` إلى مستودع GitHub خاص أو عام.
   Push the `ninja-online` folder to a GitHub repository.
3. في Render: **New → Web Service** واختر المستودع.
   In Render: **New → Web Service**, pick the repo.
4. الإعدادات — Settings:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: `Free`
5. اضغط **Deploy**. بعد دقائق ستحصل على رابط مثل `https://ninja-online.onrender.com` — هذا رابط لعبتك!
   Click **Deploy**. You'll get a URL like `https://ninja-online.onrender.com` — that's your game link!
6. افتح الرابط، أنشئ غرفة، وشارك رابط الدعوة مع صديقك عبر واتساب.
   Open it, create a room, and share the invite link with your friend on WhatsApp.

**حدود الخطة المجانية:** الخادم «ينام» بعد ~15 دقيقة بدون لاعبين، وأول فتح بعدها يأخذ ~30–60 ثانية للاستيقاظ.
الترقية المدفوعة (~7$/شهر) تلغي النوم.
**Free-tier limits:** the server sleeps after ~15 min idle; first load then takes ~30–60s to wake. Paid (~$7/mo) removes sleep.

### الخيار 2: Railway — Option 2: Railway

1. حساب على [railway.app](https://railway.app) ثم **New Project → Deploy from GitHub repo**.
2. Railway يكتشف Node تلقائيًا ويشغّل `npm start`. أضف **Generate Domain** من إعدادات الخدمة للحصول على رابط عام.
   Railway auto-detects Node and runs `npm start`. Click **Generate Domain** for a public URL.
3. التكلفة: رصيد تجريبي ثم خطط تبدأ من ~5$/شهر حسب الاستخدام.
   Cost: trial credit, then usage-based plans from ~$5/mo.

### الخيار 3: Fly.io (باستخدام Dockerfile المرفق) — Option 3: Fly.io (uses the included Dockerfile)

```bash
# بعد إنشاء حساب fly.io وتثبيت flyctl
fly launch --no-deploy   # اختر اسمًا ومنطقة قريبة
fly deploy
```

التكلفة: آلات صغيرة قد تكون ضمن حدود مجانية/رخيصة جدًا حسب المنطقة والاستخدام.
Cost: small machines can be free-tier/very cheap depending on region and usage.

### الخيار 4: خادم VPS خاص — Option 4: Your own VPS

```bash
git clone <repo> && cd ninja-online
npm install --omit=dev
PORT=3000 npm start          # أو استخدم Docker: docker build -t ninja . && docker run -p 3000:3000 ninja
```

ضَع Nginx/Caddy أمامه لشهادة HTTPS (مهم ليعمل WebSocket الآمن `wss://`).
Put Nginx/Caddy in front for HTTPS (needed for secure `wss://`).

### متغيرات البيئة — Environment variables

| المتغير | الافتراضي | المعنى |
|---|---|---|
| `PORT` | `3000` | منفذ الخادم (المنصات تضبطه تلقائيًا) — server port (platforms set it) |
| `TURN_SECONDS` | `45` | ثواني كل دور قبل الدفاع التلقائي — seconds per turn before auto-defend |
| `ROOM_TTL_MINUTES` | `30` | تنظيف الغرف الفارغة بعد هذه الدقائق — empty-room cleanup |

فحص الصحة: `GET /health` يعيد `{"ok":true,"rooms":N}` — Health check: `GET /health`.

---

## كيف يلعب الأصدقاء؟ — How friends join

1. افتح رابط اللعبة المنشور، اصنع شخصيتك (اسم، جنس، عنصر، لون).
2. اضغط **«إنشاء غرفة أرينا»** أو **«إنشاء مهمة مشتركة»**.
3. اضغط **«مشاركة»** أو **«نسخ رابط الدعوة»** وأرسله لصديقك (واتساب مثلًا).
4. صديقك يفتح الرابط، يصنع شخصيته، ويضغط **«انضم برمز»** (الرمز ممتلئ تلقائيًا من الرابط).
5. كلاكما يضغط **«أنا جاهز»** وتبدأ المعركة! دوّرا الهاتف للوضع الأفقي، والصوت يبدأ بعد أول لمسة.

1. Open the deployed game link and create your character.
2. Tap **Create arena room** or **Create co-op mission**.
3. Tap **Share / Copy invite link** and send it to your friend.
4. Your friend opens it, creates a character, and taps **Join with code** (pre-filled from the link).
5. Both tap **Ready** and the battle starts! Rotate to landscape; audio starts after the first tap.

---

## حدود النسخة الأولى — v1 limitations (known)

- **الغرف في ذاكرة الخادم:** إذا أُعيد تشغيل الخادم تختفي الغرف الجارية. شغّل نسخة خادم واحدة فقط (لا توسّع أفقي).
  Rooms are in server memory: a restart drops live rooms. Run a single server instance.
- **لا حسابات:** التقدّم (مستوى/ذهب/انتصارات) محفوظ في متصفح كل لاعب؛ مسح بيانات المتصفح يمحوه، ولا ينتقل بين الأجهزة.
  No accounts: progress lives in each player's browser; clearing site data erases it and it doesn't sync across devices.
- **المستوى يأتي من جهاز اللاعب** (محدود بحد أقصى 20)؛ كل حسابات القتال نفسها على الخادم ولا يمكن التلاعب بها أثناء المعركة.
  Level is client-reported (capped at 20); all battle math is server-side and can't be tampered with mid-battle.
- لاعبان كحد أقصى لكل غرفة، ومهمة مشتركة واحدة (عدوّان بينهما زعيم).
  Max 2 players per room; one co-op mission (two enemies including a boss).
- قطع الاتصال: مهلة 90 ثانية للعودة لنفس الغرفة، بعدها يُحتسب انسحابًا.
  Disconnects get a 90-second reconnect grace period, then count as a forfeit.
- الخطوة التالية للنشر التجاري: حسابات لاعبين + قاعدة بيانات + App Store (حساب مطوّر Apple بـ99$/سنة ومراجعة).
  Next step for a commercial launch: player accounts + database + App Store (Apple Developer account, $99/yr, review).

## البنية — Project structure

```
ninja-online/
├── server.js               # HTTP + WebSocket server, rooms, authoritative battles
├── public/
│   ├── index.html          # Arabic RTL UI (lobby / room / battle / skill tree)
│   ├── app.js              # client logic, SVG fighters, generated audio, animations
│   └── style.css           # landscape-first styling
├── test/multiplayer.test.js
├── Dockerfile
├── package.json            # npm start / npm test
└── README.md
```

## ✨ تحديث البداية والرسومات (2026-12-19)
- شاشة بداية (Splash) جديدة: عنوان SHINOBI LEGENDS، قمر وغابة بامبو وبوابة وفوانيس متحركة، بطل وفريقه، أزرار العب الآن / تسجيل الدخول / ضيف / كيف تلعب.
- إعادة رسم كل الشخصيات (لاعب/رفقاء/أعداء/زعيم/NPC) بوجوه أنمي مفصلة وشعر طبقي وأسلحة مميزة وتظليل خلوي وتعابير.
- New splash screen (animated bamboo/moon/torii/lanterns, hero team, Play/Login/Guest/How-to-play) and a full character-art redraw (detailed anime faces, layered hair, distinct weapons, cel shading, expressions).

## 2026-12-20 update
Full-screen anime town lobby, true solo 1v1 with free mission/difficulty/element/loadout choice, 6-chapter story with dialogue, Luma pet progression/evolution, academy beginner training, combat timeline + Attack/Charge/Run/Skip, and profile element-point allocation. See `SHINOBI_LEGENDS_STATUS.md` for details and honest limitations.
