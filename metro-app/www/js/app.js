"use strict";
const V = () => $("#view");
const go = (h) => { location.hash = h; };
const topBar = (title, back, extra = "") => `<div class="top"><a class="back" href="${back}" aria-label="رجوع">${icon("back")}</a><h1 class="grow" style="flex:1;font-size:22px">${title}</h1>${extra}</div>`;
const roundel = (L) => `<span class="roundel" aria-hidden="true">${TRACKS[L.track].code}${L.n}</span>`;
const pct = (t) => ORDER[t].length ? Math.round(doneIn(t) / ORDER[t].length * 100) : 0;

// ===== الرئيسية =====
function home() {
  const days = planDays(), did = Object.keys(S.done).filter((id) => S.done[id].d === today()), left = days[0] || [], due = dueCards().length, l = level(), doneMin = did.reduce((a, id) => a + LESSONS[id].min, 0);
  const trips = doneMin >= S.set.mins - 5 && did.length ? [] : left.filter((id, i) => i === 0 || doneMin < S.set.mins - 10), n = Object.keys(S.done).length;
  V().innerHTML = `<h1>${n ? "رحلة اليوم" : "أهلًا بك في مترو التقنية"}</h1>${n ? "" : `<p class="soft">أربعة خطوط تأخذك من الصفر إلى الشبكات والأمن السيبراني والسحابة والبرمجة. اركب من أول محطة.</p>`}
  <div class="stats"><div><b>${streakNow()}</b><span class="small soft">أيام متتالية</span></div><div><b>${S.xp}</b><span class="small soft">نقطة</span></div><div><b>${n}<span class="small soft"> / ${Object.keys(LESSONS).length}</span></b><span class="small soft">محطة</span></div></div>
  <section class="ticket"><div class="stub"><span>${new Date().toLocaleDateString("ar-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}</span><span>${nMin(S.set.mins)}</span></div><div class="in">
    ${did.map((id) => `<a class="trip ok" data-c="${LESSONS[id].track}" href="#/lesson/${id}">${roundel(LESSONS[id])}<span class="grow"><b>${esc(LESSONS[id].title)}</b><span class="small soft">وصلت</span></span></a>`).join("")}
    ${trips.map((id) => `<a class="trip" data-c="${LESSONS[id].track}" href="#/lesson/${id}">${roundel(LESSONS[id])}<span class="grow"><b>${esc(LESSONS[id].title)}</b><span class="small soft">${nMin(LESSONS[id].min)}</span></span></a>`).join("")}
    ${due ? `<a class="trip" href="#/review"><span class="roundel" aria-hidden="true">${due > 99 ? "99+" : due}</span><span class="grow"><b>راجع مصطلحاتك</b><span class="small soft">${nCards(due)} حان وقتها</span></span></a>` : ""}
    ${!trips.length ? `<p style="padding:14px 0">${n === Object.keys(LESSONS).length ? "أنهيت كل الخطوط. ثبّت معرفتك بالاختبارات التجريبية." : "أنهيت رحلة اليوم. يمكنك التوقف هنا أو أخذ محطة إضافية."}</p>` : ""}
    ${left[0] ? `<a class="btn" style="margin-top:10px" data-c="${LESSONS[left[0]].track}" href="#/lesson/${left[0]}">${trips.length ? (S.pos[left[0]] ? "أكمل من حيث توقفت" : "انطلق") : "محطة إضافية"}</a>` : `<a class="btn" style="margin-top:10px" href="#/exam">إلى الاختبارات</a>`}</div></section>
  <section class="gap"><div class="row"><h2 class="grow">خطوطك</h2><a class="chip" href="#/plan">الخطة الكاملة</a></div>${Object.keys(TRACKS).map(lineCard).join("")}</section>
  <section class="gap"><h2>مستواك: ${l.name}</h2>${l.next ? `<div class="meter" style="margin:10px 0 6px"><i style="width:${(S.xp - l.from) / (l.next - l.from) * 100}%"></i></div><p class="small soft num">${l.next - S.xp} نقطة حتى مستوى «${LEVELS[l.i][1]}»</p>` : ""}</section>`;
}
const lineCard = (t) => `<a class="lineCard" data-c="${t}" href="#/line/${t}"><div class="row"><h3 class="grow">${TRACKS[t].name}</h3><span class="small soft num">${doneIn(t)} من ${ORDER[t].length}</span></div><span class="small soft"><bdi>${TRACKS[t].en}</bdi></span><div class="rail" style="--p:${pct(t)}%"><i style="width:${pct(t)}%"></i><s></s></div></a>`;
function lines() { V().innerHTML = `<h1>الخطوط</h1><p class="soft">ابدأ بالشبكات إن كنت جديدًا، فالأمن والسحابة يبنيان عليها. كل المحطات مفتوحة لك.</p>${Object.keys(TRACKS).map((t) => `${lineCard(t)}<p class="small" style="margin-bottom:12px">${TRACKS[t].intro}</p>`).join("")}<div class="stack gap"><a class="btn alt" href="#/glossary">قاموس المصطلحات</a><a class="btn alt" href="#/play">مساحة بايثون الحرة</a></div>`; }
function line(t) {
  const T = TRACKS[t]; if (!T) return lines(); const next = ORDER[t].find((id) => !S.done[id]); let d = 0;
  V().dataset.c = t;
  V().innerHTML = topBar(T.name, "#/lines") + `<p>${T.intro}</p><p class="small soft"><bdi>${T.en}${T.exam ? " · " + T.exam : ""}</bdi> · ${nLessons(ORDER[t].length)}</p><ol class="map gap">${ORDER[t].map((id) => { const L = LESSONS[id]; let z = ""; if (L.d !== d) { d = L.d; const D = T.domains[d - 1]; z = `<li class="zone"><h2>${D[0]}</h2><span class="small soft"><bdi>${D[1]}</bdi>${D[2] ? ` · ${D[2]}% من الاختبار` : ""}</span></li>`; } return z + `<li><a class="stop ${S.done[id] ? "done" : id === next ? "next" : ""}" href="#/lesson/${id}"><b>${esc(L.title)}</b><span class="small soft"><bdi>${esc(L.en)}</bdi> · ${nMin(L.min)}${S.done[id] ? " · مكتملة" : id === next ? " · محطتك التالية" : ""}</span></a></li>`; }).join("")}</ol>${T.exam ? `<a class="btn gap" href="#/exam/${t}">اختبر نفسك في هذا الخط</a>` : `<a class="btn gap" href="#/lab/calc">آلتك الحاسبة</a>`}`;
  const n = $(".stop.next"); if (n && doneIn(t) > 2) n.scrollIntoView({ block: "center" });
}

// ===== الدرس =====
function lesson(id) {
  const L = LESSONS[id]; if (!L) return lines(); const v = V(), N = L.steps.length; v.dataset.c = L.track; document.body.classList.add("inLesson");
  let at = Math.min(S.pos[id] || 0, N - 1), score = 0, asked = 0; if (at) toast("تابعنا من حيث توقفت");
  const draw = () => {
    const s = L.steps[at];
    v.innerHTML = `<div class="top"><a class="back" href="#/line/${L.track}" aria-label="خروج من الدرس">${icon("back")}</a><div class="prog" role="progressbar" aria-label="تقدم الدرس" aria-valuemin="1" aria-valuemax="${N}" aria-valuenow="${at + 1}">${L.steps.map((_, i) => `<i class="${i <= at ? "on" : ""}"></i>`).join("")}</div></div><section class="step"></section><div class="foot">${at ? `<button class="btn alt" style="width:auto" data-p>السابق</button>` : ""}<button class="btn" data-n>${at === N - 1 ? "أنهِ المحطة" : "التالي"}</button></div>`;
    const el = $(".step", v), nx = $("[data-n]", v), pv = $("[data-p]", v);
    if (s.t === "text") el.innerHTML = (at === 0 ? `<div class="sign"><div class="row">${roundel(L).replace('class="roundel"', 'class="roundel" style="color:var(--ink);border-color:var(--sun)"')}<div class="grow"><h1 style="font-size:23px">${esc(L.title)}</h1><span class="en">${esc(L.en)}</span></div></div></div>` : "") + (s.h ? `<h2>${fmt(s.h, null, false)}</h2>` : "") + blocks(s.b);
    else {
      if (s.t !== "flow") nx.textContent = s.t === "lab" || s.t === "code" ? "تخطَّ الآن" : "تخطَّ"; nx.classList.add("alt"); let fin = false;
      ACT[s.t](el, s, (ok, _, quiet) => { nx.textContent = at === N - 1 ? "أنهِ المحطة" : "التالي"; nx.classList.remove("alt"); if (fin || quiet) return; fin = true; if (s.t === "q") { asked++; if (ok) score++; } save(); });
    }
    nx.onclick = () => { if (at === N - 1) return finish(); at++; S.pos[id] = at; save(); draw(); scrollTo(0, 0); };
    if (pv) pv.onclick = () => { at--; S.pos[id] = at; save(); draw(); scrollTo(0, 0); };
  };
  const finish = () => {
    const first = !S.done[id], xp = first ? 20 + score * 5 : 5; delete S.pos[id]; S.done[id] = { d: first ? today() : S.done[id].d, s: asked ? Math.round(score / asked * 100) : null }; addCards(id); award(xp);
    const i = ORDER[L.track].indexOf(id), nx = ORDER[L.track][i + 1], terms = learned(id).slice(0, 10);
    v.innerHTML = `<div class="sign gap"><h1>وصلت إلى محطتك</h1><p>${esc(L.title)}</p></div><div class="stats"><div><b>+${xp}</b><span class="small soft">نقطة</span></div>${asked ? `<div><b>${score}/${asked}</b><span class="small soft">إجابات صحيحة</span></div>` : ""}<div><b>${streakNow()}</b><span class="small soft">أيام متتالية</span></div></div>
    ${asked && score / asked < .6 ? `<div class="note warn"><b class="k">ننصحك بإعادة الدرس</b>أخطاؤك محفوظة في «راجع أخطاءك» داخل قسم الاختبارات.</div>` : ""}${terms.length ? `<h2>مصطلحات أُضيفت إلى بطاقاتك</h2><p class="wrap" style="margin:12px 0 24px">${terms.map((t) => `<button class="chip en" data-term="${esc(t)}">${esc(t)}</button>`).join("")}</p>` : ""}
    <div class="stack">${nx ? `<a class="btn" href="#/lesson/${nx}">المحطة التالية: ${esc(LESSONS[nx].title)}</a>` : ""}<a class="btn alt" href="#/">رحلة اليوم</a></div>`; scrollTo(0, 0);
  };
  draw();
}

// ===== المختبرات =====
function labs() { const g = [["net", "الشبكات"], ["sec", "الأمن السيبراني"], ["cloud", "السحابة"], ["py", "بايثون"]]; V().innerHTML = `<h1>المختبرات</h1><p class="soft">تدرّب بيديك. أنجزت ${Object.keys(S.labs).length} من ${LABS.length}.</p>${g.map(([c, n]) => `<section class="gap" data-c="${c}"><h2 style="color:var(--c)">${n}</h2>${LABS.filter((l) => l.c === c).map((l) => `<a class="labItem" href="#/lab/${l.id}"><b>${l.name}${S.labs[l.id] ? ` <span class="small" style="color:var(--good)">· أُنجز</span>` : ""}</b><span class="small soft">${l.x}</span></a>`).join("")}${c === "py" ? `<a class="labItem" href="#/play"><b>مساحة بايثون الحرة</b><span class="small soft">اكتب أي كود وشغّله.</span></a>` : ""}</section>`).join("")}`; }
function lab(id) { const l = LABS.find((x) => x.id === id); if (!l) return labs(); V().dataset.c = l.c; V().innerHTML = topBar(l.name, "#/labs") + `<p>${l.x}</p><div class="labBody gap"></div>`; l.run($(".labBody"), () => winLab(id)); }
function play() {
  const d = 'name = input("ما اسمك؟ ")\nprint("أهلًا", name)\n\nfor i in range(1, 6):\n    print(i, "x 7 =", i * 7)\n'; V().dataset.c = "py"; V().innerHTML = topBar("مساحة بايثون الحرة", "#/labs") + `<div class="edw"></div><button class="btn" data-run>شغّل</button><div class="res gap"></div>`;
  const ed = editor($(".edw"), S.code.play ?? d, (v) => { S.code.play = v; save(); }); Py.boot(); $("[data-run]").onclick = () => runInto($(".res"), ed.get());
}

// ===== الاختبارات =====
function buildExam(t, n, d) {
  const T = TRACKS[t], pool = (k) => { const en = shuffle(EXAMQ[t].filter((q) => q.d === k)), ar = shuffle(Object.values(QBANK).filter((q) => !q.en && q.track === t && q.d === k)); return [...en, ...ar]; };
  if (d) return shuffle(pool(d).slice(0, n)); let out = []; T.domains.forEach((D, i) => out.push(...pool(i + 1).slice(0, Math.round(n * D[2] / 100)))); while (out.length > n) out.pop(); return shuffle(out);
}
function exams() {
  const R = S.run, miss = Object.keys(S.miss).filter((i) => QBANK[i]).length;
  V().innerHTML = `<h1>الاختبارات</h1><p class="soft">الأسئلة هنا كُتبت للتدريب وليست من الاختبار الرسمي. الإنجليزية منها معها زر ترجمة.</p>${R && R.end > Date.now() ? `<div class="note exam"><b class="k">لديك اختبار لم يكتمل</b>${TRACKS[R.t].name}<a class="btn" style="margin-top:10px" href="#/run">أكمله</a></div>` : ""}
  ${["net", "sec", "cloud"].map((t) => { const b = S.exams.filter((e) => e.t === t), m = b.length ? Math.max(...b.map((e) => e.pct)) : null; return `<a class="labItem" data-c="${t}" href="#/exam/${t}"><div class="row"><b class="grow" style="color:var(--c)"><bdi>${TRACKS[t].en}</bdi></b>${m !== null ? `<span class="num">أفضل نتيجة ${m}%</span>` : ""}</div><span class="small soft"><bdi>${TRACKS[t].exam}</bdi> · ${Object.values(QBANK).filter((q) => q.track === t).length} سؤالًا في البنك</span></a>`; }).join("")}
  <a class="btn gap" href="#/miss">راجع أخطاءك${miss ? ` (${miss})` : ""}</a>`;
}
function exam(t) {
  const T = TRACKS[t]; if (!T || !T.exam) return exams(); V().dataset.c = t; const h = S.exams.filter((e) => e.t === t).slice(-5).reverse();
  V().innerHTML = topBar(`<bdi>${T.en}</bdi>`, "#/exam") + `<p>الاختبار الرسمي <bdi>${T.exam}</bdi>: حتى 90 سؤالًا في 90 دقيقة، ودرجة النجاح ${T.pass} على مقياس من 100 إلى 900. الأسئلة العملية (PBQ) تتدرب عليها في المختبرات.</p><div class="stack gap"><button class="btn" data-go="20,20,0">اختبار سريع: 20 سؤالًا في 20 دقيقة</button><button class="btn" data-go="90,90,0">محاكاة كاملة: 90 سؤالًا في 90 دقيقة</button></div><h2 class="gap">تدرّب على مجال واحد</h2>${T.domains.map((D, i) => `<button class="labItem" data-go="15,15,${i + 1}"><b>${D[0]}</b><span class="small soft"><bdi>${D[1]}</bdi> · ${D[2]}%</span></button>`).join("")}${h.length ? `<h2 class="gap">نتائجك الأخيرة</h2><div class="tbl" style="margin-top:10px"><table>${h.map((e) => `<tr><td class="num"><bdi>${e.d}</bdi></td><td class="num">${e.n} سؤالًا</td><td class="num"><b>${e.pct}%</b></td></tr>`).join("")}</table></div>` : ""}<p class="small soft gap">استهدف 80% فأكثر في المحاكاة الكاملة عدة مرات قبل حجز الاختبار. وتأكد من الإصدار المعتمد ومواعيده في موقع CompTIA.</p>`;
  $$("[data-go]").forEach((b) => b.onclick = () => { const [n, m, d] = b.dataset.go.split(",").map(Number), Q = buildExam(t, n, d); S.run = { t, d, ids: Q.map((q) => q.id), ord: Q.map((q) => shuffle(q.o.map((_, i) => i))), ans: {}, flag: {}, at: 0, end: Date.now() + m * 6e4 }; save(); go("#/run"); });
}
let runIv;
function run() {
  const R = S.run; if (!R) return go("#/exam"); document.body.classList.add("inLesson"); V().dataset.c = R.t; const n = R.ids.length; clearInterval(runIv);
  const draw = () => {
    const q = QBANK[R.ids[R.at]]; if (!q) { delete S.run; save(); return go("#/exam"); } const ord = R.ord[R.at];
    V().innerHTML = `<div class="top"><a class="back" href="#/exam" aria-label="خروج مؤقت">${icon("back")}</a><span class="grow num" style="flex:1">سؤال ${R.at + 1} من ${n}</span><span class="timer"></span></div><section class="step"></section><div class="wrap" style="margin-top:14px"><button class="chip" data-flag aria-pressed="${!!R.flag[R.at]}">أعود إليه لاحقًا</button><button class="chip" data-list>كل الأسئلة</button></div><div class="foot">${R.at ? `<button class="btn alt" style="width:auto" data-p>السابق</button>` : ""}<button class="btn" data-n>${R.at === n - 1 ? "إنهاء وتصحيح" : "التالي"}</button></div>`;
    const el = $(".step"); ACT.q(el, { ...q, o: ord.map((i) => q.o[i]) }, (ok, x) => { R.ans[R.at] = q.o.indexOf(x); save(); }, { exam: true, keep: true }); if (R.ans[R.at] !== undefined) { const b = $$(".opt", el)[ord.indexOf(R.ans[R.at])]; if (b) b.classList.add("sel"); } tick();
    $("[data-n]").onclick = () => { if (R.at < n - 1) { R.at++; save(); draw(); scrollTo(0, 0); } else { const m = n - Object.keys(R.ans).length; sheet(`<h2>${m ? `بقي ${count(m, "سؤال واحد", "سؤالان", "أسئلة", "سؤالًا")} بلا إجابة` : "أجبت عن كل الأسئلة"}</h2><button class="btn" data-fin>صحّح الآن</button>`); $("[data-fin]").onclick = () => { closeSheet(); grade(); }; } };
    const p = $("[data-p]"); if (p) p.onclick = () => { R.at--; save(); draw(); scrollTo(0, 0); }; $("[data-flag]").onclick = (e) => { R.flag[R.at] = !R.flag[R.at]; e.target.setAttribute("aria-pressed", R.flag[R.at]); save(); };
    $("[data-list]").onclick = () => { sheet(`<h2>الأسئلة</h2><p class="small soft">الملوّن مُجاب، والنجمة للعودة.</p><div class="wrap">${R.ids.map((_, i) => `<button class="chip num" data-j="${i}" aria-pressed="${R.ans[i] !== undefined}">${i + 1}${R.flag[i] ? "*" : ""}</button>`).join("")}</div>`); $$("[data-j]").forEach((b) => b.onclick = () => { R.at = +b.dataset.j; closeSheet(); draw(); }); };
  };
  const tick = () => { const T = $(".timer"); if (!T || !location.hash.startsWith("#/run")) return clearInterval(runIv); const s = Math.max(0, Math.round((R.end - Date.now()) / 1000)); T.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (!s) { closeSheet(); grade(); toast("انتهى الوقت"); } };
  const grade = () => {
    clearInterval(runIv); const by = {}; let good = 0; const bad = []; R.ids.forEach((id, i) => { const q = QBANK[id], a = R.ans[i], ok = a !== undefined && q.o[a].ok; by[q.d] = by[q.d] || [0, 0]; by[q.d][1]++; if (ok) { good++; by[q.d][0]++; } else { S.miss[id] = today(); bad.push([q, a]); } });
    const p = Math.round(good / n * 100); S.exams.push({ t: R.t, d: today(), n, pct: p, one: R.d }); delete S.run; award(good * 2); const T = TRACKS[R.t];
    V().innerHTML = `<h1 class="num">${p}%</h1><p>${good} صحيحة من ${n}. ${p >= 80 ? "مستوى قوي. كرّرها للتأكد." : p >= 65 ? "قريب. ركّز على المجالات الأضعف أدناه." : "ارجع إلى محطات المجالات الأضعف ثم أعد المحاولة."}</p>${Object.keys(by).map((d) => `<div style="margin-top:16px"><div class="row"><span class="grow">${T.domains[d - 1][0]}</span><b class="num"><bdi>${by[d][0]}/${by[d][1]}</bdi></b></div><div class="meter"><i style="width:${by[d][0] / by[d][1] * 100}%"></i></div></div>`).join("")}${bad.length ? `<h2 class="gap">ما فاتك</h2>${bad.map(([q, a]) => `<details><summary class="${isLatin(q.q) ? "en" : ""}">${fmt(q.q, null, false)}</summary>${q.ar ? `<p class="soft">${esc(q.ar)}</p>` : ""}${a !== undefined ? `<p>إجابتك: ${fmt(q.o[a].t, null, false)}</p>` : `<p>لم تجب عنه.</p>`}<p><b>الصواب: ${fmt(q.o.find((x) => x.ok).t, null, false)}</b></p><p>${fmt(q.e, new Set())}</p></details>`).join("")}` : ""}<div class="stack gap"><a class="btn" href="#/exam/${R.t}">اختبار آخر</a><a class="btn alt" href="#/line/${R.t}">محطات الخط</a></div>`; scrollTo(0, 0);
  };
  draw(); runIv = setInterval(tick, 1000);
}
function missView() {
  let L = shuffle(Object.keys(S.miss).filter((i) => QBANK[i])), i = 0; const back = "#/exam"; if (!L.length) { V().innerHTML = topBar("راجع أخطاءك", back) + `<p>لا توجد أخطاء محفوظة. كل سؤال تخطئ فيه سيظهر هنا حتى تجيب عنه صحيحًا.</p>`; return; }
  const draw = () => { if (i >= L.length) { V().innerHTML = topBar("راجع أخطاءك", back) + `<p>راجعت ${L.length}، وبقي ${Object.keys(S.miss).length} لم تتقنه بعد.</p><a class="btn gap" href="#/exam">الاختبارات</a>`; save(); return; } const q = QBANK[L[i]]; V().dataset.c = q.track; V().innerHTML = topBar("راجع أخطاءك", back, `<span class="num">${i + 1}/${L.length}</span>`) + `<section class="step"></section><button class="btn" data-n disabled>التالي</button>`; ACT.q($(".step"), q, (ok) => { $("[data-n]").disabled = false; if (ok) { touchDay(3); } save(); }); $("[data-n]").onclick = () => { i++; draw(); scrollTo(0, 0); }; }; draw();
}

// ===== البطاقات والقاموس =====
function review() {
  let L = shuffle(dueCards()).slice(0, 20), i = 0, good = 0; if (!L.length) { V().innerHTML = topBar("بطاقات المصطلحات", "#/") + `<p>${Object.keys(S.cards).length ? "لا بطاقات مستحقة الآن. البطاقات التي تعرفها تعود بعد أيام أطول في كل مرة." : "أكمل درسك الأول وستُضاف مصطلحاته هنا تلقائيًا."}</p><a class="btn gap" href="#/glossary">تصفّح القاموس</a>`; return; }
  const draw = (open) => {
    if (i >= L.length) { award(good + 2, "مراجعة"); V().innerHTML = topBar("بطاقات المصطلحات", "#/") + `<div class="sign"><h2>تذكرت ${good} من ${L.length}</h2></div>${dueCards().length ? `<button class="btn" data-more>راجع المزيد (${dueCards().length})</button>` : `<a class="btn" href="#/">رحلة اليوم</a>`}`; const m = $("[data-more]"); if (m) m.onclick = review; return; }
    const g = GLOSS[L[i]]; V().innerHTML = topBar("بطاقات المصطلحات", "#/", `<span class="num">${i + 1}/${L.length}</span>`) + `<button class="flash" ${open ? "disabled" : ""}><span class="t">${esc(g.t)}</span>${open ? `<span class="soft en">${esc(g.full)}</span><h2 style="margin:12px 0 6px">${esc(g.ar)}</h2><span>${esc(g.x)}</span>` : `<span class="soft" style="margin-top:14px">ما معناه؟ فكّر ثم اضغط لتكشف.</span>`}</button><button class="chip" data-say="${esc(g.full !== "-" ? g.full : g.t)}">استمع للنطق</button>${open ? `<div class="row gap"><button class="btn alt" data-g="0">نسيته</button><button class="btn" data-g="1">عرفته</button></div>` : ""}`;
    const f = $(".flash"); if (!open) f.onclick = () => draw(true); $$("[data-g]").forEach((b) => b.onclick = () => { const ok = b.dataset.g === "1"; if (ok) good++; gradeCard(L[i], ok); save(); i++; draw(); });
  }; draw();
}
function glossary() {
  const K = Object.keys(GLOSS).sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })); V().innerHTML = topBar("قاموس المصطلحات", "#/lines") + `<input class="field" type="search" placeholder="ابحث بالعربية أو الإنجليزية" aria-label="ابحث في القاموس"><p class="small soft cnt" style="margin:10px 0"></p><div class="gl"></div>`;
  const f = (q) => { q = q.trim().toLowerCase(); const r = K.filter((k) => !q || (k + GLOSS[k].full + GLOSS[k].ar + GLOSS[k].x).toLowerCase().includes(q)); $(".cnt").textContent = r.length ? count(r.length, "مصطلح واحد", "مصطلحان", "مصطلحات", "مصطلحًا") : "لا نتائج. جرّب كلمة أقصر."; $(".gl").innerHTML = r.map((k) => `<button class="labItem" data-term="${esc(k)}"><b style="text-align:right"><bdi dir="ltr">${esc(k)}</bdi></b><span class="small soft">${esc(GLOSS[k].ar)}</span></button>`).join(""); }; $(".field").oninput = (e) => f(e.target.value); f("");
}

// ===== الخطة =====
function plan() {
  const D = planDays(), end = addDays(D.length), W = []; D.forEach((d, i) => { (W[i / 6 | 0] = W[i / 6 | 0] || []).push(d); }); const fin = addDays(D.length + Math.floor(D.length / 6));
  V().innerHTML = topBar("الخطة الكاملة", "#/") + `<h3>كم دقيقة في اليوم؟</h3><div class="wrap" style="margin:8px 0 18px">${[15, 30, 45, 60, 90].map((m) => `<button class="chip num" data-m="${m}" aria-pressed="${S.set.mins === m}">${m}</button>`).join("")}</div><h3>ماذا تريد أن تدرس؟</h3><div class="wrap" style="margin:8px 0 18px"><button class="chip" data-o="all" aria-pressed="${S.set.order === "all"}">كل الخطوط (ننصح به)</button>${Object.keys(TRACKS).map((t) => `<button class="chip" data-o="${t}" aria-pressed="${S.set.order === t}">${TRACKS[t].name}</button>`).join("")}</div>
  <div class="note exam"><b class="k">${D.length ? `موعد الوصول: ${fin.toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "long", year: "numeric" })}` : "أنهيت هذه الخطة"}</b>${D.length ? `${count(D.length, "يوم دراسة واحد", "يوما دراسة", "أيام دراسة", "يوم دراسة")}، مع يوم راحة كل أسبوع للمراجعة. التقدير للدروس فقط، فأضف وقتًا للمختبرات والاختبارات.` : "انتقل إلى الاختبارات التجريبية."}</div>
  ${S.set.order === "all" ? `<p class="small soft">الترتيب: الشبكات أولًا، ثم الأمن، ثم السحابة، مع درس بايثون بين كل درسين حتى يبقى يومك متنوعًا.</p>` : ""}
  ${W.map((w, i) => `<details ${i ? "" : "open"}><summary>الأسبوع ${i + 1}</summary>${w.map((d, j) => `<p class="small soft" style="margin-top:8px">اليوم ${j + 1}</p>${d.map((id) => `<a class="trip" data-c="${LESSONS[id].track}" href="#/lesson/${id}">${roundel(LESSONS[id])}<span class="grow"><b>${esc(LESSONS[id].title)}</b><span class="small soft">${nMin(LESSONS[id].min)}</span></span></a>`).join("")}`).join("")}<p class="small soft">اليوم السابع: بطاقات المراجعة ومختبر تختاره.</p></details>`).join("")}`;
  $$("[data-m]").forEach((b) => b.onclick = () => { S.set.mins = +b.dataset.m; save(); plan(); }); $$("[data-o]").forEach((b) => b.onclick = () => { S.set.order = b.dataset.o; save(); plan(); });
}

// ===== حسابي =====
function me() {
  const B = badges(), l = level(); V().innerHTML = `<h1>${l.name}</h1><p class="soft num">المستوى ${l.i} · ${S.xp} نقطة · أطول سلسلة ${nDays(S.best || 0)}</p><h2 class="gap">الأوسمة</h2>${[...B].sort((a, b) => b.ok - a.ok).map((b) => `<div class="badge ${b.ok ? "" : "off"}"><i aria-hidden="true">${b.k}</i><span><b>${b.n}</b><br><span class="small">${b.x}</span></span></div>`).join("")}
  <h2 class="gap">المظهر</h2><div class="wrap" style="margin-top:8px">${[["auto", "حسب الجهاز"], ["light", "فاتح"], ["dark", "داكن"]].map(([k, n]) => `<button class="chip" data-th="${k}" aria-pressed="${S.set.theme === k}">${n}</button>`).join("")}</div>
  <h2 class="gap">احفظ تقدمك</h2><p class="small soft">تقدمك محفوظ على هذا الجهاز فقط. انسخ الرمز واحتفظ به قبل حذف التطبيق أو تغيير الهاتف.</p><div class="stack" style="margin-top:10px"><button class="btn alt" data-ex>انسخ رمز التقدم</button><button class="btn alt" data-im>استرجع من رمز</button><button class="btn alt" data-rs>ابدأ من الصفر</button></div>`;
  $$("[data-th]").forEach((b) => b.onclick = () => { S.set.theme = b.dataset.th; save(); applyTheme(); me(); });
  $("[data-ex]").onclick = () => { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); sheet(`<h2>رمز التقدم</h2><p class="small soft">انسخه والصقه في مكان آمن، كرسالة إلى نفسك.</p><textarea class="field ltr" rows="5" readonly></textarea><button class="btn" data-cp>نسخ</button>`); const a = $("#sheet textarea"); a.value = c; $("[data-cp]").onclick = async () => { try { await navigator.clipboard.writeText(c); } catch (e) { a.select(); document.execCommand("copy"); } toast("نُسخ الرمز"); }; };
  $("[data-im]").onclick = () => { sheet(`<h2>الصق رمز التقدم</h2><p class="small soft">سيحل محل تقدمك الحالي على هذا الجهاز.</p><textarea class="field ltr" rows="5" aria-label="رمز التقدم"></textarea><button class="btn" data-ok>استرجع</button>`); $("[data-ok]").onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($("#sheet textarea").value.trim())))); if (!o.done || !o.set || !o.cards) throw 0; S = { ...fresh(), ...o, set: { ...fresh().set, ...o.set } }; save(); closeSheet(); applyTheme(); me(); toast("عاد تقدمك"); } catch (e) { toast("الرمز غير صحيح أو ناقص"); } }; };
  $("[data-rs]").onclick = () => { sheet(`<h2>حذف كل التقدم؟</h2><p>ستُحذف الدروس المكتملة والنقاط والأكواد ولا يمكن التراجع.</p><button class="btn" style="background:var(--bad)" data-ok>احذف تقدمي</button>`); $("[data-ok]").onclick = () => { S = fresh(); save(); closeSheet(); applyTheme(); me(); toast("بدأت من الصفر"); }; };
}

// ===== التنقل =====
const ROUTES = { "": home, lines, line, lesson, labs, lab, play, exam: (t) => (t ? exam(t) : exams()), run, miss: missView, review, glossary, plan, me };
const TABS = [["", "اليوم", "home", ["", "plan", "review"]], ["lines", "الخطوط", "map", ["lines", "line", "glossary", "lesson"]], ["labs", "المختبر", "lab", ["labs", "lab", "play"]], ["exam", "الاختبار", "exam", ["exam", "miss", "run"]], ["me", "حسابي", "me", ["me"]]];
function route() {
  const [r, a] = location.hash.replace(/^#\/?/, "").split("/"); closeSheet(); clearInterval(runIv); document.body.classList.remove("inLesson"); delete V().dataset.c; scrollTo(0, 0);
  $("#tabs").innerHTML = TABS.map(([h, n, i, m]) => `<a href="#/${h}" ${m.includes(r) ? 'aria-current="page"' : ""}>${icon(i)}${n}</a>`).join("");
  (ROUTES[r] || home)(a && decodeURIComponent(a)); V().focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-term]"); if (t) return termSheet(t.dataset.term);
  const s = e.target.closest("[data-say]"); if (s) return speak(s.dataset.say);
  if (e.target.id === "sheet" || e.target.closest("[data-close]")) return closeSheet();
  const c = e.target.closest("[data-try]"); if (c) { const box = document.createElement("div"); c.replaceWith(box); const e2 = document.createElement("div"); box.innerHTML = `<div class="edw"></div><button class="btn inline">شغّل</button><div class="res" style="margin-top:12px"></div>`; const ed = editor($(".edw", box), c.dataset.try); Py.boot(); const r = () => runInto($(".res", box), ed.get()); $(".btn", box).onclick = r; r(); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", applyTheme);
applyTheme();
// زر الرجوع: يغلق النافذة المنبثقة، ثم يرجع شاشة، ثم يخرج
{ const A = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins.App; if (A) A.addListener("backButton", ({ canGoBack }) => { if (!$("#sheet").hidden) closeSheet(); else if (canGoBack && location.hash.length > 2) history.back(); else A.exitApp(); }); }
loadContent().then(() => { addEventListener("hashchange", route); route(); }).catch((e) => { V().innerHTML = `<p class="boot">تعذّر تحميل الدروس. أغلق التطبيق وافتحه من جديد.<br><code>${esc(e.message)}</code></p>`; });
