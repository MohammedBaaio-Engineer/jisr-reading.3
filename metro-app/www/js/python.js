"use strict";
// ===== تشغيل بايثون الحقيقي (Pyodide) داخل Worker =====
const Py = {
  w: null, n: 0, wait: {}, ok: false,
  boot() {
    if (this.w) return; this.ok = false; const w = (this.w = new Worker("js/py-worker.js"));
    w.onmessage = ({ data: m }) => {
      if (m.ready) { this.ok = true; return; }
      if (m.fatal) { Object.values(this.wait).forEach((f) => f(["err", "", "Boot|" + m.fatal + "|"], true)); this.kill(); return; }
      const f = this.wait[m.id]; if (f) f(m.res, m.end);
    };
    w.onerror = (e) => { Object.values(this.wait).forEach((f) => f(["err", "", "Boot|" + (e.message || "") + "|"], true)); this.kill(); };
  },
  kill() { if (this.w) this.w.terminate(); this.w = null; this.ok = false; this.wait = {}; },
  ask(msg) {
    this.boot(); const id = ++this.n;
    return new Promise((res) => {
      let t, got = false; const limit = () => { const t0 = Date.now(); const tick = () => { if (!this.w) return; if (!this.ok && Date.now() - t0 < 90000) { t = setTimeout(tick, 400); return; } t = setTimeout(() => { delete this.wait[id]; this.kill(); if (!got) res(["time", "", ""]); this.boot(); }, 8000); }; tick(); };
      this.wait[id] = (r, end) => { if (!got) { got = true; res(r); if (!end) { clearTimeout(t); t = setTimeout(() => { if (this.wait[id]) { this.kill(); this.boot(); } }, 1500); } } if (end) { clearTimeout(t); delete this.wait[id]; } };
      limit(); this.w.postMessage({ ...msg, id });
    });
  }
};
const PYERR = {
  SyntaxError: "خطأ في كتابة الكود. تأكد من الأقواس وعلامات التنصيص والنقطتين `:` في نهاية if وfor وdef.",
  IndentationError: "المسافات في بداية السطر غير صحيحة. الأسطر داخل if أو for أو def تبدأ بأربع مسافات.",
  TabError: "خلطت بين Tab والمسافات. استخدم أربع مسافات دائمًا.",
  NameError: "استخدمت اسمًا لا تعرفه بايثون. ربما خطأ إملائي، أو نسيت تعريف المتغير، أو نسيت علامات التنصيص حول النص.",
  TypeError: "خلطت بين أنواع لا تعمل معًا، مثل جمع نص مع رقم. حوّل بـ int() أو str().",
  ValueError: "القيمة غير مناسبة، مثل تحويل كلمة إلى رقم بـ int().",
  ZeroDivisionError: "قسمة على صفر. افحص المقام قبل القسمة.",
  IndexError: "طلبت عنصرًا خارج حدود القائمة. تذكّر أن العدّ يبدأ من 0.",
  KeyError: "هذا المفتاح غير موجود في القاموس. جرّب get() بدل الأقواس.",
  AttributeError: "هذا الكائن لا يملك الدالة أو الخاصية التي طلبتها. راجع الإملاء ونوع المتغير.",
  ModuleNotFoundError: "هذه المكتبة غير متوفرة داخل التطبيق. المكتبات القياسية فقط تعمل هنا.",
  FileNotFoundError: "الملف غير موجود. أنشئه أولًا بفتحه بوضع الكتابة \"w\".",
  RecursionError: "الدالة تنادي نفسها بلا نهاية. تحتاج شرط توقف.",
  UnboundLocalError: "استخدمت متغيرًا داخل الدالة قبل أن تعطيه قيمة داخلها.",
  Boot: "تعذّر تشغيل بايثون على هذا الجهاز. حدّث تطبيق Android System WebView أو Chrome من المتجر ثم أعد فتح التطبيق."
};
function errHtml(e) { const [n, m, l] = [e.split("|")[0], e.split("|").slice(1, -1).join("|"), e.split("|").pop()]; return `<div class="fb bad"><b>${PYERR[n] && n === "Boot" ? "بايثون لا يعمل" : `خطأ${l ? " في السطر " + l : ""}: <bdi>${esc(n)}</bdi>`}</b>${PYERR[n] ? fmt(PYERR[n], null, false) : "اقرأ رسالة الخطأ وراجع السطر المذكور."}<br><code>${esc(m)}</code></div>`; }

// ===== المحرر =====
function hl(c) {
  return esc(c).replace(/(#[^\n]*)|((?:&quot;|&#39;)(?:(?!&quot;|&#39;|\n).)*(?:&quot;|&#39;))|\b(False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield)\b|\b(\d+(?:\.\d+)?)\b|\b(print|input|int|str|float|len|range|list|dict|set|tuple|sum|min|max|sorted|round|open|type|enumerate|zip|abs|bool|any|all|self)\b/g,
    (m, a, b, k, n, f) => a ? `<span class="k3">${a}</span>` : b ? `<span class="k5">${b}</span>` : k ? `<span class="k1">${k}</span>` : n ? `<span class="k4">${n}</span>` : `<span class="k2">${f}</span>`);
}
function editor(el, code, onChange) {
  el.innerHTML = `<div class="ed"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="محرر كود بايثون"></textarea></div><div class="keys">${["⇥", "(", ")", ":", "=", '"', "'", "[", "]", "{", "}", "_", "+", "-", "*", "/", "<", ">", "%", "#", ",", "."].map((k) => `<button tabindex="-1" data-k="${esc(k)}" aria-label="${k === "⇥" ? "مسافة بادئة" : esc(k)}">${esc(k)}</button>`).join("")}</div>`;
  const ta = $("textarea", el), pre = $("pre", el), sync = () => { pre.innerHTML = hl(ta.value) + "\n "; pre.scrollLeft = ta.scrollLeft; onChange && onChange(ta.value); };
  const ins = (t) => { const a = ta.selectionStart; ta.setRangeText(t, a, ta.selectionEnd, "end"); ta.focus(); sync(); };
  ta.value = code; ta.oninput = sync; ta.onscroll = () => (pre.scrollLeft = ta.scrollLeft);
  ta.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); const l = ta.value.slice(0, ta.selectionStart).split("\n").pop(); ins("\n" + l.match(/^ */)[0] + (/:\s*$/.test(l) ? "    " : "")); }
    else if (e.key === "Tab" && !e.shiftKey && ta.value) { e.preventDefault(); ins("    "); }
  };
  $$("[data-k]", el).forEach((b) => { b.onpointerdown = (e) => e.preventDefault(); b.onclick = () => ins(b.dataset.k === "⇥" ? "    " : b.dataset.k); });
  sync(); return { get: () => ta.value, set: (v) => { ta.value = v; sync(); } };
}
// تشغيل مع input(): عند طلب إدخال نسأل المستخدم ثم نعيد التشغيل بالقيم السابقة نفسها
async function runInto(box, code, after) {
  const seed = rnd(1, 1e9), inputs = [], tok = (box._tok = {});
  const step = async () => {
    if (!Py.ok) box.innerHTML = `<p class="soft">يجري تجهيز بايثون لأول مرة، قد يستغرق ثواني…</p>`;
    const [st, out, err] = await Py.ask({ op: "run", code, inputs, seed });
    if (box._tok !== tok || !box.isConnected) return;
    box.innerHTML = `<pre class="out">${esc(out) || (st === "ok" ? '<span class="k3"># انتهى البرنامج ولم يطبع شيئًا</span>' : "")}</pre>`;
    if (st === "need") {
      box.insertAdjacentHTML("beforeend", `<form class="row"><input class="field grow" dir="auto" aria-label="إدخال البرنامج" placeholder="البرنامج ينتظر إدخالك"><button class="btn inline">أدخل</button></form>`);
      const f = $("form", box); $("input", f).focus({ preventScroll: true }); f.onsubmit = (e) => { e.preventDefault(); inputs.push($("input", f).value); step(); };
    } else {
      if (st === "err") box.insertAdjacentHTML("beforeend", errHtml(err));
      if (st === "time") box.insertAdjacentHTML("beforeend", `<div class="fb bad"><b>أوقفت البرنامج</b>استمر أكثر من 8 ثوانٍ. الأغلب أن فيه حلقة لا تنتهي: تأكد أن شرط while يصبح False في وقت ما.</div>`);
      if (st === "long") box.insertAdjacentHTML("beforeend", `<div class="fb bad"><b>أوقفت البرنامج</b>طبع كمية هائلة من النص. راجع شرط توقف الحلقة.</div>`);
      after && after(st);
    }
  };
  await step();
}
// تمرين برمجي داخل درس
ACT.code = (el, s, done) => {
  let tries = 0; const start = S.code[s.id] ?? s.start, seen = new Set();
  el.innerHTML = `<p class="soft">تمرين عملي</p><h2>${esc(s.title)}</h2>${s.desc.map((d) => `<p>${fmt(d, seen)}</p>`).join("")}<div class="edw"></div><div class="row"><button class="btn alt" data-run>شغّل</button><button class="btn" data-chk>تحقق</button></div><div class="res gap"></div><div class="wrap"><button class="chip" data-hint>تلميح</button><button class="chip" data-reset>ابدأ من جديد</button><button class="chip" data-sol hidden>أظهر الحل</button></div><div class="hint"></div>`;
  let t; const ed = editor($(".edw", el), start, (v) => { clearTimeout(t); t = setTimeout(() => { S.code[s.id] = v; save(); }, 500); }), box = $(".res", el);
  Py.boot();
  $("[data-run]", el).onclick = () => runInto(box, ed.get());
  $("[data-chk]", el).onclick = async () => {
    box._tok = null; box.innerHTML = `<p class="soft">${Py.ok ? "يجري الفحص…" : "يجري تجهيز بايثون لأول مرة، قد يستغرق ثواني…"}</p>`;
    const [st, msg, out] = await Py.ask({ op: "check", code: ed.get(), inputs: s.inputs, test: s.test });
    if (!box.isConnected) return;
    const o = out ? `<pre class="out">${esc(out)}</pre>` : "";
    if (st === "pass") { box.innerHTML = o + `<div class="fb good"><b>الكود صحيح</b>اجتاز كل الاختبارات.</div>`; done(true); }
    else { tries++; if (tries >= 2) $("[data-sol]", el).hidden = false; box.innerHTML = o + (st === "err" ? errHtml(msg) : `<div class="fb bad"><b>ليس بعد</b>${esc(st === "time" ? "استمر البرنامج بلا توقف. راجع شرط الحلقة." : msg)}</div>`); }
  };
  $("[data-hint]", el).onclick = () => { $(".hint", el).innerHTML = `<div class="note gap"><b class="k">تلميح</b>${fmt(s.hint, null, false)}</div>`; $("[data-sol]", el).hidden = false; };
  $("[data-reset]", el).onclick = () => ed.set(s.start);
  $("[data-sol]", el).onclick = () => { $(".hint", el).innerHTML = `<div class="gap"><h3>حل ممكن</h3><pre>${esc(s.solution)}</pre><p class="small soft">اقرأه ثم اكتبه بنفسك في المحرر، فالكتابة هي ما يثبّت الفكرة.</p></div>`; };
};
