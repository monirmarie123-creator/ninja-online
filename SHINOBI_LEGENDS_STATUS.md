# SHINOBI LEGENDS — تقرير حالة المشروع وخطة التطوير

> فحص بتاريخ 2026-12-19. المشروع الحالي: `~/workspace/ninja-online/` (عميل ويب + خادم Node.js).
> توجد أيضًا نسخة فردية برابط مباشر (artifact slug: `l-b-nynj-2`) لم تُفحص ملفاتها هنا؛ هي مرجع بصري/لعب فردي، والمشروع الأونلاين هو الأساس المستقبلي.
> قاعدة التقرير: لا ميزة تُعتبر "مكتملة" إلا إذا كانت منفذة ومختبَرة فعليًا.

## 1) البنية الحالية (Architecture)

| الجزء | التقنية | الملفات |
|---|---|---|
| الخادم | Node.js ≥18 + `ws` (WebSocket)، بلا إطار عمل، بلا قاعدة بيانات | `server.js` (509 أسطر) |
| العميل | HTML/CSS/JS خام، عربي RTL، أفقي، رسم SVG، صوت مولّد برمجيًا | `public/index.html`, `public/app.js` (519), `public/style.css` (114) |
| الاختبارات | اختبار تكامل بلاعبَين WebSocket وهميَّين | `test/multiplayer.test.js` (199) |
| النشر | Render Blueprint جاهز + Dockerfile + README عربي/إنجليزي | `render.yaml`, `Dockerfile`, `README.md`, `.env.example` |

- الخادم **موثوق (server-authoritative)** في حسابات المعركة: الأدوار، الصحة، الشاكرا، التهدئة، الضرر، الفائز.
- الغرف في **ذاكرة الخادم فقط** (رمز دعوة 5 أحرف، لاعبان كحد أقصى، تنظيف بعد خمول، إعادة اتصال خلال 90 ثانية، مؤقّت دور 45 ثانية → دفاع تلقائي).
- تقدّم اللاعب (XP/ذهب/انتصارات/مستوى) في **localStorage بالمتصفح فقط** — لا حسابات ولا مزامنة.
- كل المحتوى أصلي (أسماء/مهارات/رسم SVG/موسيقى مولّدة)، بلا أي أصول منسوخة.

## 2) نتيجة الاختبارات

`npm test` — **نجحت كلها: 17/17** (فحص 2026-12-19):
صحة الخادم، تقديم العميل العربي RTL، إنشاء غرفة أرينا برمز، انضمام لاعب ثانٍ، رفض الحركة قبل البدء وخارج الدور، معركة أرينا كاملة حتى فائز ومكافآت وصحة الخاسر 0 على الخادم، مباراة إعادة، مهمة تعاونية ضد عدوَّين (منهما زعيم) حتى نصر الفريق ومكافآت مشتركة (60 XP / 80 ذهب)، وانقطاع/إعادة اتصال.
`node --check` سليم للخادم والعميل. الصوت/الحركة على آيفون حقيقي **غير مختبَرة** في هذه البيئة.

## 3) ما يعمل فعليًا اليوم ✅

- إنشاء شخصية: اسم، جنس (ذكر/أنثى)، 5 عناصر، لون زي، معاينة SVG بملامح وجه.
- غرف أصدقاء: إنشاء/انضمام برمز أو رابط دعوة `?room=CODE`، حالة جاهزية، مغادرة، إعادة مباراة.
- أرينا PvP 1 ضد 1 + مهمة تعاونية لاعبَين ضد حارس + زعيم واحد.
- قتال بالتناوب: هجوم سيف، 3 مهارات لكل عنصر (تُفتح بمستويات 1/3/6) بتكلفة شاكرا وتهدئة، **شحن شاكرا بهالة** (+45% شاكرا و+35% قوة للمهارة التالية)، دفاع (نصف الضرر + شاكرا)، جرعات (3)، اختيار هدف في التعاوني، سجل قتال، لافتة اسم مهارة، أرقام ضرر، حركة اندفاع/أختام يد مبسطة.
- مكافآت XP/ذهب، مستوى مشتق من XP (حتى 20)، شاشة شجرة مهارات عرضية لكل العناصر.
- صوت مولّد: موسيقى لوبي بطابع ياباني، موسيقى قتال سريعة بلا أصوات بشرية، مؤثرات، زر كتم.
- نشر جاهز: `render.yaml` (خطة مجانية، فرانكفورت، فحص `/health`) + Dockerfile.

## 4) جزئي / يحتاج إكمال ⚠️

- **شجرة المهارات**: عرض فقط — لا نقاط مهارة، لا تعلّم/تجهيز، و3 مهارات فقط لكل عنصر (النسخة الفردية فيها 6 وشجرة حقيقية؛ الأونلاين متأخر عنها).
- **الأزرار**: أيقونات إيموجي بمربعات، ليست الأيقونات الدائرية المضيئة أسفل اليمين ولا خلفيات البامبو/المانغا الملوّنة التي وصلتها النسخة الفردية. الأونلاين بصريًا أقدم.
- **أختام اليد**: اهتزاز وتوهج مبسط، ليست تسلسلات أختام مسماة (نمر/تنين...) لكل مهارة.
- **المكافآت والمستوى**: الخادم يعلن المكافأة لكن العميل يطبّقها على localStorage، والمستوى مُرسل من العميل (مقصوص عند 20). قابل للتلاعب محليًا؛ حماية التكرار في الذاكرة فقط (`rewardedBattle`) فإعادة الاتصال بغرفة منتهية بعد تحديث الصفحة قد تعيد تطبيق المكافأة.
- **الأمان**: لا مصادقة، لا حد لمعدل الرسائل/حجمها، لا تحقق من أصل الاتصال. كافٍ لغرف أصدقاء خاصة، غير كافٍ لإطلاق عام.
- **اللغة**: عربي فقط في الواجهة (README ثنائي). لا إنجليزية ولا مبدّل لغة.
- **الإحصائيات**: HP/شاكرا/هجوم فقط — لا دفاع/سرعة/نقدي/مقاومات، وترتيب الأدوار ثابت لا يعتمد على السرعة.

## 5) غير موجود بعد ❌ (حسب أولويات الأمر الرئيسي)

| الأولوية | الحالة |
|---|---|
| 1. فحص واستقرار | ✅ هذا التقرير + اختبارات ناجحة |
| 2. نواة قابلة للعب | ⚠️ موجودة جزئيًا: شخصية واحدة لا **فريق 3**، لا أدوار/تآزر/هجمات مشتركة، لا شاشات إحصائيات/معدات/حقيبة، حفظ محلي فقط |
| 3. عمق قتال | ❌ لا تصنيف نينجتسو/تايجتسو/غينجتسو، لا ألتميت سينمائي، لا تأثيرات حالة (سم/حرق/تجميد/شلل...)، لا استدعاءات، لا نقدي/تفادي/صدّ مضاد/إحياء/هروب، زعيم واحد بلا مراحل |
| 4. تقدّم RPG | ❌ لا معدات/ندرة/ترقية، لا مهام قصة/يومية/أسبوعية، لا NPC/حوارات، لا خريطة عالم/مناطق/زنزانات |
| 5. أونلاين/اجتماعي | ⚠️ غرف أصدقاء + PvP ودي + تعاوني فقط. ❌ لا حسابات/دخول، لا أصدقاء/حضور/رسائل، لا عشائر، لا بحث مباراة/تصنيف موسمي، لا فرق (party) أكبر من 2 |
| 6. إضافات | ❌ لا بريد/هدايا/إنجازات/ألقاب/دخول يومي/فعاليات/إشعارات |
| 7. صقل وإطلاق | ⚠️ ويب فقط. ❌ لا تطبيق Android/iOS، لا إنجليزية، لا إعدادات جودة/حجم صوت منفصل، لا مراجعة أمان |

## 6) خدمات خارجية وحسابات لازمة

1. **استضافة الخادم** (للعب مع أصدقاء من أي مكان): حساب GitHub + Render مجاني (الخادم ينام بعد ~15 دقيقة خمول، إيقاظ 30–60 ثانية) — **متوقف حاليًا عند تحقق Monir من GitHub وإنشاء مستودع `ninja-online`**؛ يفعلها بنفسه دون مشاركة كلمات سر/رموز. بدائل مدفوعة لاحقًا: Render مدفوع/Railway/VPS.
2. **حسابات + قاعدة بيانات** (قبل أي اقتصاد/أصدقاء/عشائر جدية): PostgreSQL (مثلًا Supabase/Neon مجاني للبدء أو Nakama) + مصادقة آمنة. بدونها لا تقدّم موثوق عبر الأجهزة.
3. **المتاجر**: Apple Developer ‏99$/سنة + Mac/Xcode للبناء والمراجعة؛ Google Play ‏25$ مرة واحدة. التغليف (Capacitor أو إعادة بناء بمحرك) قرار لاحق بعد ثبات النواة.
4. **لا مفاتيح/أسرار في العميل حاليًا** — وهذا صحيح ويجب أن يبقى.

## 7) خارطة طريق مرحلية (بكفاءة تناسب الحد المجاني)

- **المرحلة أ — النشر والتحقق الحقيقي**: إكمال GitHub → Render، ثم لعب فعلي بلاعبَين على آيفون (صوت/لمس/أفقي). لا كود جديد تقريبًا.
- **المرحلة ب — إغلاق فجوات الشريحة العمودية في الأونلاين**: فريق حتى 3 شخصيات (أو رفقاء AI كخطوة أولى)، ترتيب أدوار بالسرعة، نقدي/تفادٍ، تأثيرا حالة (حرق/سم) على الخادم، ألتميت واحد لكل عنصر، ونقل مظهر النسخة الفردية (بامبو/مانغا/أيقونات دائرية) إلى عميل الأونلاين.
- **المرحلة ج — تقدّم موثوق**: حسابات + قاعدة بيانات، مكافآت/عملة على الخادم فقط، شجرة مهارات حقيقية بنقاط وتجهيز، معدات/حقيبة أساسية.
- **المرحلة د — محتوى**: خريطة مناطق، مهام قصة/يومية، NPC، زعماء بمراحل، استدعاءات.
- **المرحلة هـ — اجتماعي وتنافسي**: أصدقاء، عشائر، بحث مباراة وتصنيف، بريد/إنجازات/فعاليات.
- **المرحلة و — إطلاق**: إنجليزية كاملة، إعدادات، مراجعة أمان، تغليف Android/iOS ومتاجر.

### ⭐ الخطوة التالية الأعلى أولوية
**نشر النسخة الحالية على Render واللعب الحقيقي مع صديق على آيفون** (المرحلة أ): المشروع مختبَر محليًا وجاهز للنشر، وكل تطوير لاحق (فريق 3، حسابات، متاجر) يعتمد على إثبات أن الأساس يعمل عند لاعبين حقيقيين. الخطوة بيد Monir: إنهاء تحقق GitHub وإنشاء المستودع، ثم رفع الحزمة الجاهزة ونشر Blueprint واحد.

## 8) ملاحظات صيانة

- لم يُغيَّر أي كود لعب في هذا الفحص (لا أخطاء حرجة؛ الاختبارات ناجحة).
- عند أي تعديل قادم: اجمع الطلبات قائمة واحدة ونفّذها دفعة واحدة توفيرًا لحد الاستخدام الأسبوعي المجاني.
- حدّث هذا الملف بعد كل مرحلة: ما نُفّذ + ما اختُبر + ما تبقّى.

---

## تحديث 2026-12-19 (لاحقًا) — ترقية الأولوية 2/3 منفذة ومختبَرة ✅

نُفّذت في نفس المشروع دون إعادة بناء، ونجحت الاختبارات **28/28** (`npm test`، بذرة عشوائية ثابتة):

- **فريق 3 شخصيات**: رئيسي + رفيقان قابلان للاختيار من 6 رفقاء أصليين (مهاجم/داعم/مدافع) بشاشة تشكيل فريق، لكل مقاتل HP/شاكرا/هجوم/دفاع/سرعة/نقدي/تفادٍ ودور فردي. أرينا فريق ضد فريق، وتعاوني 6 حلفاء ضد 3 أعداء (حارس/قائد/زعيم).
- **عمق قتال على الخادم**: ترتيب أدوار بالسرعة مع شريط ترتيب، ضربات نقدية، تفادٍ/إخطاء، تأثيرات حالة (حرق/سم بنزيف دوري، صعق يلغي الدور، درع يمتص، هجوم±/دفاع±) بمدة وأيقونات وسجل، ألتميت لكل عنصر بلافتة سينمائية وتهدئة، هجوم مشترك (رئيسي + رفيقان أحياء، 30 شاكرا، تهدئة 4 جولات)، استهداف عدو أو حليف (علاج/درع الداعم).
- **أزرار دائرية مصوّرة أسفل اليمين**: هجوم، شحن شاكرا بهالة زرقاء وجسيمات، نينجتسو (قائمة فرعية 3 درجات)، تايجتسو، غينجتسو، دفاع، أدوات، ألتميت، مشترك، دعم — كلها وظيفية بحالات تعطيل/تهدئة/تكلفة.
- **أختام يد مسماة** (نمر/تنين/ثعبان/طائر/كبش/حصان/قرد/فأر/ثور/خنزير بري) بتسلسل مختلف لكل نينجتسو/ألتميت مع لافتة وصوت وطاقة متجمعة.
- **المظهر**: مانغا ملوّنة 2D، خلفية غابة بامبو، مقاتلون ثابتون على الأرض بملامح وجه وخطوط حبر، لوحات صحة، شريط شاكرا أسفل المنتصف، أفقي.
- **عربي/إنجليزي**: مبدّل لغة للواجهة الرئيسية مع RTL/LTR، وإعدادات حجم موسيقى/مؤثرات وكتم. (سجل القتال من الخادم ما زال عربيًا.)
- **المكافآت**: localStorage كما هو، مع منع تكرار المطالبة لكل معركة بقائمة battleId محفوظة.
- الاختبارات تغطي: فرق 3، ترتيب سرعة، أختام، تطبيق حالة ونزيفها، مشترك، ألتميت، علاج حليف، نقدي وتفادٍ ملاحظين فعليًا، إعادة مباراة كاملة، تعاوني حتى النصر، إعادة اتصال.

**ما زال ناقصًا بصدق**: حسابات/قاعدة بيانات ومزامنة تقدم، معدات/حقيبة، مهام قصة/NPC/خريطة، أصدقاء/عشائر/بحث مباراة/تصنيف، بريد/إنجازات/فعاليات، استدعاءات، تطبيق Android/iOS، ترجمة سجل القتال، واختبار صوت/لمس على آيفون حقيقي. النشر ما زال متوقفًا عند حساب GitHub/Render بيد Monir.


---

## تحديث 2026-12-19 (أولويات 4/5/6) — منفذ ومختبَر ✅

نُفّذ في نفس المشروع (`meta.js` جديد + `public/meta.js` مركز واجهات) ونجحت الاختبارات **49/49**:

- **حسابات وحفظ خادم**: تسجيل/دخول/خروج/استئناف جلسة، كلمات سر scrypt، قاعدة JSON في `data/db.json` (مستثناة من git) تحفظ الشخصية/الفريق/الحقيبة/المعدات/المهارات/المهام/العملة/الأصدقاء/الإنجازات/الإعدادات، حفظ تلقائي، مكافآت معارك على الخادم مرة واحدة لكل battleId، وضع الضيف يعمل. ⚠️ على Render المجاني الملفات مؤقتة وقد تُمسح عند إعادة النشر/التشغيل — للإطلاق العام يلزم قرص دائم أو PostgreSQL.
- **معدات/حقيبة/متجر**: 20 غرضًا (سلاح/درع/إكسسوار/جرعات/مواد)، ندرة عادي→خرافي، تجهيز/فك/مقارنة/بيع/فرز/فلترة/ترقية بالمواد والذهب، والمعدات المجهزة تغيّر إحصائيات المقاتل الرئيسي على الخادم (مختبَر: +7 هجوم من الكاتانا).
- **عالم/مهام/NPC**: خريطة 7 مناطق بمستويات فتح، 7 NPC بحوارات عربي/إنجليزي، 12 مهمة (رئيسية/جانبية/يومية/أسبوعية/قابلة للتكرار/زعيم) بأهداف وتقدم ومكافآت وسجل، بلا مطالبات مكررة.
- **استدعاءات**: 6 مخلوقات أصلية بندرة ومستويات وترقية، استدعاء مرة بالمعركة (هجوم/علاج/درع فريق/تقوية) بزر دائري، مختبَر فعليًا.
- **اجتماعي**: ملفات لاعبين، بحث، طلبات صداقة قبول/رفض/إزالة، حضور متصل/غير متصل، حظر/إبلاغ، رسائل خاصة، دعوة صديق لغرفة، عشائر إنشاء/دعوة/انضمام/أدوار قائد-ضابط-عضو/طرد/دردشة — كلها مختبَرة.
- **بريد/إنجازات/ألقاب/يومي/فعاليات**: بريد هدايا ورسائل ونظام، 8 إنجازات بألقاب، مكافأة دخول يومية بسلسلة 7 أيام، فعاليتان بمواعيد قابلة للضبط وشرط إحصائية — مطالبات خادم بلا تكرار (مختبَرة).
- **PvP**: بحث مباراة ودية ومصنفة (طابور)، تصنيف Elo ±، سجل مباريات، متصدرون، قتال موثوق الخادم كما هو.
- **إعدادات ولغة**: حجم موسيقى/مؤثرات، جودة رسوم، تشغيل/إيقاف حركات، إشعارات، عربي/إنجليزي مع ترجمة سجل القتال من الخادم (logEn).

**ما زال ناقصًا بصدق**: تطبيق Android/iOS ومتاجر، قاعدة بيانات خارجية دائمة للإطلاق العام، دفع حقيقي/عملة مميزة، فرق أكبر من لاعبَين، قصة سينمائية/استكشاف حر، اختبار صوت/لمس على آيفون حقيقي، والنشر نفسه متوقف عند GitHub/Render بيد Monir.

## تحديث 2026-12-19 (لاحقًا): البداية والرسومات
- أُضيفت شاشة بداية متحركة (قمر/بامبو/بوابة/فوانيس/جبال) بعنوان SHINOBI LEGENDS وفريق البطل وأزرار العب/دخول/ضيف/كيف تلعب، ومعاينة إنشاء حية بالاسم والجنس والعنصر والزي.
- أُعيد رسم الشخصيات كلها (لاعب/6 رفقاء/أعداء/زعيم زاروث/7 NPC) بوجوه أنمي مفصلة وشعر طبقي وأسلحة مميزة وتظليل وتعبيرات، وخلفيات بامبو أغنى.
- الاختبارات بعد التحديث: `npm test` ناجحة 49/49 + فحص تقديم العميل و`/health` (200). الصوت/اللمس على آيفون حقيقي ما زال غير مختبَر هنا. لم يُنشر شيء من هذه الجلسة؛ النشر عبر GitHub/Render بيد صاحب الحساب.

## 2026-12-20 battle/lobby fix
- Battle rebuilt as clean grid (top HUD / arena / bottom actions), portrait rotate prompt + non-overlapping portrait fallback, landscape-first.
- Detailed generated art for every fighter: heroes, all 6 companions, Shadow Wolf, Shadow Captain, Zaroth, shadow guard/commander/scout, shadow oni. No chibi SVG fighters in opening/creation/room/battle/NPC.
- Visible animation: idle breathing, active-turn glow, attacker lunges to target, elemental burst ring+particles, hit shake/flash, damage numbers, chakra aura, victory/defeat art.
- Hand-seal overlay before ninjutsu/ultimate: actor art, spinning seal ring, speed lines, large seal + Arabic/English name, sequence chips lighting per seal.
- Village lobby hub after opening: key-art hero banner with player character + 8 free-choice cards (Solo primary, Online optional, Arena, Shop/Bag, Skills, Team, Quests/World, Settings).

## Arena scene update (2026-12-20)
- Battle is no longer cards: transparent character cutouts (`public/assets/cut/`, background-removed with isnet) stand on a wooden dojo arena (`assets/arena-bg.webp`), allies left / enemies right in staggered formation, contact shadows, turn ring at feet, small HP/chakra plates above heads, boss/monsters scaled larger.
- Circular glowing picture-icon action buttons restored along the bottom; arena fills the screen, HUD is overlay-minimal. Portrait remains playable (smaller sprites, two icon rows); landscape single row.
- Lobby is now a village town map (`assets/town-map.webp`) with clickable parchment building hotspots: Hunting/solo, Arena colosseum, Academy (skills), Shop, Market/quests, Tower (online), Team, Settings. Player cutout stands in the village.
- Weekend event: Fri–Sun battle rewards doubled server-side (XP/gold x2) with a lobby banner.
- Room screen parchment styling. Tests pass; not yet deployed in this pass.

## تحديث 2026-12-20 — مقر القرية وأكواد المكافآت (على اللعبة الحالية نفسها)
- لم تُبنَ لعبة جديدة ولم تُستبدل أي ميزة: طُبّق التحديث على SHINOBI LEGENDS الحالية في `~/workspace/ninja-online/` مع الحفاظ على الحسابات والتقدم والقتال والفريق والمهام والعشائر وكل الأنظمة السابقة.
- ردهة القرية: خريطة البلدة بقيت، وخُفّفت النقاط فوقها (فردي/مقر/أرينا/إعدادات)، وأُضيفت شبكة بطاقات مبانٍ كبيرة قابلة للمس: المغامرة الفردية (بارزة، الأساس)، غرفة المهام، المقر والأكواد، المتجر والحقيبة، الاستدعاءات، الأرينا، الأونلاين (اختياري)، العشيرة، الفريق، الأكاديمية/المهارات، الفعاليات، الإعدادات. عربي/إنجليزي، وشبكة متجاوبة للطول والعرض.
- شريط فعالية دائم فوق القرية: مهرجان ضوء القمر وكود الاحتفال، ويتحول لحدث نهاية الأسبوع (خبرة/ذهب ×2 فعليًا على الخادم كما كان) أيام الجمعة–الأحد؛ الضغط عليه يفتح المقر.
- نظام Redeem Codes حقيقي على الخادم (`meta.js`): أكواد أصلية للعبتنا فقط — `MOONLIGHT2026` (طقم ناب القمر الأصلي: نصل+عباءة+قلادة، استدعاء بومة ضوء القمر الأصلي، 500 ذهب، 50 جوهرة، 100 خبرة)، `SHINOBI-START` (300 ذهب + جرعات)، `BAMBOO-FEST` (250 ذهب + 100 خبرة + بلورتان). مرة واحدة لكل حساب (`redeemedCodes` محفوظة في قاعدة JSON)، رسائل خطأ واضحة للكود الخاطئ/المستعمل، وبريد تأكيد. الضيف: يُحفظ الكود محليًا ويُضاف الذهب فورًا، وتُطبَّق المعدات/الاستدعاء على الخادم تلقائيًا عند إنشاء الحساب.
- واجهة المقر `🏯` في مركز الأنظمة تعمل للضيف والحساب، مع روابط داخلية لغرفة المهام والمتجر والاستدعاءات والفعاليات.
- قتال/صوت: أزرار دائرية كبيرة مثبتة أسفل اليمين (وشريط الشاكرا يسارًا حتى لا يتداخلا)، وفتح الصوت على iPhone يستمر بالمحاولة مع كل لمسة حتى يعمل السياق ثم يعيد تشغيل الموسيقى؛ زر الكتم في الشريط العلوي كما هو. أختام اليد والحركة والوحوش المفصلة والشخصيات على الأرض كانت موجودة وبقيت.
- الاختبارات: `npm test` ناجحة كلها بما فيها 4 فحوص جديدة للأكواد (منح الطقم/الاستدعاء/العملة، منع التكرار، رفض الكود الخاطئ، تطبيق كود الضيف عند التسجيل) وبقاء الأكواد المستعملة بعد إعادة تشغيل الخادم. فحص محلي فعلي: `/health` سليم والصفحة والملفات والأصول تُقدَّم 200.
- ما تبقى بصدق: لم يُنشر هذا التحديث بعد (النشر إلى GitHub/Render بيد الوكيل الرئيسي/Monir)، والصوت/اللمس على iPhone حقيقي لم يُختبرا في هذه البيئة، وقاعدة JSON على Render المجاني ما زالت مؤقتة.
- ملفات النشر المعدلة: `meta.js`, `public/index.html`, `public/app.js`, `public/meta.js`, `public/style.css`, `test/multiplayer.test.js`, `SHINOBI_LEGENDS_STATUS.md`. لا ملفات جديدة ولا أصول جديدة.

## 2026-12-20 — Anime town, freedom, story, pet, training, profile
- Lobby town fills the full screen in portrait (`town-portrait.webp`) and landscape (`town-landscape.webp`), with parchment building hotspots and no beige tile grid/dark empty space. Compact HUD, non-overlapping event banner, standing player, golden turn ring instead of orange rectangle.
- Visual style shifted to original colorful 2D anime/cartoon: cel-shaded heroes/companions/enemies/monsters/boss and Luma pet evolutions as transparent cutouts in `public/assets/cut/`.
- Solo freedom: six free missions in any order, difficulty, element, up-to-3 ninjutsu loadout, optional companion or pet (both off by default), default true 1v1, flee and return-to-village anytime. Team battles remain arena/co-op/online.
- Combat: bottom next-turn timeline with portraits, core Attack/Charge/Run/Skip, skill icons with CP cost + cooldown badges, hand seals before ninjutsu, attacker runs to target/hits/returns, HP/CP plates, status icons, damage numbers.
- Story restored as primary solo mode: 6 original Moonlight Village vs Shadow Clan/Zaroth chapters, Arabic/English intro dialogue with anime portraits and NPCs, sequential chapter unlocks, boss finale, saved progress/outro. Free missions remain available.
- Pet: Luma unlocks at player level 5, own XP/level/stats, evolution at pet levels 5 and 10, optional solo toggle, auto attack/heal assist, pet garden view/feed/train/upgrade. Guest pet/story/profile progress is local-profile saved.
- Academy beginner training: guided dummy battle (attack, charge, ninjutsu+seals, defend, flee), skip option, replayable, rewards.
- Profile: parchment character profile with HP/CP/XP bars, agility/crit/dodge, element-point allocation (3 points/level, server-validated cap and stat bonuses), bottom Profile/Pets/Gear/Jutsu/Talent/Option menu.
- Tests: `npm test` all passed after these changes (59 checks), including solo 1v1 completion, optional pet vs boss, flee, and training dummy. Local HTTP asset checks returned 200. Not deployed in this subagent pass; real iPhone sound/touch still needs Monir's confirmation.
- Mission room: parchment grade scrolls with Story/Daily/Special/TP Training/Grade C/B/A tabs, suggested level + XP/gold per mission, locked greyed story/grade entries, pagination, and optional recruit slots (companion/pet/online friend) with solo 1v1 default.
- Progression: new players start with academy training; story/missions and arena/online/co-op/clan show locks with requirement text until training is completed or skipped, then full freedom. Existing progressed players are grandfathered by level/wins/story/solo progress and are not re-locked.

## 2026-12-20 feedback update (local, not deployed)
- Hand seals: original anime two-hand SVG poses, a different finger configuration per seal (tiger/dragon/snake/bird/ram/horse/monkey/rat/ox/boar), fast named sequence with mini pose chips, then elemental release.
- Training: stage 1 vs a static straw dummy that never strikes back; stage 2 vs Teacher Renji who fights back gently, encourages, and heals a weak student. Story/missions/online unlock after both (skip still available; existing players grandfathered).
- Taijutsu: run-in, visible punch/kick/punch combo with limb strikes, impact lines, knockback, then return. Basic attacks and NPC/enemy taijutsu use the same presentation.
- Ninjutsu: after seals + skill-name banner, a glowing elemental projectile (fireball/water orb/lightning/wind/earth rock) arcs across the arena with a particle trail and explodes on the target; ultimates fire three.
- Music replaced: synthesized traditional Japanese instruments — shamisen plucks, taiko drums, shakuhachi flute, miyako-bushi scale. Calm lobby; driving taiko + fast shamisen battle. No human voices. Stronger elemental/punch/kick/explosion SFX.
- Offline NPC team mode (`team`): player + 2 randomly auto-selected NPC teammates (who act on their own turns, support heals) vs 3 random NPC enemies (bandit/thief/pirate/assassin/scout/guard/captain/wolf). Distinct from solo 1v1 and online; flee allowed; rewards 95 XP / 130 gold on win (before weekend doubling).
- Story expanded to 10 chapters: bandits, lantern thief, shadow wolf, pirates, midnight assassin, gate guardian, shadow captain, oni, legendary moon dragon (huge), Zaroth. New solo missions for each.
- Skill buttons: smaller circular buttons with glowing elemental skill-picture tiles.
- Tests: 66 checks passed (`npm test`), including static dummy, teacher, story mission ids, offline 3v3 NPC team. Local HTTP 200 for /, /health, app.js, style.css, meta.js and sample assets.
- Honest limits: seal hands are stylized original SVG poses, not frame-by-frame sprite animation; new enemies reuse existing anime cutouts (dummy is new SVG art, dragon reuses wolf art scaled huge); music is synthesized WebAudio, real iPhone speaker/touch still needs Monir's test; not deployed.

## Quality upgrade (2026-12-20, master fix command) — local, not deployed
- Movement: interpolated run toward target (acceleration/cruise/deceleration keyframes), run pose, motion ghosts, dust, facing flip on return, smooth run-back. No teleport/single-jump transform.
- Animation state machine: idle/run/punch/kick/hurt/cast/defend/dodge/charge/victory/defeat. Heroes (male+female) use original generated frame-pose sheets (idle/run/punch/kick/hurt/cast) sliced to transparent WebP in `public/assets/poses/`. Other fighters (companions/enemies/pet) use their cutouts with state transforms/effects — NOT separate frame sheets for every character (honest limitation).
- Hand seals: segmented two-hand SVG poses with finger joints/nails/palm lines/sleeve trim per 10 seals, growing chakra particles, final cast pose + release flash.
- VFX: distinct elemental projectile silhouettes (fire/water/lightning/wind/earth) with trails/explosions; taijutsu punch-kick-punch with pose swaps + motion ghosts; genjutsu eye vortex + screen distortion + dark particles; ultimate/combined cinematic letterbox + zoom + flash + 3 projectiles; chakra charge aura/particles/meter fill; crit/miss/block feedback using server damage amounts.
- Unique original enemy cutouts: bandit, thief, pirate, assassin, huge moon dragon (`public/assets/enemy-*.webp` + `cut/`), wired via artKey/name. Enemy attack/hurt/defeat are state transforms on the unique art, not separate frames.
- Loading: connection overlay with spinner, elapsed seconds, honest free-server wake message after 4s, retry button after 15s; asset preload + Cache-Control (images 7d immutable, js/css 1h, html no-cache) + versioned css/js URLs.
- Database: `DATABASE_URL` support added — state stored as JSONB in Postgres table `shinobi_state` via `pg`, server waits for DB load before listening, JSON state migrates up on first connect, `/health` reports `storage`. Without DATABASE_URL: JSON file fallback (ephemeral on Render free). Fallback verified locally with a dead DATABASE_URL; success path NOT verified (no Postgres available in build env, no credentials). To make permanent: create free Postgres (Neon/Supabase/Render), set DATABASE_URL env var on Render, redeploy, check /health shows `"storage":"postgres"`.
- Tests: 71 checks passed (5 new: enemy art, pose sheets, animation/VFX code, loading overlay, health storage). Local HTTP 200 + cache headers verified for page/health/js/css/new art.

## Update 2026-12-20 (reference-video cumulative update, local, NOT deployed)
- Element advantage cycle fire>wind>lightning>earth>water>fire, +20%/-20% server-validated in dealDamage, SUPER EFFECTIVE/RESISTED log + floating feedback.
- Varied arenas by mission (temple/rocky sunset/festival night/dojo/grass) via CSS filters/overlays on existing arena art; room.arena in state.
- Skill long-press/hover tooltips (level/power/CP/cooldown/effect), numeric turn-timer seconds with urgent state, Auto battle toggle (persisted, picks strongest usable ninjutsu else charge/attack).
- Redeem Congratulations celebration overlay with rarity-framed reward tiles + Claim (account & guest); rarity gradient frames in shop/gear/summons.
- Hunting House tab: graded boss ladder (Giant Hunt Wolf, Hunting Oni, Legendary Hunting Dragon, double-boss Zaroth+Oni), huge legendary rendering, level locks.
- Seasonal festival village: lantern decorations + side event rail (events/redeem/hunting/festival toggle, persisted).
- Tests: 77 checks passed incl. advantage cycle, hunting ladder, live double-boss spawn, arena mapping.
- Partial: arenas are CSS treatments of existing art (no new backgrounds generated, usage-limited); auto battle is simple heuristic; no live iPhone QA.

## تحديث 2026-12-20c — ساحات مرسومة + مقاتلون أصغر + وضعيات
- 3 خلفيات ساحة مرسومة أصلية جديدة (أنميشن ملوّن): بوابة معبد نهارًا `arena-temple.webp`، صخور وقت الغروب `arena-rocky.webp`، مهرجان ليلي بفوانيس `arena-festival.webp` (1280×720). تُربط بالمهمة عبر `ARENA_BY_MISSION`/`ARENA_ART` وتُبدَّل في `renderBattle`؛ العشب/الدوجو يبقيان على `arena-bg.webp`. أُلغيت معالجات الفلاتر/الإيموجي للساحات الثلاث.
- المقاتلون أصغر قياسًا للساحة مثل المرجع (66–128px، بورتريه 46–82px) مع تباعد أوسع بين الفريقين؛ الزعماء الأسطوريون أكبر نسبيًا (×1.95) فيبرز حجمهم.
- وضعيات للرفقاء/الأعداء/الحيوان: متغيرات حركة CSS على القصاصات (`pose-fx`): ركض مائل نابض، لكمة اندفاع، ركلة دوران، إصابة ارتداد+وميض أحمر، إلقاء/شحن توهج، دفاع انكماش، مراوغة قفزة جانبية، نصر قفز — واعية بالاتجاه للعدو. الأبطال يحتفظون بإطاراتهم الحقيقية.
- بصراحة: ليست أوراق إطارات مرسومة لكل شخصية؛ هي تحويلات/تأثيرات على قصاصات فريدة. الحفظ الدائم ما زال يحتاج ربط قاعدة بيانات بحساب المستخدم (لم يُفعَّل).
- الاختبارات: كلها ناجحة بما فيها فحصان جديدان (خلفيات مرسومة + مقاتلون أصغر/وضعيات).

## تحديث الوضوح والإتقان (2026-12-25) — ردًا على تجربة مونير
حكم مونير: «كل شيء ليس واضح ومتقن: الأختام، الحركة، القتال، المهارات، التدريب، سردية القصة ضعيفة».
- الأختام: أبطأ (470ms/ختم) وأكبر (حتى 420px)، اسم الختم ضخم، عدّاد «ختم 2/4»، شريط تقدم، اسم المهارة واسم المنفّذ فوق، شارات تسلسل أكبر، وميض إطلاق + «💥 إطلاق!».
- الحركة/القتال: تمهيد انكماش قبل الركض، ركض أبطأ (780ms) ورجوع 700ms، ضربات 320ms، مقذوف 860ms مع تجميع شاكرا قبل الإطلاق، أرقام ضرر أكبر ومتمركزة وتبقى 1.6s، سهم «▼ دوره الآن» فوق المنفّذ، علامة «🎯 الهدف» فوق المستهدَف/المختار، توهج ذهبي للمنفّذ وأحمر للمستهدَف أثناء الحدث، سطر هدف واضح، بانر مهارة باسم المنفّذ ويبقى 2.2s.
- المهارات: أزرار أكبر (72px، بورتريه 60px) وصورة مهارة أكبر، شارة تكلفة 🔵 واضحة، شارة «انتظر ⏳» للتهدئة، شارة «🔒 Lv» للمقفلة بالمستوى.
- التدريب: بانر إرشادي كبير: خطوة X من 5 + شرح لماذا/كيف + نقاط تقدم + مرحلة الدمية/المعلم، والزر المطلوب ينبض بالأصفر؛ إرشاد خاص لمرحلة المعلم.
- القصة: بطاقة مشهد سينمائية لكل فصل (مكان + راوٍ + هدف)، حوار أكبر مع تمييز كلام البطل، قرار/اختيار قبل القتال مع ردّ عاطفي، شريط تقدم الفصل، نهايات إنجليزية كاملة + خطاف الفصل التالي. الاختيارات تغيّر الكلام لا المكافآت.
- الاختبارات: 84 فحصًا ناجحًا (5 جديدة للوضوح). لم يُنشر بعد — بانتظار الرفع والتحقق الحي وتجربة مونير على آيفونه.
- بصراحة: أيدي الأختام ما زالت SVG أصلية مصممة (ليست إطارات مرسومة يدويًا)، والوضعيات لغير الأبطال تحويلات CSS، والحفظ الدائم لم يُفعَّل بعد.

## Phase 1 (2026-12-25) — audit + seals/UI/HP + open-world alpha prototype
- Audit report: `AUDIT_PHASE1.md` (P0 none; P1 seals display-only fixed, permanent DB still not activated, disabled-reason/double-tap fixed).
- Interactive hand seals: server random sequence (12 seals), input validation, timer, Perfect/Great/Good/Failed power multiplier, cancel; auto-battle answers seals.
- Battle UI uniform circular bottom bar, HP green/yellow/red + %, disabled reasons, action lock, effects toggle.
- Open World Alpha (`public/world.js`): side-scrolling village + training forest, jump/double-jump/chakra dash, camera/parallax, NPC dialogue, gate transfer, forest foes hand off to existing solo battles. Real-player world presence NOT yet (later phase).
- Backup: `backup-phase1-20261225/`. Tests: ALL PASSED. Not deployed by subagent; parent uploads changed files: server.js, public/app.js, public/style.css, public/index.html, public/world.js, test/multiplayer.test.js, AUDIT_PHASE1.md, SHINOBI_LEGENDS_STATUS.md.

## Final cumulative update 2026-12-25 (orders 8–18 + open world presence)
Enemy AI tiers Easy/Normal/Hard/Boss with visible-state decisions; boss 3 phases + telegraphed final attack + boss HP bar/music; multiplayer host transfer, duplicate-action dedupe, rate limit, error log; account login rate limit, DB backup (.bak + daily copy/Postgres row 2), field migration; performance lazy preload, Low/Med/High quality, hidden-tab pause; first-time tutorial, leave-battle confirm, disconnect banner; seal success/fail + boss sounds; training/online/clan/exploration/perfect-seal quests + new achievements; clan points/activity/ranking/weekly reward; PvP challenge accept/reject, fair matchmaking, monthly season rewards; open-world real presence (server-validated movement, zone interest, interpolation), world/party chat, party max 4, world map, exploration collectibles, party battle integration. QA: QA_FINAL.md. Tests all passed. Permanent DB still needs user's free Postgres (DATABASE_URL). Not deployed by builder agent.
