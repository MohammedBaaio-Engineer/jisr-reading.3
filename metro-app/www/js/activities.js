"use strict";
// كل نشاط: render(el, step, done) ويستدعي done(ok) مرة واحدة عند الانتهاء
const ACT = {
  q(el, s, done, o = {}) {
    const ops = o.keep ? s.o : shuffle(s.o), en = s.en;
    el.innerHTML = `<p class="q ${isLatin(s.q) ? "en" : ""}">${fmt(s.q, null, !o.exam)}</p>${en ? `<button class="chip" data-tr style="margin-bottom:14px">ترجمة</button><p class="soft" data-trq hidden>${esc(s.ar)}</p>` : ""}
      <div>${ops.map((x, i) => `<button class="opt ${isLatin(x.t) ? "en" : ""}" data-i="${i}"><span>${fmt(x.t, null, false)}${en ? `<span data-tra hidden class="soft" dir="rtl" style="display:none"><br>${esc(x.ar)}</span>` : ""}</span></button>`).join("")}</div><div class="fbk"></div>`;
    const tr = $("[data-tr]", el); if (tr) tr.onclick = () => { const on = $("[data-trq]", el).hidden; $("[data-trq]", el).hidden = !on; $$("[data-tra]", el).forEach((x) => (x.style.display = on ? "inline" : "none")); tr.setAttribute("aria-pressed", on); };
    $$(".opt", el).forEach((b) => b.onclick = () => {
      const x = ops[+b.dataset.i];
      if (o.exam) { $$(".opt", el).forEach((z) => z.classList.toggle("sel", z === b)); done(x.ok, x); return; }
      $$(".opt", el).forEach((z, i) => { z.disabled = true; if (ops[i].ok) z.classList.add("right"); }); if (!x.ok) b.classList.add("wrong");
      if (x.ok) delete S.miss[s.id]; else S.miss[s.id] = today();
      $(".fbk", el).innerHTML = `<div class="fb ${x.ok ? "good" : "bad"}"><b>${x.ok ? "إجابة صحيحة" : "ليست هذه، والصواب: " + fmt(ops.find((z) => z.ok).t, null, false)}</b>${fmt(s.e, new Set())}</div>`;
      done(x.ok);
    });
  },
  match(el, s, done) {
    const P = s.a.split(" ; ").map((p) => p.split(" = ").map((x) => x.trim())); let sel = null, left = P.length, miss = 0;
    el.innerHTML = `<h2>وصّل كل مصطلح بمعناه</h2><div class="pairs"><div class="stack">${shuffle(P).map((p) => `<button class="tok" data-a="${esc(p[0])}"><bdi>${esc(p[0])}</bdi></button>`).join("")}</div><div class="stack">${shuffle(P).map((p) => `<button class="tok" data-b="${esc(p[0])}">${esc(p[1])}</button>`).join("")}</div></div><div class="fbk gap"></div>`;
    const A = $$("[data-a]", el), B = $$("[data-b]", el);
    const tap = (b) => {
      const side = b.dataset.a !== undefined ? "a" : "b";
      if (!sel || (sel.dataset.a !== undefined ? "a" : "b") === side) { [...A, ...B].forEach((x) => x.classList.remove("sel")); sel = b; b.classList.add("sel"); return; }
      const k = (x) => x.dataset.a ?? x.dataset.b, x = sel; sel = null; x.classList.remove("sel");
      if (k(x) === k(b)) { [x, b].forEach((z) => { z.classList.add("ok"); z.disabled = true; }); if (!--left) fin(el, done, miss === 0, miss ? `أنهيتها مع ${count(miss, "محاولة خاطئة واحدة", "محاولتين خاطئتين", "محاولات خاطئة", "محاولة خاطئة")}.` : "وصّلتها كلها من أول مرة."); }
      else { miss++; [x, b].forEach((z) => { z.classList.add("bad"); setTimeout(() => z.classList.remove("bad"), 450); }); }
    };
    [...A, ...B].forEach((b) => b.onclick = () => tap(b));
  },
  order(el, s, done) {
    const [title, body] = s.a.includes(" :: ") ? s.a.split(" :: ") : ["رتّب الخطوات من الأول إلى الأخير", s.a];
    const R = body.split(" > ").map((x) => x.trim()); let L = shuffle(R); if (L.join() === R.join()) L.reverse(); let tries = 0;
    const draw = (mark) => {
      el.innerHTML = `<h2>${esc(title)}</h2><ol class="ord">${L.map((x, i) => `<li><span class="n">${i + 1}</span><span class="tok ${mark ? (x === R[i] ? "ok" : "") : ""}">${esc(x)}</span><button class="mv" data-u="${i}" aria-label="ارفع ${esc(x)}" ${i ? "" : "disabled"}>↑</button><button class="mv" data-d="${i}" aria-label="أنزل ${esc(x)}" ${i < L.length - 1 ? "" : "disabled"}>↓</button></li>`).join("")}</ol><button class="btn" data-ok>تحقق من الترتيب</button><div class="fbk gap"></div>`;
      const sw = (i, j) => { [L[i], L[j]] = [L[j], L[i]]; draw(); const b = $(`[data-${j < i ? "u" : "d"}="${j}"]`, el); if (b && !b.disabled) b.focus(); };
      $$("[data-u]", el).forEach((b) => b.onclick = () => sw(+b.dataset.u, +b.dataset.u - 1)); $$("[data-d]", el).forEach((b) => b.onclick = () => sw(+b.dataset.d, +b.dataset.d + 1));
      $("[data-ok]", el).onclick = () => {
        tries++;
        if (L.join("|") === R.join("|")) { draw(true); $$("button", el).forEach((b) => (b.disabled = true)); $("[data-ok]", el).remove(); fin(el, done, tries === 1, "الترتيب صحيح."); }
        else { const n = L.filter((x, i) => x === R[i]).length; draw(true); $(".fbk", el).innerHTML = `<div class="fb bad"><b>${n} من ${R.length} في مكانها الصحيح</b>العناصر الخضراء صحيحة، عدّل الباقي.${tries >= 3 ? ` <button class="term" data-show style="direction:rtl">أظهر الحل</button>` : ""}</div>`; const sh = $("[data-show]", el); if (sh) sh.onclick = () => { L = [...R]; draw(); }; }
      };
    }; draw();
  },
  sort(el, s, done) {
    const [title, body] = s.a.includes(" :: ") ? s.a.split(" :: ") : ["ضع كل عنصر في مكانه", s.a];
    const G = body.split(" | ").map((g) => { const i = g.indexOf(": "); return { n: g.slice(0, i).trim(), v: g.slice(i + 2).split(" ; ").map((x) => x.trim()) }; });
    const items = shuffle(G.flatMap((g, i) => g.v.map((v) => ({ v, i })))), got = G.map(() => []); let at = 0, miss = 0;
    const draw = () => {
      const it = items[at];
      el.innerHTML = `<h2>${esc(title)}</h2><div class="pick" aria-live="polite">${it ? esc(it.v) : "انتهيت"}</div>${G.map((g, i) => `<button class="bucket ${it ? "hot" : ""}" data-i="${i}" ${it ? "" : "disabled"}><h3>${esc(g.n)}</h3><span class="small soft">${got[i].map(esc).join("، ")}</span></button>`).join("")}<div class="fbk"></div>`;
      $$("[data-i]", el).forEach((b) => b.onclick = () => {
        const i = +b.dataset.i;
        if (i === it.i) { got[i].push(it.v); at++; draw(); if (at === items.length) fin(el, done, miss === 0, `${items.length - Math.min(miss, items.length)} من ${items.length} من أول محاولة.`); }
        else { if (!it.m) { miss++; it.m = 1; } b.classList.add("bad"); $(".fbk", el).innerHTML = `<div class="fb bad">ليس هنا. فكّر مرة أخرى في «${esc(it.v)}».</div>`; }
      });
    }; draw();
  },
  flow(el, s, done) {
    const [title, body] = s.a.includes(" :: ") ? s.a.split(" :: ") : ["تتبّع الرحلة خطوة بخطوة", s.a];
    const N = body.split(" > ").map((x) => { const i = x.indexOf(": "); return i < 0 ? [x, ""] : [x.slice(0, i), x.slice(i + 2)]; }); let at = 0; const seen = new Set();
    el.innerHTML = `<h2>${esc(title)}</h2><div class="flow"><ol>${N.map((n) => `<li><div><b><bdi>${esc(n[0])}</bdi></b><span>${fmt(n[1], seen)}</span></div></li>`).join("")}</ol></div><button class="btn alt" data-n>المحطة التالية</button>`;
    const up = () => { $$("li", el).forEach((l, i) => { l.classList.toggle("on", i <= at); l.classList.toggle("now", i === at); }); if (at === N.length - 1) { const b = $("[data-n]", el); if (b) b.remove(); done(true, null, true); } };
    $("[data-n]", el).onclick = () => { at++; up(); $$("li", el)[at].scrollIntoView({ block: "nearest", behavior: "smooth" }); }; up();
  },
  lab(el, s, done) { const L = LABS.find((l) => l.id === s.a); el.innerHTML = `<p class="soft">مختبر</p><h2>${esc(L.name)}</h2><p>${esc(L.x)}</p><div class="labBody"></div>`; L.run($(".labBody", el), () => { winLab(L.id); done(true); }); done(true, null, true); }
};
function fin(el, done, ok, msg) { $(".fbk", el).innerHTML = `<div class="fb good"><b>أحسنت</b>${esc(msg)}</div>`; done(ok); }
function winLab(id) { if (!S.labs[id]) { S.labs[id] = today(); award(25, "مختبر جديد"); } else { S.labs[id] = today(); award(5, "تدريب"); } }
