// يفحص المقالات: عدد كلماتها، ومستوياتها، وتغطيتها لكلمات التطبيق.
// التشغيل: node scripts/check-articles.mjs [--missing] [--group "اسم المجموعة"]
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const js = join(root, "www/js");
const ctx = { window: {}, module: undefined };
ctx.globalThis = ctx;
vm.createContext(ctx);
const load = (f) => vm.runInContext(readFileSync(join(js, f), "utf8"), ctx, { filename: f });
load("wordmatch.js");
readdirSync(js).filter((f) => /^words-.*\.js$/.test(f)).sort().forEach(load);
readdirSync(js).filter((f) => /^articles\d*\.js$/.test(f)).sort().forEach(load);
const W = ctx.window;
const M = W.JisrMatch;

const words = []; const seen = new Set(); const groupOf = {};
(W.WORDBANK_RAW || []).forEach((g) => g.text.trim().split("\n").forEach((line) => {
  const p = line.split("|"); if (p.length !== 3) return;
  const en = p[0].trim(); const k = en.toLowerCase();
  if (!en || seen.has(k)) return; seen.add(k);
  words.push({ en, cat: g.cat }); groupOf[k] = g.title;
}));
const idx = M.buildIndex(words);
const arts = W.ARTICLES || [];
const levels = W.ARTICLE_LEVELS || [];
const covered = {};
const errors = [];
const ids = new Set();
arts.forEach((a) => {
  if (ids.has(a.id)) errors.push("معرّف مكرر: " + a.id); ids.add(a.id);
  if (!a.title || !a.ar || !a.text || !a.level) errors.push("حقل ناقص في " + a.id);
  if (!Array.isArray(a.gist) || a.gist.length !== 3) errors.push("سؤال الفكرة يحتاج 3 خيارات: " + a.id);
  const hits = M.scan(a.text, idx);
  a._keys = M.keysIn(hits, idx);
  a._n = (a.text.match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;
  a._keys.forEach((k) => { (covered[k] = covered[k] || []).push(a.id); });
});

const args = process.argv.slice(2);
console.log("المقالات:", arts.length);
levels.forEach((l) => {
  const list = arts.filter((a) => a.level === l.n);
  if (!list.length) return console.log(`  المستوى ${l.n} (${l.title}): 0`);
  const ns = list.map((a) => a._n);
  console.log(`  المستوى ${l.n} (${l.title}): ${list.length} مقالاً · الطول ${Math.min(...ns)}–${Math.max(...ns)} كلمة · المتوسط ${Math.round(ns.reduce((x, y) => x + y, 0) / ns.length)}`);
});
const total = words.length; const cov = words.filter((w) => covered[w.en.toLowerCase()]).length;
console.log(`التغطية: ${cov} / ${total} (${((cov / total) * 100).toFixed(1)}%)`);
const byGroup = {};
words.forEach((w) => { const g = groupOf[w.en.toLowerCase()]; byGroup[g] = byGroup[g] || { n: 0, c: 0, miss: [] }; byGroup[g].n++; if (covered[w.en.toLowerCase()]) byGroup[g].c++; else byGroup[g].miss.push(w.en); });
const gArg = args.indexOf("--group") >= 0 ? args[args.indexOf("--group") + 1] : null;
Object.entries(byGroup).forEach(([g, s]) => {
  if (gArg && !g.includes(gArg)) return;
  console.log(`  ${s.c}/${s.n}  ${g}`);
  if (args.includes("--missing") && s.miss.length) console.log("     ناقصة: " + s.miss.join(", "));
});
if (errors.length) { console.log("أخطاء:"); errors.forEach((e) => console.log("  " + e)); process.exitCode = 1; }
