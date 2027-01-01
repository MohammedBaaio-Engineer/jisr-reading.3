"use strict";
// ===== أدوات عامة =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pickOne = (a) => a[Math.random() * a.length | 0];
const today = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const addDays = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? n + " " + few : n + " " + many;
const nLessons = (n) => count(n, "درس واحد", "درسان", "دروس", "درسًا");
const nDays = (n) => count(n, "يوم واحد", "يومان", "أيام", "يومًا");
const nCards = (n) => count(n, "بطاقة واحدة", "بطاقتان", "بطاقات", "بطاقة");
const nMin = (n) => count(n, "دقيقة واحدة", "دقيقتان", "دقائق", "دقيقة");

const ICON = {
  home: '<path d="M5 17h14M7 21l1.5-4M17 21l-1.500-4"/><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14"/>',
  map: '<circle cx="5" cy="6" r="2.500"/><circle cx="19" cy="18" r="2.500"/><path d="M7.500 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h6.500"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
  exam: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m8.500 9 1.500 1.500L12.500 8M8.500 15.500l1.500 1.500 2.500-2.500M15 9.500h1M15 16h1"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  back: '<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// ===== المسارات =====
const TRACKS = {
  net: { code: "N", name: "خط الشبكات", en: "CompTIA Network+", exam: "N10-009", pass: 720, intro: "كيف تتكلم الأجهزة مع بعضها، وكيف تبني شبكة وتصلحها. هذا أساس كل ما بعده.",
    domains: [["مفاهيم الشبكات", "Networking Concepts", 23], ["بناء الشبكة", "Network Implementation", 20], ["تشغيل الشبكة", "Network Operations", 19], ["أمن الشبكة", "Network Security", 14], ["حل الأعطال", "Network Troubleshooting", 24]] },
  sec: { code: "S", name: "خط الأمن السيبراني", en: "CompTIA Security+", exam: "SY0-801", pass: 750, intro: "كيف يفكر المهاجم، وكيف تحمي الأنظمة وتكتشف الهجوم وتستجيب له.",
    domains: [["مفاهيم الأمن العامة", "General Security Concepts", 16], ["التهديدات والثغرات والهجمات", "Threats, Vulnerabilities, and Attacks", 24], ["البنية الأمنية", "Security Architecture", 19], ["العمليات الأمنية", "Security Operations", 27], ["إدارة البرنامج الأمني", "Security Program Management and Oversight", 14]] },
  cloud: { code: "C", name: "خط السحابة", en: "CompTIA Cloud+", exam: "CV0-004", pass: 750, intro: "كيف تصمم أنظمة على السحابة وتنشرها وتشغّلها بأمان وبتكلفة معقولة.",
    domains: [["بنية السحابة", "Cloud Architecture", 23], ["النشر", "Deployment", 19], ["التشغيل", "Operations", 17], ["الأمن", "Security", 19], ["أساسيات DevOps", "DevOps Fundamentals", 10], ["حل الأعطال", "Troubleshooting", 12]] },
  py: { code: "P", name: "خط بايثون", en: "Python Programming", exam: "", intro: "من أول سطر كود حتى برامج كاملة تبنيها بنفسك وتشغّلها داخل التطبيق.",
    domains: [["الأساسيات", "Basics", 0], ["البيانات والدوال", "Data & Functions", 0], ["مهارات المبرمج", "Developer Skills", 0], ["المشاريع", "Projects", 0]] }
};
const LESSONS = {}, ORDER = { net: [], sec: [], cloud: [], py: [] }, GLOSS = {}, EXAMQ = { net: [], sec: [], cloud: [] }, QBANK = {};
let termRe = null;

// ===== قراءة ملفات المحتوى =====
function parseLessons(track, text) {
  let L = null, step = null, q = null, code = null, ex = null;
  const add = (s) => { L.steps.push(s); step = s; return s; };
  const text_ = () => (step && step.t === "text" ? step : add({ t: "text", b: [] }));
  const push = (k, v) => { const b = text_().b, last = b[b.length - 1]; if (["li", "ol", "tr"].includes(k) && last && last.k === k) last.v.push(v); else b.push({ k, v: ["li", "ol", "tr"].includes(k) ? [v] : v }); };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (code) { if (line === "```") { text_().b.push({ k: "code", v: code.v.join("\n"), run: code.run }); code = null; } else code.v.push(line); continue; }
    if (ex) {
      if (line === "@end") { ex.start = ex.start.join("\n"); ex.solution = ex.solution.join("\n"); ex.test = ex.test.join("\n"); ex.hint = ex.hint.join(" "); ex.inputs = ex.inputs.filter((x) => x !== ""); ex.desc = ex.desc.filter(Boolean); ex = null; step = null; }
      else if (line.startsWith("---")) ex.at = line.slice(3).trim(); else ex[ex.at].push(line);
      continue;
    }
    if (line.startsWith("=== ")) {
      const p = line.slice(4).split("|").map((s) => s.trim());
      L = { id: p[0], track, d: +p[1], min: +p[2], title: p[3], en: p[4], steps: [], n: ORDER[track].length + 1 };
      LESSONS[L.id] = L; ORDER[track].push(L.id); step = q = null; continue;
    }
    if (!L || !line.trim()) continue;
    if (line.startsWith("Q: ")) { q = add({ t: "q", q: line.slice(3), o: [], e: "", id: L.id + "#" + L.steps.filter((s) => s.t === "q").length, track, d: L.d }); QBANK[q.id] = q; continue; }
    if (q) {
      if (/^[+-] /.test(line)) { q.o.push({ t: line.slice(2), ok: line[0] === "+" }); continue; }
      if (line.startsWith("= ")) { q.e = line.slice(2); q = null; step = null; continue; }
      q = null;
    }
    if (line.startsWith("```")) { code = { run: line.slice(3) === "py", v: [] }; continue; }
    if (line.startsWith("@code ")) { ex = add({ t: "code", title: line.slice(6), at: "desc", desc: [], start: [], solution: [], test: [], hint: [], inputs: [], id: L.id + "@" + L.steps.length }); continue; }
    if (line.startsWith("@")) { const m = line.match(/^@(\w+)\s*(.*)$/); add({ t: m[1], a: m[2] }); step = null; continue; }
    if (line.startsWith("## ")) { add({ t: "text", h: line.slice(3), b: [] }); continue; }
    if (line.startsWith("- ")) { push("li", line.slice(2)); continue; }
    if (/^\d+\. /.test(line)) { push("ol", line.replace(/^\d+\. /, "")); continue; }
    if (line.startsWith("|")) { push("tr", line.replace(/^\||\|$/g, "").split("|").map((s) => s.trim())); continue; }
    const n = line.match(/^(>>|!!|\?\?|\+\+) (.*)$/);
    if (n) { push({ ">>": "story", "!!": "exam", "??": "warn", "++": "real" }[n[1]], n[2]); continue; }
    push("p", line);
  }
  for (const id of ORDER[track]) LESSONS[id].steps = LESSONS[id].steps.filter((s) => s.t !== "text" || s.b.length);
}
function parseGlossary(text) {
  for (const line of text.split("\n")) {
    const p = line.split("|").map((s) => s.trim());
    if (p.length < 4) continue;
    GLOSS[p[0]] = { t: p[0], full: p[1], ar: p[2], x: p[3] };
  }
  const keys = Object.keys(GLOSS).sort((a, b) => b.length - a.length).map((k) => esc(k).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  termRe = new RegExp("(?<![A-Za-z0-9_\\-./])(" + keys.join("|") + ")(?![A-Za-z0-9_]|-[A-Za-z0-9])", "g");
}
function parseExam(track, text) {
  let q = null;
  const two = (s) => { const [en, ar] = s.split(" ~ "); return { t: en.trim(), ar: (ar || "").trim() }; };
  for (const line of text.split("\n")) {
    const m = line.match(/^Q(\d) (.*)$/);
    if (m) { const b = two(m[2]); q = { t: "q", q: b.t, ar: b.ar, d: +m[1], o: [], e: "", track, en: true, id: track + "!" + EXAMQ[track].length }; EXAMQ[track].push(q); QBANK[q.id] = q; }
    else if (q && /^[+-] /.test(line)) q.o.push({ ...two(line.slice(2)), ok: line[0] === "+" });
    else if (q && line.startsWith("= ")) q.e = line.slice(2);
  }
}
async function loadContent() {
  const get = async (f) => { const r = await fetch("content/" + f); if (!r.ok && r.status !== 0) throw new Error(f); return r.text(); };
  const files = ["glossary.txt", "net.txt", "sec.txt", "cloud.txt", "py.txt", "exam-net.txt", "exam-sec.txt", "exam-cloud.txt"];
  const t = await Promise.all(files.map(get));
  parseGlossary(t[0]);
  ["net", "sec", "cloud", "py"].forEach((k, i) => parseLessons(k, t[i + 1]));
  ["net", "sec", "cloud"].forEach((k, i) => parseExam(k, t[i + 5]));
}

// ===== تنسيق النص: كود، خط عريض، مصطلحات قابلة للضغط =====
function fmt(s, seen, link = true) {
  return s.split(/(`[^`]+`)/).map((part) => {
    if (part[0] === "`" && part.length > 2) return `<code>${esc(part.slice(1, -1))}</code>`;
    let h = esc(part);
    if (link && termRe) h = h.replace(termRe, (m) => {
      if (seen) { if (seen.has(m)) return `<bdi dir="ltr">${m}</bdi>`; seen.add(m); }
      return `<button class="term" data-term="${m}">${m}</button>`;
    });
    return h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }).join("");
}
function blocks(list, seen = new Set()) {
  const f = (s) => fmt(s, seen), note = (c, k, v) => `<div class="note ${c}"><b class="k">${k}</b>${f(v)}</div>`;
  return list.map((b) => {
    switch (b.k) {
      case "li": return `<ul>${b.v.map((x) => `<li>${f(x)}</li>`).join("")}</ul>`;
      case "ol": return `<ol>${b.v.map((x) => `<li>${f(x)}</li>`).join("")}</ol>`;
      case "tr": return `<div class="tbl"><table><tr>${b.v[0].map((c) => `<th>${f(c)}</th>`).join("")}</tr>${b.v.slice(1).map((r) => `<tr>${r.map((c) => `<td>${f(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
      case "code": return `<pre>${esc(b.v)}</pre>` + (b.run ? `<button class="btn alt inline" data-try="${esc(b.v)}">جرّب هذا الكود</button><div style="height:14px"></div>` : "");
      case "story": return note("", "تخيّل", b.v);
      case "exam": return note("exam", "للاختبار", b.v);
      case "warn": return note("warn", "انتبه", b.v);
      case "real": return note("", "من الواقع", b.v);
      default: return `<p>${f(b.v)}</p>`;
    }
  }).join("");
}
const isLatin = (s) => !/[\u0600-\u06FF]/.test(s);

// ===== الحفظ =====
const KEY = "metro-tech-v1";
const fresh = () => ({ xp: 0, done: {}, pos: {}, cards: {}, miss: {}, exams: [], labs: {}, code: {}, days: {}, streak: 0, best: 0, last: "", set: { mins: 30, theme: "auto", order: "all" }, start: today() });
let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) S = { ...S, ...o, set: { ...S.set, ...o.set } }; } catch (e) { /* بداية جديدة */ }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("لم يُحفظ تقدمك: ذاكرة الجهاز ممتلئة"); } }
function touchDay(xp = 0) {
  const t = today();
  if (S.last !== t) { S.streak = S.last === today(addDays(-1)) ? S.streak + 1 : 1; S.last = t; S.best = Math.max(S.best, S.streak); }
  S.days[t] = (S.days[t] || 0) + xp; S.xp += xp;
}
const streakNow = () => (S.last === today() || S.last === today(addDays(-1)) ? S.streak : 0);
const LEVELS = [[0, "راكب جديد"], [150, "مسافر"], [500, "مستكشف المحطات"], [1100, "قارئ الخرائط"], [2000, "فني الخطوط"], [3200, "سائق القطار"], [4800, "مراقب الشبكة"], [7000, "مهندس المترو"], [10000, "مدير المحطات"]];
function level(xp = S.xp) { let i = 0; while (LEVELS[i + 1] && xp >= LEVELS[i + 1][0]) i++; return { i: i + 1, name: LEVELS[i][1], next: LEVELS[i + 1] && LEVELS[i + 1][0], from: LEVELS[i][0] }; }
function award(xp, why) { const a = level().i, had = badges().filter((b) => b.ok).map((b) => b.n); touchDay(xp); save(); const l = level(); const nb = badges().find((b) => b.ok && !had.includes(b.n)); toast(nb ? "وسام جديد: " + nb.n : l.i > a ? `مستوى جديد: ${l.name}` : `+${xp} نقطة${why ? " · " + why : ""}`); }
const doneIn = (t) => ORDER[t].filter((id) => S.done[id]).length;
function badges() {
  const n = Object.keys(S.done).length, labs = Object.keys(S.labs).length, ex = S.exams.filter((e) => e.pct >= 75).length;
  return [
    { k: "1", n: "أول محطة", x: "أكمل درسك الأول", ok: n >= 1 }, { k: "3", n: "ثلاثة أيام", x: "تعلّم 3 أيام متتالية", ok: S.best >= 3 },
    { k: "7", n: "أسبوع كامل", x: "تعلّم 7 أيام متتالية", ok: S.best >= 7 }, { k: "30", n: "شهر بلا توقف", x: "تعلّم 30 يومًا متتاليًا", ok: S.best >= 30 },
    { k: "25", n: "ربع الطريق", x: "أكمل 25 درسًا", ok: n >= 25 }, { k: "L6", n: "عالِم المختبر", x: "انجح في 6 مختبرات مختلفة", ok: labs >= 6 },
    { k: "L", n: "سيد المختبرات", x: "انجح في كل المختبرات", ok: typeof LABS !== "undefined" && labs >= LABS.length }, { k: "=", n: "صانع الآلة الحاسبة", x: "شغّل الآلة الحاسبة بكودك", ok: !!S.labs.calc },
    { k: "75", n: "جاهز للاختبار", x: "احصل على 75% في اختبار تجريبي", ok: ex >= 1 },
    ...Object.keys(TRACKS).map((t) => ({ k: TRACKS[t].code, n: "نهاية " + TRACKS[t].name, x: "أكمل كل محطات الخط", ok: ORDER[t].length > 0 && doneIn(t) === ORDER[t].length }))
  ];
}

// ===== بطاقات المراجعة (تكرار متباعد) =====
const GAPS = [0, 1, 3, 7, 16, 35];
const learned = (id) => { const s = JSON.stringify(LESSONS[id].steps); return [...new Set([...esc(s.replace(/"/g, " ")).matchAll(termRe)].map((m) => m[1]))]; };
function addCards(id) { for (const t of learned(id)) if (!S.cards[t]) S.cards[t] = { b: 0, due: today(), tr: LESSONS[id].track }; }
const dueCards = () => Object.keys(S.cards).filter((t) => GLOSS[t] && S.cards[t].due <= today());
function gradeCard(t, ok) { const c = S.cards[t]; c.b = ok ? Math.min(c.b + 1, GAPS.length - 1) : 0; c.due = today(addDays(ok ? GAPS[c.b] : 0)); }

// ===== الخطة =====
function planOrder() {
  const o = S.set.order;
  if (o !== "all") return ORDER[o];
  const main = [...ORDER.net, ...ORDER.sec, ...ORDER.cloud], py = [...ORDER.py], out = [];
  main.forEach((id, i) => { out.push(id); if (i % 2 === 1 && py.length) out.push(py.shift()); });
  return [...out, ...py];
}
function planDays() {
  const days = []; let cur = [], m = 0; const cap = Math.max(10, S.set.mins - (S.set.mins >= 30 ? 5 : 0));
  for (const id of planOrder().filter((x) => !S.done[x])) { const k = LESSONS[id].min; if (cur.length && m + k > cap) { days.push(cur); cur = []; m = 0; } cur.push(id); m += k; }
  if (cur.length) days.push(cur);
  return days;
}

// ===== نطق، ورقة، تنبيه =====
function speak(t) {
  const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (P && native) P.speak({ text: t, lang: "en-US", rate: 0.9 }).catch(() => toast("محرك النطق غير مفعّل على جهازك"));
  else if ("speechSynthesis" in window) { const u = new SpeechSynthesisUtterance(t); u.lang = "en-US"; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  else toast("النطق غير متاح على هذا الجهاز");
}
let toastT; function toast(m) { $("#toast").innerHTML = `<span>${esc(m)}</span>`; clearTimeout(toastT); toastT = setTimeout(() => ($("#toast").innerHTML = ""), 2600); }
let sheetFrom = null;
function sheet(html) { sheetFrom = document.activeElement; const s = $("#sheet"); s.innerHTML = `<div class="box stack" role="dialog" aria-modal="true" tabindex="-1">${html}<button class="btn alt" data-close>إغلاق</button></div>`; s.hidden = false; $(".box", s).focus(); }
function closeSheet() { const s = $("#sheet"); if (s.hidden) return; s.hidden = true; s.innerHTML = ""; if (sheetFrom && sheetFrom.isConnected) sheetFrom.focus(); }
function termSheet(t) {
  const g = GLOSS[t]; if (!g) return;
  sheet(`<div class="t">${esc(g.t)}</div>${g.full && g.full !== g.t ? `<div class="full">${esc(g.full)}</div>` : ""}<h2>${esc(g.ar)}</h2><p>${esc(g.x)}</p><button class="btn" data-say="${esc(g.full && g.full !== "-" ? g.full : g.t)}">استمع للنطق</button>`);
}
function applyTheme() {
  const m = S.set.theme, dark = m === "dark" || (m === "auto" && matchMedia("(prefers-color-scheme:dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light"; $("meta[name=theme-color]").content = dark ? "#0E1815" : "#EDF1EF";
}

// ===== اتجاه الرموز: يثبّت الرمز الملاصق لكلمة لاتينية (Network+ و /24 و -42) في مكانه وسط النص العربي =====
const LRM = "\u200E", NOBIDI = "pre,code,textarea,script,.term-win,.log,.calc";
const bidiFix = (t) => t.replace(/(^|[\s(«،])([-+/.$~*#][A-Za-z0-9])/g, `$1${LRM}$2`).replace(/([A-Za-z0-9][+?!])(?=$|[^A-Za-z0-9+?!\u200E])/g, `$1${LRM}`);
function bidiWalk(root) {
  if (root.nodeType === 3) root = root.parentNode; if (!root || !root.closest || root.closest(NOBIDI)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode);
  for (const n of L) { if (n.parentNode.closest(NOBIDI)) continue; const v = bidiFix(n.data); if (v !== n.data) n.data = v; }
}
if (typeof MutationObserver !== "undefined") new MutationObserver((M) => { for (const m of M) for (const n of m.addedNodes) bidiWalk(n); }).observe(document.body, { childList: true, subtree: true });
