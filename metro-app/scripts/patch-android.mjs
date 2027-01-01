// يضبط مشروع أندرويد المولَّد: النطق، والتوقيع الثابت، ورقم الإصدار
import { readFileSync, writeFileSync, copyFileSync } from "node:fs"; import { join, dirname } from "node:path"; import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), mf = join(root, "android/app/src/main/AndroidManifest.xml"), gr = join(root, "android/app/build.gradle");
let m = readFileSync(mf, "utf8");
if (!m.includes("TTS_SERVICE")) m = m.replace("</manifest>", `    <queries>\n        <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>\n</manifest>`);
writeFileSync(mf, m);
// المفتاح نفسه في كل بناء حتى يُثبَّت الإصدار الجديد فوق القديم دون فقد التقدم
copyFileSync(join(root, "keystore/metro-debug.keystore"), join(root, "android/app/metro-debug.keystore"));
let g = readFileSync(gr, "utf8"); const run = parseInt(process.env.GITHUB_RUN_NUMBER || "1", 10);
if (!g.includes("metro-debug")) g = g.replace(/android\s*\{/, `android {\n    signingConfigs {\n        debug {\n            storeFile file("metro-debug.keystore")\n            storePassword "android"\n            keyAlias "androiddebugkey"\n            keyPassword "android"\n        }\n    }`);
g = g.replace(/versionCode\s+\d+/, "versionCode " + run).replace(/versionName\s+"[^"]*"/, `versionName "1.${run}"`); writeFileSync(gr, g); console.log("ضُبط أندرويد، الإصدار", run);
