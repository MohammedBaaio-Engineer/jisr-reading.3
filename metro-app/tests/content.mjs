// يفحص ملفات المحتوى: البنية، والأسئلة، والأنشطة، والكود
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import { fileURLToPath } from "node:url";
const www = path.join(path.dirname(fileURLToPath(import.meta.url)), "../www"), read = (f) => fs.readFileSync(path.join(www, f), "utf8");
const ctx = vm.createContext({ console, localStorage: { getItem: () => null, setItem() {} }, document: {}, window: {}, matchMedia: () => ({}) });
vm.runInContext(read("js/core.js") + ";globalThis.X={TRACKS,LESSONS,ORDER,GLOSS,EXAMQ,QBANK,parseLessons,parseGlossary,parseExam,blocks,fmt};", ctx);
const X = ctx.X, err = [], bad = (m) => err.push(m);
const labs = [...read("js/labs.js").matchAll(/\{ id: "(\w+)"/g)].map((m) => m[1]);
X.parseGlossary(read("content/glossary.txt")); for (const t of ["net", "sec", "cloud", "py"]) X.parseLessons(t, read(`content/${t}.txt`)); for (const t of ["net", "sec", "cloud"]) X.parseExam(t, read(`content/exam-${t}.txt`));
const q = (Q, id) => { if (Q.o.filter((o) => o.ok).length !== 1) bad(`${id}: عدد الإجابات الصحيحة`); if (Q.o.length !== 4) bad(`${id}: ${Q.o.length} خيارات`); if (!Q.e) bad(`${id}: لا شرح`); if (new Set(Q.o.map((o) => o.t)).size !== Q.o.length) bad(`${id}: خيارات مكررة`); if (Q.en && (!Q.ar || Q.o.some((o) => !o.ar))) bad(`${id}: ترجمة ناقصة`); };
const types = {}; const used = new Set();
for (const L of Object.values(X.LESSONS)) {
  if (!X.TRACKS[L.track].domains[L.d - 1] || !(L.min > 0) || !L.en) bad(L.id + ": رأس خاطئ"); if (!L.steps.some((s) => s.t === "q" || s.t === "code")) bad(L.id + ": بلا سؤال");
  for (const s of L.steps) { types[s.t] = (types[s.t] || 0) + 1; const P = L.id + " " + s.t;
    if (s.t === "q") q(s, s.id); else if (s.t === "text") { if (!s.b.length) bad(P + ": خطوة فارغة " + s.h); X.blocks(s.b); for (const b of s.b) { if (b.k === "tr" && new Set(b.v.map((r) => r.length)).size > 1) bad(P + ": جدول غير منتظم " + b.v[0]); if (/^[-@#|=+>!?]/.test(b.v) && b.k === "p") bad(P + ": سطر غير مفهوم " + b.v); } }
    else if (s.t === "match") { const p = s.a.split(" ; ").map((x) => x.split(" = ")); if (p.length < 4 || p.some((x) => x.length !== 2) || new Set(p.map((x) => x[1])).size !== p.length) bad(P + ": " + s.a); }
    else if (s.t === "order") { if (s.a.split(" > ").length < 4) bad(P); } else if (s.t === "sort") { const g = s.a.split(" :: ").pop().split(" | "); if (g.length < 2 || g.some((x) => !x.includes(": "))) bad(P + ": " + s.a); }
    else if (s.t === "flow") { if (s.a.split(" > ").some((x) => !x.split(" :: ").pop().includes(": "))) bad(P + ": " + s.a); } else if (s.t === "lab") { used.add(s.a); if (!labs.includes(s.a)) bad(P + " " + s.a); } else if (s.t === "code") { for (const k of ["start", "solution", "test", "hint"]) if (!s[k]) bad(P + " ناقص " + k); } else bad("نوع مجهول " + P); } }
for (const t in X.EXAMQ) { X.EXAMQ[t].forEach((x) => q(x, x.id)); const c = {}; Object.values(X.QBANK).filter((x) => x.track === t).forEach((x) => (c[x.d] = (c[x.d] || 0) + 1)); X.TRACKS[t].domains.forEach((D, i) => { const n = Math.round(90 * D[2] / 100); if ((c[i + 1] || 0) < n) bad(`${t} مجال ${i + 1}: في البنك ${c[i + 1] || 0} والمحاكاة تحتاج ${n}`); }); console.log(t, "بنك الأسئلة:", Object.values(c).reduce((a, b) => a + b, 0), JSON.stringify(c)); }
console.log("الدروس:", Object.keys(X.ORDER).map((t) => t + " " + X.ORDER[t].length).join("، "), "| الخطوات:", JSON.stringify(types), "| المصطلحات:", Object.keys(X.GLOSS).length, "| مختبرات لا يستخدمها درس:", labs.filter((l) => !used.has(l)).join() || "لا شيء");
fs.writeFileSync(path.join(process.env.OUT || "/tmp", "code-steps.json"), JSON.stringify(Object.values(X.LESSONS).flatMap((L) => [...L.steps.filter((s) => s.t === "code"), ...L.steps.filter((s) => s.t === "text").flatMap((s) => s.b.filter((b) => b.run).map((b) => ({ id: L.id, demo: b.v })))])));
if (err.length) { console.error(err.join("\n")); process.exit(1); }
