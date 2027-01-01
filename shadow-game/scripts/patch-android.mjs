// توقيع ثابت ورقم إصدار متزايد، حتى يُثبَّت كل إصدار كتحديث فوق السابق
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
copyFileSync("keystore/shadow-debug.keystore", "android/app/shadow-debug.keystore");
const path = "android/app/build.gradle";
const run = parseInt(process.env.GITHUB_RUN_NUMBER || "1", 10) || 1;
let g = readFileSync(path, "utf8");
if (!g.includes("shadow-debug.keystore")) {
  g = g.replace(/android\s*\{/, `android {
    signingConfigs {
        debug {
            storeFile file("shadow-debug.keystore")
            storePassword "android"
            keyAlias "androiddebugkey"
            keyPassword "android"
        }
    }`);
}
g = g.replace(/versionCode\s+\d+/, `versionCode ${run}`).replace(/versionName\s+"[^"]*"/, `versionName "1.${run}"`);
writeFileSync(path, g);
console.log("تم ضبط التوقيع ورقم الإصدار:", run);
