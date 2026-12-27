# العميل سهم (نموذج لعبة الجاسوسية)

مهمة واحدة للتجربة: قصر الميزان. تسلل، ثم خزنة، ثم إنذار، ثم هروب على الأسطح.
البناء: `cd game && bash spy.sh` والناتج `game/index.html`.

| الملف | محتواه |
|---|---|
| `game/src/spy.js` | المهمة كلها: المكان، والحراس، والرمز، والمطاردة، ومواجهة العقرب، والمشاهد والحوار |
| `game/p21.py` | يضيف المهمة إلى اللعبة، والأزرار، وشاشة البداية |
| `game/spy.sh` | بناء نسخة الجاسوسية. أما `all.sh` فيبني النسخة السابقة |

لإعادة رسم شاشة البداية: `bash all.sh && node boyart.js /tmp/art spy && python3 boyart.py /tmp/art spy && bash spy.sh`

---

# سهم ونبع العلم

نسخة محوّرة من «سهم وسارق الماء»: البطل فتى عربي، والقصة رحلة في طلب العلم.
**الفصل الأول فقط** (المراحل 1 إلى 10) مكتوب بالقصة الجديدة. بقية الفصول على قصتها الأصلية.

## ما أُضيف
| الملف | محتواه |
|---|---|
| `game/p20.py` | آخر خطوة بناء، وكل التحوير يمر منها |
| `game/src/ilm.js` | حوارات الفصل الأول وأسئلته وفوائده بمصادرها. **يجب أن يراجعها مختص قبل النشر** |
| `game/src/boy.js` | رسم الفتى وثوبه وشماغه وعباءته |
| `game/src/boytitle.js` و`boyart.js` و`boyart.py` | صور الفتى في شاشة البداية والخريطة |

بعد تعديل `boy.js`: `bash all.sh && node boyart.js /tmp/art && python3 boyart.py /tmp/art && bash all.sh`

مجلد `android` ومفتاح التوقيع غير موجودين هنا عمدًا. احتفظ بهما من الملف الأصلي.

---

# الأصل: سهم وسارق الماء (الإصدار 2.0)

## التشغيل السريع
```
cd game
npm ci
bash all.sh        # ينتج index.html: اللعبة كاملة في ملف واحد
cd ../android
bash build.sh      # ينتج out/sahm.apk
```
المطلوب: Node 22 وPython 3 مع مكتبة Pillow على Linux (أو WSL في ويندوز).
للتطبيق أيضًا: JDK وأدوات aapt وzipalign وapksigner وdalvik-exchange، ومنصة android-23.
إن كان android.jar في مكان آخر: `ANDROID_JAR=/path/android.jar bash build.sh`

## المجلدات
- `game/src/`: ملفات اللعبة
- `game/p4.py` إلى `p19.py`: خطوات البناء بالترتيب
- `game/map/`: صور الخريطة الجاهزة. يعيد `mapgen.py` رسمها (يحتاج Playwright وChrome وnumpy)
- `game/bot.js` و`game/tests/`: اللاعب الآلي والاختبارات. شغّلها من داخل `game`، مثل `python3 tests/fl.py`
- `title/`: صورة شاشة البداية وطبقاتها
- `android/`: مشروع التطبيق ومفتاح التوقيع

## مهم: طريقة التعديل
`src/game.js` و`src/index.src.html` **ناتجان من البناء**، وكل تشغيل لـ `all.sh` يكتبهما من جديد.
- عدّل الملفات الأصلية في `src/` أو خطوات `p*.py`، ثم شغّل `all.sh`.
- إن أردت العمل على `game.js` مباشرة، فعدّله وشغّل `bash src/build.sh` فقط، ولا تشغّل `all.sh` بعدها.

| الملف | محتواه |
|---|---|
| `newlevels.js` `levels.js` `ch1.js` | المراحل |
| `story.js` `story1.js` `story2.js` | القصة والحوارات |
| `modes.js` `adv.js` `beats.js` | أساليب اللعب والتحديات |
| `mind.js` `mind2.js` | الألغاز |
| `art2.js` `hd.js` | الرسوم والإضاءة |
| `title.js` `amb.js` | شاشة البداية وأصوات الصحراء |
| `jmap.js` `mapgen.js` | الخريطة ورسم مشاهدها |

## مفتاح التوقيع
`android/key.jks` هو ما يسمح بتحديث التطبيق فوق النسخة المثبتة. احتفظ بنسخة منه ولا تنشره؛ كلمة مروره مكتوبة في `build.sh`.

## المكتبات الخارجية
three.js وesbuild (رخصة MIT)، وخطا Lalezar وTajawal (رخصة OFL).
