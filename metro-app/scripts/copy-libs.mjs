// ينسخ بايثون (Pyodide) ومكتبات Capacitor من npm إلى www حتى يعمل التطبيق دون إنترنت
import { copyFileSync, existsSync, mkdirSync } from "node:fs"; import { join, dirname } from "node:path"; import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), nm = join(root, "node_modules");
const files = [...["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"].map((f) => ["pyodide/" + f, "pyodide/" + f]),
  ["@capacitor/core/dist/capacitor.js", "capacitor/core.js"], ["@capacitor/app/dist/plugin.js", "capacitor/app.js"], ["@capacitor-community/text-to-speech/dist/plugin.js", "capacitor/text-to-speech.js"]];
for (const [from, to] of files) { const a = join(nm, from), b = join(root, "www", to); if (!existsSync(a)) { console.error("ملف ناقص:", a); process.exit(1); } mkdirSync(dirname(b), { recursive: true }); copyFileSync(a, b); console.log("نُسخ", to); }
