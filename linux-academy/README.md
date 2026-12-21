# لينكس بلا رهبة

موقع عربي لتعليم لينكس عملياً داخل محاكي (سطح مكتب وتيرمنال وسيرفران). يعمل بدون إنترنت من ملف واحد:

`dist/linux-journey.html` (افتحه في المتصفح مباشرة)

## التطوير

- `src/engine.js`, `world.js`, `awk.js`, `commands*.js`: محرك النظام والأوامر
- `src/content/`: الدروس والامتحانات والأعطال والمرجع
- `src/term.js`, `desktop.js`, `ui.js`, `style.css`: الواجهة
- `node build.mjs`: بناء الملف الواحد
- `node test/run.mjs`: يتأكد أن حل كل مهمة يعمل
- `node test/browser.cjs 1` و `2`: اختبار الواجهة (يحتاج إلى Playwright)

الخطوط: IBM Plex بترخيص OFL (في `fonts/`). التقدم يُحفظ في متصفح المستخدم فقط.
