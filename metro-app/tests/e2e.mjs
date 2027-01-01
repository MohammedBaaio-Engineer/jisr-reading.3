// تشغيل: python3 -m http.server 8123 -d www ثم node tests/e2e.mjs [py|net|sec|cloud|pylessons|screens|labs] (دون وسيط: الكل)
import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch { pw = createRequire("/opt/node22/lib/node_modules/")("playwright"); }
const PART = process.argv[2], on = (x) => !PART || PART === x;
const OUT = process.env.OUT || "/tmp", b = await pw.chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 740 }, locale: "ar" }), p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push("JS: " + e.message + " @ " + p.url())); const U = "http://localhost:8123/";
await p.goto(U); await p.waitForSelector(".ticket");
const over = async (w) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) errs.push(`تجاوز العرض ${o}px: ${w}`); };
// 1) كل أكواد بايثون: الحل ينجح، ونقطة البداية لا تنجح، والأمثلة تعمل
if (on("py")) {
const py = await p.evaluate(async () => { const r = [], W = Object.values(LESSONS);
  for (const L of W) for (const s of L.steps) { if (s.t === "code") { const a = await Py.ask({ op: "check", code: s.solution, inputs: s.inputs, test: s.test }); if (a[0] !== "pass") r.push(s.id + " الحل فشل: " + a.join("|")); const z = await Py.ask({ op: "check", code: s.start, inputs: s.inputs, test: s.test }); if (z[0] === "pass") r.push(s.id + " البداية تنجح دون عمل"); if (z[0] === "time") r.push(s.id + " البداية تعلق"); }
    if (s.t === "text") for (const x of s.b) if (x.run) { const a = await Py.ask({ op: "run", code: x.v, inputs: [], seed: 1 }); if (!["ok", "need"].includes(a[0]) && !x.v.includes('5 == "5"')) r.push(L.id + " مثال: " + a.join("|")); } } return r; });
errs.push(...py);
const calc = await p.evaluate(async () => { const s = LESSONS["py-17"].steps.filter((x) => x.t === "code").pop(); await Py.ask({ op: "run", code: s.solution, inputs: [], seed: 1 }); const o = {}; for (const e of ["(2+3)*4", "-5+2", "2*-3", "-(2+3)", "-(2)*-3", "((1+2)*(3+4))/7", "0.1+0.2", "5/0", "8/(2-2)", "10/4"]) o[e] = (await Py.ask({ op: "call", fn: "calculate", args: [e] }))[1]; return o; }); console.log("الحاسبة:", JSON.stringify(calc));
const loop = await p.evaluate(async () => { const a = await Py.ask({ op: "run", code: "while True: pass", inputs: [], seed: 1 }); const d = await Py.ask({ op: "run", code: "print(1)", inputs: [], seed: 1 }); return [a[0], d[0], d[1]]; }); if (loop.join() !== "time,ok,1\n") errs.push("الحلقة اللانهائية: " + loop);
}
// 2) المرور على كل خطوة في كل درس
const ids = (await p.evaluate(() => Object.values(LESSONS).map((L) => [L.id, L.track]))).filter(([, t]) => on(t === "py" ? "pylessons" : t)).map((x) => x[0]); let steps = 0;
for (const id of ids) { await p.evaluate((i) => { location.hash = "#/lesson/" + i; }, id); await p.waitForFunction(() => document.querySelector(".prog")); 
  for (let i = 0; i < 60; i++) { steps++; await over(id + " خطوة " + i);
    await p.evaluate(async () => { const q = (s) => document.querySelector(s), w = (m) => new Promise((r) => setTimeout(r, m)); const L = LESSONS[location.hash.split("/")[2]], s = L.steps[S.pos[L.id] || 0];
      if (s.t === "q") [...document.querySelectorAll(".opt")].find((o) => o.textContent.replaceAll("\u200E", "") === (() => { const d = document.createElement("div"); d.innerHTML = fmt(s.o.find((x) => x.ok).t, null, false); return d.textContent; })()).click();
      if (s.t === "flow") while (q("[data-n].btn.alt") && q(".flow") && q(".step [data-n]")) q(".step [data-n]").click();
      if (s.t === "match") for (const a of document.querySelectorAll("[data-a]")) { a.click(); [...document.querySelectorAll("[data-b]")].find((x) => x.dataset.b === a.dataset.a).click(); }
      if (s.t === "sort") { const G = s.a.split(" :: ").pop().split(" | "); for (let k = 0; k < 40 && !q(".bucket:disabled"); k++) { const it = q(".pick").textContent.replaceAll("\u200E", ""); document.querySelectorAll(".bucket")[G.findIndex((g) => g.slice(g.indexOf(": ") + 2).split(" ; ").map((x) => x.trim()).includes(it))].click(); } }
      if (s.t === "order") { const R = s.a.split(" :: ").pop().split(" > ").map((x) => x.trim()); for (let g = 0; g < 200; g++) { const C = [...document.querySelectorAll(".ord .tok")].map((x) => x.textContent.replaceAll("\u200E", "")), k = C.findIndex((x, n) => x !== R[n]); if (k < 0) break; document.querySelector(`[data-u="${C.indexOf(R[k])}"]`).click(); } q("[data-ok]").click(); } });
    const st = await p.evaluate(() => { const L = LESSONS[location.hash.split("/")[2]], s = L.steps[S.pos[L.id] || 0]; return { t: s.t, good: !!document.querySelector(".fb.good"), last: document.querySelector(".foot [data-n]").textContent }; });
    if (["q", "match", "sort", "order"].includes(st.t) && !st.good) errs.push(`${id}: نشاط ${st.t} لا يكتمل`); await over(id + " بعد الحل " + i);
    await p.evaluate(() => document.querySelector(".foot [data-n]").click()); if (st.last.includes("أنهِ") || await p.evaluate(() => !document.querySelector(".foot"))) break; } }
console.log("خطوات فُحصت:", steps, "| دروس مكتملة:", await p.evaluate(() => Object.keys(S.done).length), "| نقاط:", await p.evaluate(() => S.xp));
// 3) بقية الشاشات
if (on("screens")) {
for (const h of ["", "lines", "line/net", "line/py", "labs", "exam", "exam/sec", "me", "plan", "glossary", "review", "play", "miss", ...(await p.evaluate(() => LABS.map((l) => "lab/" + l.id)))]) { await p.evaluate((x) => { location.hash = "#/" + x; }, h); await p.waitForTimeout(120); await over(h); }
// 4) محاكاة كاملة للاختبار
for (const t of ["net", "sec", "cloud"]) { await p.evaluate((x) => { location.hash = "#/exam/" + x; }, t); await p.waitForSelector("[data-go]"); await p.click('[data-go="90,90,0"]'); await p.waitForSelector(".timer"); const n = await p.evaluate(() => [S.run.ids.length, new Set(S.run.ids).size]); if (n.join() !== "90,90") errs.push(t + " اختبار " + n);
  for (let i = 0; i < 90; i++) { await p.evaluate(() => { const q = QBANK[S.run.ids[S.run.at]]; document.querySelectorAll(".opt")[S.run.ord[S.run.at].findIndex((k) => q.o[k].ok)].click(); document.querySelector(".foot [data-n]").click(); }); if (i % 30 === 0) await over("run"); } await p.click("[data-fin]"); const r = await p.textContent("h1"); if (r !== "100%") errs.push(t + " نتيجة " + r); }
}
// 5) حل المختبرات والمحرر والحاسبة والنسخ الاحتياطي بالاستخدام الفعلي
if (on("labs")) {
  const go = async (h) => { await p.evaluate((x) => { location.hash = "#/x"; location.hash = "#/" + x; }, h); await p.waitForTimeout(150); }, won = async (id) => { if (!(await p.evaluate((i) => S.labs[i], id))) errs.push("مختبر لا يكتمل: " + id); await over("lab " + id); const t = await p.textContent("#view"); if (/undefined|NaN|\[object/.test(t)) errs.push("نص تالف: " + id); };
  const ipn = (s) => s.split(".").reduce((a, b) => a * 256 + +b, 0), str = (n) => [24, 16, 8, 0].map((k) => (n >>> k) & 255).join("."), clean = (s) => s.replaceAll("\u200E", "");
  const rounds = async (id, n, answer) => { await go("lab/" + id); for (let i = 0; i < n; i++) { await answer(); await p.click(".r .btn"); } await won(id); };
  await rounds("binary", 5, async () => { const t = +(await p.textContent(".q bdi")); for (const b of [128, 64, 32, 16, 8, 4, 2, 1]) if (t & b) await p.click(`[data-b="${b}"]`); await p.click("[data-ok]"); if (!(await p.$(".fb.good"))) errs.push("binary " + t); });
  for (let k = 0; k < 8; k++) await rounds("subnet", 6, async () => { const q = clean(await p.textContent(".q")), px = +q.match(/\/(\d+)/)[1], size = 2 ** (32 - px), ip = (q.match(/\d+\.\d+\.\d+\.\d+/) || [])[0], net = ip && Math.floor(ipn(ip) / size) * size;
    const a = q.includes("كم جهاز") ? String(size - 2) : q.includes("Network Address") ? str(net) : q.includes("Broadcast") ? str(net + size - 1) : str(2 ** 32 - size); await p.click(`[data-o="${a}"]`); if (!(await p.$(".fb.good"))) errs.push("subnet: " + q + " → " + a); });
  const money = (s) => +s.replace(/[$,]/g, "");
  await rounds("risk", 5, async () => { const q = clean(await p.textContent(".q")), av = money(q.match(/\$[\d,]+/)[0]), ef = +q.match(/(\d+)%/)[1], aro = +q.match(/ويتكرر ([\d.]+)/)[1], sle = av * ef / 100, ale = Math.round(sle * aro), f = (n) => "$" + Math.round(n).toLocaleString("en"); const a = q.includes("كم SLE") ? f(sle) : q.includes("كم ALE") ? f(ale) : money(q.match(/يكلف (\$[\d,]+)/)[1]) < ale ? "نعم، مجدٍ ماليًا" : "لا، أغلى من الخسارة"; await p.click(`[data-o="${a}"]`); if (!(await p.$(".fb.good"))) errs.push("risk: " + q + " → " + a); });
  const phish = await p.evaluate(() => MAILS.map((m) => [m.b, m.bad])); await rounds("phishing", 8, async () => { const b = clean(await p.textContent(".mail > p")); await p.click(`[data-o="${phish.find((m) => m[0] === b)[1] ? "تصيّد" : "آمنة"}"]`); });
  const src = await p.evaluate(() => LABS.find((l) => l.id === "architect").run.toString()); await rounds("architect", 8, async () => { const q = clean(await p.textContent(".q")), at = src.indexOf(q); const a = JSON.parse("[" + src.slice(at).match(/"(, \[.*?\], "[^"]+")/)[1].slice(2) + "]")[1]; await p.click(`[data-o="${a}"]`); if (!(await p.$(".fb.good"))) errs.push("architect: " + q); });
  await go("lab/osi"); for (const l of ["Transport", "Network", "Data Link", "Physical"]) await p.click(`[data-l="${l}"]`); await won("osi");
  await go("lab/terminal"); const ans = await p.evaluate(() => TICKETS.map((t) => t.a)); for (const a of ans) { for (const c of await p.$$("button[data-c]")) await c.click(); await p.click(`.pairs [data-a="${a}"]`); await over("terminal"); await p.click(".r .btn"); } await won("terminal");
  await go("lab/firewall"); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [2, 1], [1, 0]]) await p.click(`.mv[data-i="${i}"][data-j="${j}"]`); await p.click("[data-go]"); await won("firewall");
  await go("lab/soc"); const cs = await p.evaluate(() => CASES.map((c) => [c.a, c.l.map((x) => x[1])])); for (const [a, l] of cs) { for (let j = 0; j < l.length; j++) if (l[j]) await p.click(`.log[data-j="${j}"]`); await p.click("[data-ok]"); await p.click(`[data-o="${a}"]`); await p.click(".r2 .btn"); } await won("soc");
  await go("lab/scaling"); for (const n of [1, 1, 2, 3, 5, 8, 9, 6, 4, 3, 2, 1]) { for (let g = 0; g < 12; g++) { const c = await p.evaluate(() => { const t = document.querySelector("b.grow").textContent; return t.includes("خادم واحد") ? 1 : t.includes("خادمان") ? 2 : parseInt(t); }); if (c === n) break; await p.click(c < n ? "[data-p]" : "[data-m]"); } await p.click("[data-n]"); } await won("scaling");
  await go("lab/password"); await p.fill(".field", "password123"); if (!(await p.$(".fb.bad"))) errs.push("password ضعيفة"); await p.fill(".field", "tree-River-88-lamp"); await won("password");
  await go("lab/crypto"); for (let k = 0; k < 26; k++) { await p.evaluate((v) => { const r = document.querySelector("[type=range]"); r.value = v; r.oninput(); }, k); } await won("crypto"); await p.click("[data-e]"); await p.waitForSelector("[data-d]:not([disabled])"); await p.click("[data-d]"); await p.waitForSelector(".r3 .good"); await p.click("[data-t]"); await p.click("[data-d]"); await p.waitForSelector(".r3 .bad");
  await p.evaluate(() => { const o = Date.now; window.__si = setInterval; window.setInterval = (f, ms) => __si(f, ms === 1000 ? 60 : ms); }); await go("lab/ports"); await p.click("#view .btn"); await p.evaluate(async () => { const el = document.querySelector("#view"); while (!el.querySelector("[data-re]")) { const q = el.querySelector(".q"), b = [...el.querySelectorAll("[data-k]:not([disabled])")]; if (b.length) { const t = q.textContent.replaceAll("\u200E", ""); const P = PORTS.find((x) => t === `المنفذ ${x[0]} لمن؟` || t.startsWith(x[1] + ": " + x[2])); (b.find((x) => x.dataset.k === P[1]) || b[0]).click(); } await new Promise((r) => setTimeout(r, 20)); } }); await won("ports");
  // الحاسبة من أزرارها
  await go("lab/calc"); await p.click("[data-full]"); await p.waitForSelector(".r .good", { timeout: 60000 }); for (const k of ["(", "1", "2", "+", "3", ")", "*", "2", "="]) await p.click(`[data-k="${k}"]`); await p.waitForFunction(() => document.querySelector(".calc output").textContent === "30"); await won("calc");
  // المحرر مع input
  await go("play"); const ta = p.locator("textarea").first(); await ta.fill('n = int(input("كم؟ "))\nprint("ضعفه", n * 2)'); await p.getByRole("button", { name: "شغّل" }).click(); await p.fill(".res input, form .field", "21"); await p.click("form .btn"); await p.waitForFunction(() => document.querySelector("#view").textContent.includes("ضعفه 42"));
  await ta.fill("print(x)"); await p.getByRole("button", { name: "شغّل" }).click(); await p.waitForFunction(() => document.querySelector("#view").textContent.includes("NameError")); await over("play");
  // النسخ الاحتياطي والحذف والاسترجاع
  await go("me"); const xp = await p.evaluate(() => S.xp); await p.click("[data-ex]"); const code = await p.inputValue("#sheet textarea"); await p.keyboard.press("Escape"); await p.click("[data-rs]"); await p.click("#sheet [data-ok]"); if (await p.evaluate(() => S.xp)) errs.push("الحذف لم يعمل"); await p.click("[data-im]"); await p.fill("#sheet textarea", code); await p.click("#sheet [data-ok]"); if ((await p.evaluate(() => S.xp)) !== xp) errs.push("الاسترجاع لم يعمل");
  await p.reload(); await p.waitForSelector("h1"); if ((await p.evaluate(() => S.xp)) !== xp) errs.push("التقدم لم يُحفظ بعد إعادة الفتح");
  // القاموس والمراجعة
  await go("glossary"); await p.fill(".field", "جدار"); await p.click(".gl [data-term]"); await p.waitForSelector("#sheet h2"); console.log("المختبرات المكتملة:", await p.evaluate(() => Object.keys(S.labs).length));
}
console.log(errs.length ? errs.join("\n") : "كل الفحوص نجحت"); fs.writeFileSync(OUT + `/errs-${PART || "all"}.txt`, errs.join("\n")); await b.close(); process.exit(errs.length ? 1 : 0);
