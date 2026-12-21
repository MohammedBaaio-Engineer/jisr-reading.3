/* ---------- الحالة ---------- */
const KEY = 'linux-journey-v1', LABKEY = 'linux-journey-lab-v1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
const FRESH = () => ({ v: 1, done: {}, exam: {}, inc: {}, conf: {}, drill: {}, days: {}, plan: {}, apps: {}, open: false, wall: 0, theme: '', last: null });
let S = { ...FRESH(), ...(store.get(KEY) || {}) };
const save = () => store.set(KEY, S);
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const act = () => { S.days[day()] = (S.days[day()] || 0) + 1; save(); };
const MAIN = STAGES.filter(s => !s.branch), BR = STAGES.find(s => s.branch), stageOf = id => STAGES.find(s => s.id === id), LESSONS = STAGES.flatMap(s => s.lessons.map(l => ({ ...l, s }))), num = s => s.branch ? '' : s.id.slice(1);
const passed = id => !!S.exam[id]?.passed;
const isOpen = s => S.open || passed(s.id) || (s.branch ? passed(s.need) : MAIN.indexOf(s) === 0 || passed(MAIN[MAIN.indexOf(s) - 1].id));
const doneN = s => s.lessons.filter(l => S.done[l.id]).length;
const nextStep = () => { // أول خطوة لم تكتمل
  for (const s of MAIN) { if (passed(s.id)) continue; const l = s.lessons.find(l => !S.done[l.id]); return l ? { h: `#/l/${l.id}`, t: l.t, s } : { h: `#/x/${s.id}`, t: `امتحان مرحلة ${s.n}`, s }; }
  if (!passed(BR.id)) { const l = BR.lessons.find(l => !S.done[l.id]); return l ? { h: `#/l/${l.id}`, t: l.t, s: BR } : { h: `#/x/${BR.id}`, t: `امتحان ${BR.n}`, s: BR }; } return null;
};
/* ---------- أدوات العرض ---------- */
const md = s => s.replace(/`([^`]+)`/g, (_, c) => `<code>${esc(c)}</code>`);
const P = (s, c) => el('p', { class: c, html: md(s) });
const A = (href, cls, ...k) => el('a', { href, class: cls }, ...k), Btn = (t, f, cls = '') => el('button', { type: 'button', class: 'btn ' + cls, onclick: f }, t);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.500l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const code = t => el('pre', { class: 'code', dir: 'ltr' }, t);
function dialog(title, body, yes, no = 'إلغاء') { return new Promise(r => { const d = el('dialog', { class: 'dlg' }, el('h2', {}, title), P(body), el('div', { class: 'row' }, Btn(yes, () => { d.close('y'); }, 'pri'), no && Btn(no, () => d.close('')))); d.onclose = () => { d.remove(); r(d.returnValue === 'y'); }; document.body.append(d); d.showModal(); }); }
let toastT; function toast(t) { let n = $('#toast'); if (!n) document.body.append(n = el('div', { id: 'toast', role: 'status' })); n.textContent = t; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), 2600); }
/* سؤال اختيار: عند done يعرض الإجابة فوراً */
function mcq(q, { onpick, live = true, name }) {
  const why = el('p', { class: 'why', hidden: true, html: md(q[3]) }), opts = shuffle(q[1].map((t, i) => [t, i]));
  const f = el('fieldset', { class: 'mcq' }, el('legend', { html: md(q[0]) }), opts.map(([t, i]) => { const b = el('label', { class: 'opt' }, el('input', { type: 'radio', name, value: String(i) }), el('span', { html: md(t.includes('`') ? t : /^[\x20-\x7e…]+$/.test(t) ? '`' + t + '`' : t) })); b.firstChild.onchange = () => { onpick?.(i === 0, i); if (live) reveal(i); }; return b; }), why);
  function reveal(pick) { f.querySelectorAll('input').forEach(x => { const l = x.parentNode; x.disabled = true; if (x.value === '0') l.classList.add('good'); else if (x.value === String(pick)) l.classList.add('bad'); }); why.hidden = false; }
  f.reveal = reveal; return f;
}
const confAsk = (sid, k, text) => { // قياس الراحة قبل المرحلة وبعدها
  const c = S.conf[sid] ||= []; const L = ['متوتر', 'متردد', 'عادي', 'مرتاح', 'واثق'], b = el('div', { class: 'conf' }, el('p', {}, text), el('div', { class: 'seg', role: 'group' }, L.map((t, i) => el('button', { type: 'button', 'aria-pressed': String(c[k] === i + 1), onclick: e => { c[k] = i + 1; save(); [...e.target.parentNode.children].forEach((x, j) => x.setAttribute('aria-pressed', String(j === i))); } }, t)))); return b;
};
const winTable = l => l.map && el('details', { class: 'wmap', open: l.map.length < 7 }, el('summary', {}, l.mapHead ? 'الفرق بين التوزيعتين' : 'ما الذي يقابله في ويندوز؟'), el('table', {}, el('thead', {}, el('tr', {}, (l.mapHead || ['ويندوز', 'لينكس']).map(t => el('th', {}, t)))), el('tbody', {}, l.map.map(r => el('tr', {}, r.map(c => el('td', {}, el('bdi', { class: /[؀-ۿ]/.test(c) ? '' : 'mono' }, c))))))));
/* حاسبة الصلاحيات */
function permTool() {
  let v = 0o644; const cells = [], oct = el('input', { id: 'pt-oct', maxlength: '3', inputmode: 'numeric', 'aria-label': 'الصلاحية بالأرقام', class: 'mono' }), str = el('code'), say = el('p', { class: 'note' });
  const W = ['المالك', 'المجموعة', 'الجميع'], B = ['قراءة r', 'كتابة w', 'تنفيذ x'];
  const show = own => { cells.forEach((c, i) => { c.checked = !!(v & (0o400 >> i)); }); if (!own) oct.value = v.toString(8).padStart(3, '0'); str.textContent = modeStr({ t: 'f', m: v }); say.textContent = { 0o644: 'ملف عادي: أنت تعدّل والجميع يقرأ.', 0o600: 'خاص بك وحدك. مناسب للمفاتيح.', 0o755: 'برنامج أو مجلد: الجميع يستخدمه وأنت تعدّله.', 0o700: 'مجلد خاص بك وحدك.', 0o777: 'خطر: أي مستخدم يعدّل وينفّذ.', 0o640: 'أنت تعدّل، ومجموعتك تقرأ، ولا أحد غيركم.', 0o770: 'مجلد مشترك لمجموعة واحدة.' }[v] || (v & 2 ? 'انتبه: الجميع يستطيع الكتابة.' : ''); };
  oct.oninput = () => { if (/^[0-7]{3}$/.test(oct.value)) { v = parseInt(oct.value, 8); show(true); } };
  const t = el('details', { class: 'tool' }, el('summary', {}, 'حاسبة الصلاحيات'), el('table', {}, el('tbody', {}, W.map((w, i) => el('tr', {}, el('th', {}, w), B.map((b, j) => { const k = i * 3 + j, c = el('input', { type: 'checkbox', id: `pt${k}` }); cells[k] = c; c.onchange = () => { v ^= 0o400 >> k; show(); }; return el('td', {}, el('label', {}, c, ' ' + b)); }))))), el('div', { class: 'row' }, el('span', { class: 'mono', dir: 'ltr' }, 'chmod '), oct, str), say); show(); return t;
}
/* مساعد cron */
function cronNext(ex) {
  const f = ex.trim().split(/\s+/); if (f.length !== 5) return null; const R = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]], N = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const sets = f.map((s, i) => { const o = new Set(); for (const p of s.toLowerCase().split(',')) { const m = /^(\*|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/.exec(p); if (!m) return null; let [a, b] = m[1] === '*' ? R[i] : m[1].split('-').map(x => N[x] ?? +x); if (b === undefined) b = m[2] ? R[i][1] : a; if (isNaN(a) || isNaN(b) || a < R[i][0] || b > R[i][1] || a > b || m[2] === '0') return null; for (let k = a; k <= b; k += +(m[2] || 1)) o.add(i === 4 && k === 7 ? 0 : k); } return o; }); if (sets.includes(null)) return null;
  const out = [], d = new Date(); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1); const dom = f[2] !== '*', dow = f[4] !== '*';
  for (let g = 0; g < 20000 && out.length < 3; g++) { const D = sets[2].has(d.getDate()), W = sets[4].has(d.getDay()); if (!sets[3].has(d.getMonth() + 1) || !(dom && dow ? D || W : D && W)) { d.setDate(d.getDate() + 1); d.setHours(0, 0); continue; } if (!sets[1].has(d.getHours())) { d.setHours(d.getHours() + 1, 0); continue; } if (sets[0].has(d.getMinutes())) out.push(new Date(d)); d.setMinutes(d.getMinutes() + 1); } return out;
}
function cronTool() {
  const i = el('input', { id: 'cr', class: 'mono', dir: 'ltr', value: '0 2 * * *', 'aria-label': 'موعد cron' }), o = el('p', { class: 'note' });
  const show = () => { const n = cronNext(i.value); o.textContent = !n ? 'صيغة غير صحيحة. المطلوب خمسة حقول بينها مسافات.' : !n.length ? 'هذا الموعد لا يأتي أبداً.' : 'المواعيد القادمة: ' + n.map(d => d.toLocaleString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })).join('، ثم '); }; i.oninput = show; show();
  return el('details', { class: 'tool', open: true }, el('summary', {}, 'جرّب موعد cron'), el('p', {}, 'دقيقة، ساعة، يوم الشهر، شهر، يوم الأسبوع'), i, el('div', { class: 'chips', dir: 'ltr' }, ['*/5 * * * *', '30 8 * * 0', '0 9 1 * *', '0 23 * * 5'].map(c => el('button', { type: 'button', onclick: () => { i.value = c; show(); } }, c))), o);
}
/* ---------- مساحة العمل: لوحة المهمة + الجهاز ---------- */
let WS = null; // آخر جلسة، حتى لا تضيع عند التنقل
function workspace(key, world, { open = ['terminal'], onchange }) {
  if (WS && WS.key !== key) { WS.desk.dispose(); WS = null; }
  const panel = el('div', { class: 'panel' }), strip = el('button', { type: 'button', class: 'strip' });
  const desk = new Desk(world, { wall: S.wall, setWall: i => { S.wall = i; save(); }, onchange: () => { if (world.destroyed && !ws.dead) { ws.dead = true; ws.boom?.(); } if (live) onchange(); } }); let live = false; queueMicrotask(() => { live = true; });
  const root = el('div', { class: 'ws' }, el('div', { class: 'tabs', role: 'tablist' }, [['المهمة', 'p'], ['الجهاز', 'd']].map(([t, k]) => el('button', { type: 'button', role: 'tab', 'data-k': k, onclick: () => ws.tab(k) }, t))), panel, el('div', { class: 'stage' }, strip, desk.root));
  const ws = { key, root, panel, strip, desk, sh: desk.sh, tab(k) { root.dataset.tab = k; root.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k))); } };
  strip.onclick = () => ws.tab('p'); ws.tab('p'); for (const a of open) desk.open(a); return WS = ws;
}
const boomNote = again => el('div', { class: 'boom' }, el('h3', {}, 'حذفت نظام التشغيل'), P('هذا ما يفعله `rm -rf` على مجلدات النظام: لا يبقى أي أمر يعمل. على جهاز حقيقي ستحتاج إلى إعادة التثبيت واسترجاع نسختك الاحتياطية. هنا يكفي زر واحد.'), Btn('استرجع النظام', again, 'pri'));
const safe = f => { try { return !!f(); } catch { return false; } };

/* ---------- الدرس ---------- */
function vLesson(id, fresh) {
  const L = LESSONS.find(l => l.id === id); if (!L) return vHome(); const s = L.s; if (!isOpen(s)) return locked(s); const key = 'l' + id; if (!fresh && WS?.key === key) return WS.root;
  S.last = id; save(); let at = 0, i = 0, hint = 0; const N = L.tasks.length, w = buildWorld(s, L);
  const ws = workspace(key, w, { open: id === '0.1' ? [] : ['terminal'], onchange: check }); ws.boom = () => { ws.panel.prepend(boomNote(() => redo())); ws.tab('p'); }; ws.progress = () => i > 0 && i < N;
  const redo = () => { WS.desk.dispose(); WS = null; go(vLesson(id, true)); };
  function check() {
    let moved = false; while (i < N && safe(() => L.tasks[i].c(new Ctx(ws.sh, at)))) { i++; at = ws.sh.log.length; hint = 0; moved = true; act(); }
    if (!moved) return; toast(i < N ? 'صحيح. المهمة التالية جاهزة.' : 'أكملت كل المهام. بقي سؤال سريع.'); draw(); if (i >= N) ws.tab('p');
  }
  const top = el('div', { class: 'p-top' }, A('#/', 'back', 'الخريطة'), el('span', {}, `${s.branch ? s.n : 'المرحلة ' + num(s)} · ${s.lessons.indexOf(s.lessons.find(l => l.id === id)) + 1} من ${s.lessons.length}`), Btn('أعد الدرس', async () => { if (!i || await dialog('إعادة الدرس؟', 'سيعود الجهاز إلى حالته الأولى، وتبدأ المهام من جديد.', 'أعد الدرس')) redo(); }, 'sm'));
  const bar = el('div', { class: 'dots', 'aria-hidden': 'true' }), list = el('ol', { class: 'tasks' }), end = el('div');
  ws.panel.append(top, bar, el('h1', {}, L.t), P(L.intro, 'lead'), id === s.lessons[0].id && !S.conf[s.id]?.[0] ? confAsk(s.id, 0, `قبل أن تبدأ: كيف تشعر تجاه موضوع «${s.n}»؟`) : '', winTable(L) || '', L.perm ? permTool() : '', L.cron ? cronTool() : '', L.code ? el('details', { class: 'tool', open: true }, el('summary', {}, 'السكربت'), code(L.code)) : '', list, end);
  function draw() {
    bar.replaceChildren(...L.tasks.map((_, k) => el('i', { class: k < i ? 'ok' : k === i ? 'now' : '' })));
    list.replaceChildren(...L.tasks.map((t, k) => {
      if (k > i) return el('li', { class: 'wait', html: md(t.t) }); if (k < i) return el('li', { class: 'ok' }, el('i', { html: CK }), el('span', { html: md(t.t) }));
      return el('li', { class: 'now' }, P(t.e, 'exp'), P(t.t, 'ask'), hint > 0 && el('p', { class: 'hint', html: '<b>تلميح: </b>' + md(t.h) }), hint > 1 && t.s && el('div', { class: 'sol' }, el('b', {}, 'الحل'), code(t.s), el('small', {}, t.ed ? 'عدّل داخل المحرر كما يطلب النص، ثم احفظ واخرج.' : 'اكتبه بنفسك، فالكتابة تثبّت الأمر.')), el('div', { class: 'row' }, hint === 0 ? Btn('تلميح', () => { hint = 1; draw(); }) : hint === 1 && t.s ? Btn('اعرض الحل', () => { hint = 2; draw(); }) : null, el('span', { class: 'phone' }, Btn('إلى الجهاز', () => ws.tab('d'), 'pri'))));
    }));
    ws.strip.innerHTML = i < N ? `<b>${i + 1}/${N}</b> ${md(L.tasks[i].t)}` : '<b>انتهت المهام.</b> عد إلى المهمة للسؤال السريع.';
    if (i >= N && !end.firstChild) quiz(); requestAnimationFrame(() => $('.now', list)?.scrollIntoView({ block: 'nearest' }));
  }
  function quiz() {
    let left = L.quiz.length; const fin = el('div', { class: 'fin', hidden: true });
    end.append(el('h2', {}, 'سؤال سريع'), ...L.quiz.map((q, k) => mcq(q, { name: `q${id}-${k}`, onpick: () => { if (--left) return; S.done[id] = S.done[id] || day(); act(); const x = s.lessons[s.lessons.findIndex(l => l.id === id) + 1]; fin.append(el('h2', {}, `أنهيت: ${L.t}`), el('p', {}, 'الجهاز ما زال أمامك. يمكنك التجربة بحرية قبل المتابعة.'), el('div', { class: 'row' }, A(x ? `#/l/${x.id}` : `#/x/${s.id}`, 'btn pri', x ? `التالي: ${x.t}` : 'ادخل امتحان المرحلة'), A('#/', 'btn', 'الخريطة'))); fin.hidden = false; requestAnimationFrame(() => fin.scrollIntoView({ block: 'end', behavior: 'smooth' })); } }))); end.append(fin); requestAnimationFrame(() => end.scrollIntoView({ block: 'start' }));
  }
  draw(); return ws.root;
}
/* ---------- الامتحان ---------- */
function vExam(sid, fresh) {
  const s = stageOf(sid); if (!s) return vHome(); const key = 'x' + sid; if (!fresh && WS?.key === key) return WS.root; const X = s.exam, N = X.tasks.length, got = X.tasks.map(() => false), pick = X.q.map(() => null); let over = false;
  const w = buildWorld(s, X), ws = workspace(key, w, { onchange: () => { if (!over) X.tasks.forEach((t, k) => { got[k] ||= safe(() => t.c(new Ctx(ws.sh))); }); } }); ws.progress = () => !over && (pick.some(p => p !== null) || ws.sh.hist.length > 0);
  ws.strip.innerHTML = '<b>امتحان</b> اقرأ المهام من تبويب «المهمة»'; const redo = () => { WS.desk.dispose(); WS = null; go(vExam(sid, true)); }; ws.boom = () => { ws.panel.prepend(boomNote(redo)); ws.tab('p'); };
  const Q = X.q.map((q, k) => mcq(q, { name: `x${sid}-${k}`, live: false, onpick: ok => { pick[k] = ok; } })), T = el('ol', { class: 'xt' }, X.tasks.map(t => el('li', { html: md(t.t) }))), res = el('div', { class: 'res', hidden: true });
  const send = Btn('سلّم الامتحان', async () => {
    const un = pick.filter(p => p === null).length; if (un && !await dialog('بقيت أسئلة بلا إجابة', `عددها ${un}. هل تريد التسليم الآن؟`, 'سلّم', 'أكمل الحل')) return;
    over = true; const m = pick.filter(Boolean).length, t = got.filter(Boolean).length, sc = Math.round((m + 2 * t) / (X.q.length + 2 * N) * 100), ok = sc >= 70, e = S.exam[sid] ||= { best: 0, tries: 0 }, was = e.passed; e.tries++; e.best = Math.max(e.best, sc); if (ok && !e.passed) { e.passed = true; e.at = day(); } act();
    Q.forEach((f, k) => f.reveal([...f.querySelectorAll('input')].find(x => x.checked)?.value)); [...T.children].forEach((li, k) => { li.classList.add(got[k] ? 'ok' : 'no'); if (!got[k]) li.append(el('details', {}, el('summary', {}, 'طريقة الحل'), code(X.tasks[k].s), X.tasks[k].ed && el('small', {}, 'مع تعديل الملف داخل المحرر كما يطلب النص.'))); }); send.remove();
    const nx = MAIN[MAIN.indexOf(s) + 1]; res.append(el('div', { class: 'score ' + (ok ? 'ok' : 'no') }, el('b', {}, sc + '%'), el('span', {}, ok ? 'نجحت' : 'لم تصل إلى 70% بعد')), el('p', {}, `الأسئلة ${m} من ${X.q.length}، والمهام العملية ${t} من ${N}.`), ok ? confAsk(sid, 1, `والآن، كيف تشعر تجاه «${s.n}»؟`) : el('p', {}, 'راجع الإجابات أدناه، ثم أعد المحاولة. لا يوجد حد للمحاولات.'), el('div', { class: 'row' }, ok ? nx && !s.branch ? A('#/', 'btn pri', was ? 'إلى الخريطة' : `فُتحت مرحلة «${nx.n}»`) : A('#/me', 'btn pri', 'شاهد تقريرك') : Btn('أعد الامتحان', redo, 'pri'), A('#/', 'btn', 'الخريطة'))); res.hidden = false; ws.tab('p'); ws.panel.scrollTop = 0;
  }, 'pri');
  ws.panel.append(el('div', { class: 'p-top' }, A('#/', 'back', 'الخريطة'), el('span', {}, 'امتحان بلا تلميحات'), Btn('ابدأ من جديد', async () => { if (await dialog('بدء الامتحان من جديد؟', 'ستُمسح إجاباتك في هذه المحاولة.', 'ابدأ من جديد')) redo(); }, 'sm')), res, el('h1', {}, `امتحان: ${s.n}`), P(`النجاح من 70%. كل مهمة عملية بنقطتين وكل سؤال بنقطة. نفّذ المهام على الجهاز بالترتيب، ويمكنك استخدام \`man\` كما في العمل. كلمة السر: \`linux\``, 'lead'), el('h2', {}, 'المهام العملية'), T, el('span', { class: 'phone' }, Btn('إلى الجهاز', () => ws.tab('d'), 'pri')), el('h2', {}, 'الأسئلة'), ...Q, el('div', { class: 'row' }, send)); return ws.root;
}
/* ---------- الأعطال ---------- */
function vFix(id, fresh) {
  const n = INCIDENTS.find(x => x.id === id);
  if (!n) return el('div', { class: 'wrap' }, el('h1', {}, 'غرفة الأعطال'), P('بلاغات تشبه ما يصلك في العمل. لا أحد يخبرك بالأمر المطلوب: شخّص، ثم أصلح، ثم تأكد. لا يوجد وقت محدد، ويمكنك إعادة أي عطل من البداية.', 'lead'), el('ul', { class: 'fix' }, INCIDENTS.map(x => { const d = S.inc[x.id], s = stageOf(x.st), o = S.open || passed(x.st); return el('li', { class: d ? 'ok' : o ? '' : 'lock' }, A(`#/fix/${x.id}`, '', el('b', {}, x.t), el('span', {}, `${x.from}: «${x.msg}»`), el('small', {}, d ? `حُلّ${d.h ? ` بـ ${d.h} تلميح` : ' بدون تلميحات'}` : o ? `المستوى ${x.lv} من 3` : `يُنصح به بعد مرحلة «${s.n}»`))); })));
  const key = 'f' + id; if (!fresh && WS?.key === key) return WS.root; const ok = n.goals.map(() => false); let hints = 0, won = false; const w = buildWorld(null, n);
  const ws = workspace(key, w, { onchange: check }), redo = () => { WS.desk.dispose(); WS = null; go(vFix(id, true)); }; ws.boom = () => { ws.panel.prepend(boomNote(redo)); ws.tab('p'); }; ws.progress = () => !won && ws.sh.hist.length > 0;
  const goals = el('ul', { class: 'goals' }), hl = el('div'), end = el('div');
  function check() { n.goals.forEach((g, k) => { ok[k] = safe(() => g[1](new Ctx(ws.sh))); }); draw(); if (!won && ok.every(Boolean)) { won = true; S.inc[id] = S.inc[id] && S.inc[id].h <= hints ? S.inc[id] : { h: hints, at: day() }; act(); toast('أصلحت العطل.'); end.append(el('div', { class: 'fin' }, el('h2', {}, 'أصلحت العطل'), P(n.learn), el('details', {}, el('summary', {}, 'طريقة حل مقترحة'), code(n.sol)), el('div', { class: 'row' }, A('#/fix', 'btn pri', 'بلاغ آخر')))); ws.tab('p'); requestAnimationFrame(() => end.scrollIntoView({ block: 'end' })); } }
  function draw() { goals.replaceChildren(...n.goals.map((g, k) => el('li', { class: ok[k] ? 'ok' : '' }, el('i', { html: ok[k] ? CK : '' }), el('span', { html: md(g[0]) })))); hl.replaceChildren(...n.hints.slice(0, hints).map(t => el('p', { class: 'hint', html: md(t) })), hints < n.hints.length ? Btn(hints ? 'تلميح آخر' : 'أحتاج إلى تلميح', () => { hints++; draw(); }) : el('details', {}, el('summary', {}, 'اعرض الحل كاملاً'), code(n.sol))); ws.strip.innerHTML = `<b>${ok.filter(Boolean).length}/${ok.length}</b> ${esc(n.t)}`; }
  ws.panel.append(el('div', { class: 'p-top' }, A('#/fix', 'back', 'كل البلاغات'), el('span', {}, `المستوى ${n.lv} من 3`), Btn('أعد العطل', redo, 'sm')), el('h1', {}, n.t), el('blockquote', {}, el('b', {}, n.from), P(n.msg)), el('h2', {}, 'يُغلق البلاغ عندما'), goals, el('span', { class: 'phone' }, Btn('إلى الجهاز', () => ws.tab('d'), 'pri')), hl, end); n.goals.forEach((g, k) => { ok[k] = safe(() => g[1](new Ctx(ws.sh))); }); draw(); return ws.root;
}
/* ---------- المختبر الحر ---------- */
function vLab(cmd, fresh) {
  if (!fresh && WS?.key === 'lab') { if (cmd) WS.desk.term.type(cmd); return WS.root; } const sv = fresh ? null : store.get(LABKEY), w = sv?.w || makeWorld(); delete w.destroyed; let t; const st = el('small', { role: 'status' });
  const keep = () => { clearTimeout(t); t = setTimeout(() => { if (w.destroyed) return; const ok = store.set(LABKEY, { ...(store.get(LABKEY) || {}), w }); st.textContent = ok ? 'حُفظ الجهاز على متصفحك' : 'تعذر الحفظ: مساحة المتصفح لا تكفي'; }, 500); };
  const ws = workspace('lab', w, { onchange: keep }); const swap = snap => { const o = store.get(LABKEY) || {}; store.set(LABKEY, { ...o, w: snap || undefined }); WS.desk.dispose(); WS = null; go(vLab()); };
  ws.boom = () => { ws.panel.prepend(boomNote(() => swap(store.get(LABKEY)?.snap))); ws.tab('p'); }; ws.strip.innerHTML = '<b>المختبر</b> جرّب أي شيء';
  ws.panel.append(el('div', { class: 'p-top' }, A('#/', 'back', 'الخريطة'), st), el('h1', {}, 'المختبر الحر'), P('جهازك الدائم. ما تثبّته وتغيّره يبقى للمرة القادمة. جرّب أي شيء، حتى الأوامر الخطرة، فالاسترجاع بزر واحد.', 'lead'),
    el('h2', {}, 'نقطة استرجاع'), P('احفظ حالة الجهاز قبل تجربة خطرة، كما تفعل مع الأجهزة الافتراضية (Snapshot).'), el('div', { class: 'row' }, Btn('احفظ نقطة', () => { store.set(LABKEY, { w, snap: w }); toast('حُفظت نقطة الاسترجاع.'); }), Btn('ارجع إليها', async () => { const sn = store.get(LABKEY)?.snap; if (!sn) return toast('لا توجد نقطة محفوظة بعد.'); if (await dialog('الرجوع إلى النقطة المحفوظة؟', 'سيُستبدل الجهاز الحالي بها.', 'ارجع')) swap(sn); }), Btn('جهاز جديد', async () => { if (await dialog('البدء بجهاز جديد؟', 'سيُحذف كل ما في المختبر الحالي.', 'ابدأ بجهاز جديد')) swap(null); })),
    el('h2', {}, 'الأجهزة'), el('table', {}, el('tbody', {}, [['laptop', 'Ubuntu بسطح مكتب'], ['web01', 'سيرفر Ubuntu'], ['db01', 'سيرفر Rocky (Red Hat)']].map(r => el('tr', {}, el('td', {}, el('code', {}, r[0])), el('td', {}, r[1]))))), P('الدخول إلى السيرفر: `ssh student@web01`، وكلمة السر `linux`.'), el('h2', {}, 'أفكار للتجربة'), el('ul', { class: 'ideas' }, ['ثبّت nginx وغيّر صفحته الرئيسية، ثم افتحها من Firefox', 'أنشئ ثلاثة مستخدمين ومجلداً مشتركاً بينهم فقط', 'اكتب سكربت يخبرك إذا تجاوز القرص 80%', 'احفظ نقطة استرجاع، ثم نفّذ `sudo rm -rf /*` وشاهد ما يحدث'].map(x => el('li', { html: md(x) }))));
  if (cmd) setTimeout(() => { ws.tab('d'); ws.desk.term.type(cmd); }, 60); return ws.root;
}
/* ---------- المراجعة اليومية ---------- */
const GAP = [0, 1, 3, 7, 16, 35], avail = () => DRILLS.map((d, i) => [d, i]).filter(([d]) => S.open || passed(d[0]) || doneN(stageOf(d[0])) > 0);
const due = () => avail().filter(([, i]) => !S.drill[i] || S.drill[i].due <= day());
function vDaily() {
  const box = el('div', { class: 'wrap narrow' }), Q = shuffle(due()).sort((a, b) => !!S.drill[b[1]] - !!S.drill[a[1]]).slice(0, 10); let right = 0; const N = Q.length, first = new Set();
  const next = () => {
    if (!Q.length) return box.replaceChildren(el('h1', {}, 'المراجعة اليومية'), N ? el('div', { class: 'score ok' }, el('b', {}, `${right}/${N}`), el('span', {}, 'من المحاولة الأولى')) : null, P(N ? 'ما أجبت عنه يعود بعد مدة أطول، وما أخطأت فيه يعود غداً.' : avail().length ? 'لا توجد أسئلة مستحقة اليوم. عد غداً.' : 'تظهر الأسئلة هنا بعد أول درس تكمله.', 'lead'), el('div', { class: 'row' }, due().length ? Btn('جولة أخرى', () => go(vDaily()), 'pri') : null, A('#/', 'btn', 'الخريطة')));
    const [d, i] = Q[0], inp = el('input', { id: 'dr', class: 'mono big', dir: 'ltr', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, 'aria-label': 'اكتب الأمر' }), out = el('div', { role: 'status' });
    const f = el('form', { onsubmit: e => { e.preventDefault(); const v = inp.value.trim().replace(/\s+/g, ' '); if (!v) return; judge(d[2].test(v)); } }, inp, el('div', { class: 'row' }, el('button', { class: 'btn pri' }, 'تحقق'), Btn('لا أعرف', () => judge(false))));
    const judge = ok => { const r = S.drill[i] || { box: 0 }; if (!first.has(i)) { first.add(i); r.box = ok ? Math.min(5, r.box + 1) : 0; const x = new Date(); x.setDate(x.getDate() + (ok ? GAP[r.box] : 1)); r.due = day(x); S.drill[i] = r; if (ok) right++; act(); } Q.shift(); if (!ok) Q.push([d, i]); inp.disabled = true; f.lastChild.remove(); const b = Btn('التالي', next, 'pri'); out.append(el('div', { class: 'ans ' + (ok ? 'ok' : 'no') }, el('b', {}, ok ? 'صحيح' : 'الإجابة المتوقعة'), code(d[3]), el('small', {}, ok ? '' : 'سيعود هذا السؤال في نهاية الجولة.')), b); b.focus(); };
    box.replaceChildren(el('h1', {}, 'المراجعة اليومية'), el('p', { class: 'note' }, `بقي ${Q.length}`), el('p', { class: 'dq', html: md(d[1]) }), f, out); inp.focus();
  }; next(); return box;
}
/* ---------- مرجع الأوامر ---------- */
function vRef() {
  const list = el('div'), q = el('input', { type: 'search', id: 'rq', placeholder: 'ابحث باسم الأمر أو بوصفه: نسخ، مساحة، صلاحيات', 'aria-label': 'بحث في المرجع' }), cats = [...new Set(Object.values(REF).map(r => r.c))];
  const draw = () => { const v = q.value.trim().toLowerCase(); let n = 0; list.replaceChildren(...cats.map(c => { const R = Object.entries(REF).filter(([k, r]) => r.c === c && (!v || (k + ' ' + r.d + ' ' + r.c + ' ' + r.x.flat().join(' ')).toLowerCase().includes(v))); n += R.length; return R.length ? el('section', {}, el('h2', {}, c), el('div', { class: 'ref' }, R.map(([k, r]) => el('details', { open: !!v && R.length < 3 }, el('summary', {}, el('code', {}, k), el('span', {}, r.d)), code(r.y), el('table', {}, el('tbody', {}, r.x.map(([a, b]) => el('tr', {}, el('td', {}, el('code', {}, a)), el('td', {}, b))))), A('#/lab/' + encodeURIComponent(k + ' '), 'btn sm', 'جرّبه في المختبر'))))) : ''; })); if (!n) list.append(P('لا توجد نتيجة. جرّب كلمة أخرى أو اسم الأمر بالإنجليزية.')); }; q.oninput = draw; draw();
  return el('div', { class: 'wrap' }, el('h1', {}, 'مرجع الأوامر'), q, list);
}
/* ---------- الانتقال من ويندوز ---------- */
function vSwitch() {
  const LB = { ok: 'يعمل كما هو', alt: 'له بديل', no: 'عائق محتمل' }, verdict = el('div', { class: 'verdict' });
  const judge = () => { const U = APPS.filter((_, i) => S.apps[i]), c = k => U.filter(a => a[2] === k); const no = c('no'), alt = c('alt'); verdict.replaceChildren(!U.length ? P('حدّد البرامج التي تستخدمها فعلاً لتظهر لك التوصية.') : el('div', {}, el('b', {}, no.length ? 'أبقِ النظامين معاً، أو شغّل ويندوز داخل جهاز افتراضي' : alt.length > 3 ? 'ابدأ بالنظامين معاً شهراً، ثم قرر' : 'يمكنك الانتقال بعد فترة تجربة قصيرة'), el('p', {}, `البرامج المحددة: ${U.length}. تعمل كما هي: ${c('ok').length}، لها بديل: ${alt.length}، عائق محتمل: ${no.length}${no.length ? ` (${no.map(a => a[0]).join('، ')})` : ''}.`), alt.length ? el('p', {}, `جرّب هذه البدائل على ويندوز أولاً: ${alt.slice(0, 5).map(a => a[1].split(/,| أو /)[0].trim()).join('، ')}.`) : null)); };
  const table = el('table', { class: 'apps' }, el('thead', {}, el('tr', {}, ['أستخدمه', 'على ويندوز', 'على لينكس', 'ملاحظة'].map(t => el('th', {}, t)))), el('tbody', {}, APPS.map((a, i) => el('tr', {}, el('td', {}, el('input', { type: 'checkbox', id: `ap${i}`, checked: !!S.apps[i], 'aria-label': `أستخدم ${a[0]}`, onchange: e => { S.apps[i] = e.target.checked; save(); judge(); } })), el('td', {}, el('label', { for: `ap${i}` }, el('bdi', {}, a[0]))), el('td', {}, el('bdi', { dir: /[؀-ۿ]/.test(a[1]) ? 'rtl' : 'ltr' }, a[1]), el('span', { class: 'tag ' + a[2] }, LB[a[2]])), el('td', {}, a[3]))))); judge();
  const tot = PLAN.reduce((n, p) => n + p.k.length, 0), cnt = el('b'), upd = () => { cnt.textContent = `${Object.values(S.plan).filter(Boolean).length} من ${tot}`; };
  const plan = el('ol', { class: 'plan' }, PLAN.map((p, i) => el('li', {}, el('h3', {}, p.t), P(p.d), p.k.map((k, j) => el('label', { class: 'chk' }, el('input', { type: 'checkbox', id: `pl${i}-${j}`, checked: !!S.plan[`${i}-${j}`], onchange: e => { S.plan[`${i}-${j}`] = e.target.checked; save(); upd(); } }), el('span', {}, k)))))); upd();
  const box = el('div', { class: 'inst' }); const inst = k => { if (k >= INSTALL.length) return box.replaceChildren(el('div', { class: 'i-scr' }, el('h3', { dir: 'ltr' }, 'Welcome to Ubuntu'), P('أكملت التثبيت ويندوز وملفاتك في مكانهما. التثبيت الحقيقي يتبع الخطوات نفسها تقريباً، وقد يختلف ترتيب الشاشات بين الإصدارات.'), Btn('أعد التدريب', () => inst(0)))); const s = INSTALL[k], fb = el('div', { role: 'status' }); box.replaceChildren(el('div', { class: 'i-scr' + (s.danger ? ' risk' : '') }, el('small', {}, `شاشة ${k + 1} من ${INSTALL.length}`), el('h3', {}, el('bdi', {}, s.h)), P(s.t), el('div', { class: 'i-o' }, shuffle(s.o).map(([t, v, why]) => el('button', { type: 'button', onclick: e => { fb.replaceChildren(el('p', { class: v === 1 ? 'ok' : v < 0 ? 'no' : 'mid' }, why), v === 1 ? Btn('الشاشة التالية', () => inst(k + 1), 'pri') : null); [...e.currentTarget.parentNode.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, el('bdi', {}, t)))), fb)); }; inst(0);
  const l = BR.lessons.find(l => !S.done[l.id]) || BR.lessons[0], o = isOpen(BR);
  return el('div', { class: 'wrap' }, el('h1', {}, 'خطة الانتقال من ويندوز إلى لينكس'), P('سبع خطوات، ولا تحتاج إلى حذف ويندوز في أي منها. لا تلمس القرص قبل نسخة احتياطية جرّبتها بنفسك.', 'lead'),
    el('section', {}, el('h2', {}, '1. هل برامجك تعمل على لينكس؟'), verdict, el('div', { class: 'scroll' }, table)),
    el('section', {}, el('h2', {}, '2. أي توزيعة تختار؟'), P('ابدأ بـ <b>Ubuntu LTS</b>: هي ما تتدرب عليه هنا، ولها أكبر قدر من الشروحات، وتُستخدم كثيراً في السيرفرات. إذا أردت شكلاً أقرب إلى ويندوز فاختر <b>Linux Mint</b>، وهي مبنية على Ubuntu وأوامرها نفسها. لا تبدأ بـ Arch أو Gentoo.')),
    el('section', {}, el('h2', {}, '3. تدرّب على نقل ملفاتك وتجهيز جهازك'), P('ثلاثة دروس عملية: نسخ ملفاتك من قسم ويندوز، وتثبيت البدائل، والحماية والنسخ الاحتياطي.'), el('div', { class: 'row' }, o ? A(`#/l/${l.id}`, 'btn pri', doneN(BR) ? 'أكمل الدروس' : 'ابدأ الدروس') : el('span', { class: 'note' }, 'تُفتح بعد نجاحك في المرحلة 5 (البرامج والأرشيف).'))),
    el('section', {}, el('h2', {}, '4. تدرّب على شاشات التثبيت'), P('محاكاة لأهم قرارات التثبيت بجانب ويندوز. أخطئ هنا بدل أن تخطئ على جهازك.'), box),
    el('section', {}, el('h2', {}, '5. الخطة خطوة بخطوة'), el('p', {}, 'أنجزت ', cnt), plan),
    el('section', {}, el('h2', {}, 'إذا أردت الرجوع'), el('ul', {}, ['قبل التثبيت: أخرج الـ USB وأعد التشغيل، ولم يتغير شيء.', 'بعد التثبيت بجانب ويندوز: اختر Windows Boot Manager من قائمة التشغيل.', 'لإزالة لينكس: احذف أقسامه من Disk Management في ويندوز، ثم أصلح الإقلاع باستخدام USB ويندوز. ابحث عن الخطوات لجهازك قبل الحذف.', 'إذا لم يقلع أي نظام: أقلع من USB لينكس (Try Ubuntu) وانسخ ملفاتك منه إلى قرص خارجي.'].map(t => el('li', {}, t)))));
}
/* ---------- التقدم ---------- */
function streak() { let n = 0; const d = new Date(); if (!S.days[day(d)]) d.setDate(d.getDate() - 1); while (S.days[day(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
function vMe() {
  const L = ['', 'متوتر', 'متردد', 'عادي', 'مرتاح', 'واثق'], file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { try { const d = JSON.parse(await e.target.files[0].text()); if (!d || typeof d !== 'object' || typeof d.done !== 'object' || typeof d.exam !== 'object') throw 0; S = { ...FRESH(), ...d }; save(); theme(); toast('استُعيد تقدمك.'); route(); } catch { toast('الملف غير صالح. اختر ملفاً صدّرته من هنا.'); } } });
  const stat = (n, t) => el('div', {}, el('b', {}, String(n)), el('span', {}, t));
  return el('div', { class: 'wrap' }, el('h1', {}, 'تقدمي'), el('div', { class: 'stats' }, stat(`${Object.keys(S.done).length}/${LESSONS.length}`, 'درساً'), stat(`${STAGES.filter(s => passed(s.id)).length}/${STAGES.length}`, 'مرحلة ناجحة'), stat(`${Object.keys(S.inc).length}/${INCIDENTS.length}`, 'عطلاً أصلحته'), stat(streak(), 'أيام متتالية')),
    el('div', { class: 'scroll' }, el('table', { class: 'rep' }, el('thead', {}, el('tr', {}, ['المرحلة', 'الدروس', 'أفضل نتيجة', 'شعورك قبل', 'شعورك بعد'].map(t => el('th', {}, t)))), el('tbody', {}, STAGES.map(s => el('tr', {}, el('td', {}, s.n), el('td', {}, `${doneN(s)}/${s.lessons.length}`), el('td', { class: passed(s.id) ? 'good' : '' }, S.exam[s.id] ? S.exam[s.id].best + '%' : '-'), el('td', {}, L[S.conf[s.id]?.[0]] || '-'), el('td', {}, L[S.conf[s.id]?.[1]] || '-')))))),
    el('div', { class: 'row noprint' }, Btn('اطبع التقرير', () => print()), Btn('صدّر تقدمي', () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })), download: `linux-progress-${day()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }), Btn('استورد تقدماً', () => file.click()), file), el('p', { class: 'note noprint' }, 'تقدمك محفوظ في هذا المتصفح فقط. صدّره إذا أردت نقله إلى جهاز آخر أو قبل مسح بيانات المتصفح.'),
    el('section', { class: 'noprint' }, el('h2', {}, 'الإعدادات'), el('label', { class: 'chk' }, el('input', { type: 'checkbox', id: 'openall', checked: S.open, onchange: e => { S.open = e.target.checked; save(); } }), el('span', {}, 'افتح كل المراحل بدون امتحانات')), el('div', { class: 'row' }, Btn('امسح كل تقدمي', async () => { if (await dialog('مسح التقدم كله؟', 'ستُحذف نتائجك وجهاز المختبر، ولا يمكن التراجع. صدّر تقدمك أولاً إن كنت تحتاجه.', 'امسح كل شيء')) { const t = S.theme; S = { ...FRESH(), theme: t }; save(); store.del(LABKEY); WS?.desk.dispose(); WS = null; go(vMe()); } }, 'danger'))));
}
/* ---------- الخريطة ---------- */
const LINES = [['b', 'الأساسيات', ['s0', 's1', 's2', 's3']], ['g', 'إدارة الجهاز', ['s4', 's5', 's6']], ['r', 'السيرفرات', ['s7', 's8', 's9']], ['y', 'العمل الحقيقي', ['s10', 's11']]];
function station(s, col, cur) {
  const o = isOpen(s), ok = passed(s.id), e = S.exam[s.id];
  return el('details', { class: `st ${ok ? 'ok' : o ? 'open' : 'lock'}${cur ? ' cur' : ''}`, open: cur, 'data-l': col }, el('summary', {}, el('i', { class: 'dot', html: ok ? CK : '' }, ok ? null : num(s)), el('span', { class: 'st-n' }, el('b', {}, s.n), el('span', {}, s.goal)), el('small', {}, ok ? `${e.best}%` : o ? `${doneN(s)}/${s.lessons.length}` : 'مغلقة')),
    el('div', { class: 'st-b' }, el('p', { class: 'win-n' }, s.win), el('ul', {}, s.lessons.map(l => el('li', { class: S.done[l.id] ? 'ok' : '' }, o ? A(`#/l/${l.id}`, '', l.t) : el('span', {}, l.t), el('small', {}, S.done[l.id] ? 'مكتمل' : `${l.min} دقائق تقريباً`)))), el('div', { class: 'row' }, A(`#/x/${s.id}`, 'btn' + (o && doneN(s) === s.lessons.length && !ok ? ' pri' : ''), ok ? 'أعد الامتحان' : 'امتحان المرحلة'), !ok && el('span', { class: 'note' }, o ? 'تعرف الموضوع؟ ادخل الامتحان مباشرة.' : 'النجاح في امتحانها يفتحها دون المراحل السابقة.'))));
}
function vHome() {
  const n = nextStep(), began = Object.keys(S.done).length || Object.keys(S.exam).length, t = new Term(makeWorld(), { keybar: false }); t.write('\x1b[33mهذه طرفية تعمل. اكتب أمراً واضغط Enter.\x1b[0m\n'.replace('هذه طرفية تعمل. اكتب أمراً واضغط Enter.', 'This terminal works. Type a command and press Enter.'));
  const D = due().length, map = el('div', { class: 'map' }, LINES.map(([c, name, ids]) => el('section', { class: 'line ' + c }, el('h2', {}, name), ids.map(id => station(stageOf(id), c, n?.s.id === id)))), el('section', { class: 'line w' }, el('h2', {}, 'خط ويندوز ← لينكس'), el('p', { class: 'note' }, 'خط جانبي يبدأ بعد المرحلة 5. هدفه أن يصبح لينكس نظامك اليومي.'), station(BR, 'w', n?.s === BR), el('p', {}, A('#/switch', 'lnk', 'افتح خطة الانتقال كاملة: البرامج، والتثبيت، والرجوع'))));
  return el('div', {}, el('div', { class: 'hero' }, el('div', { class: 'h-in' }, el('div', { class: 'h-t' }, el('h1', {}, began ? 'أهلاً بعودتك' : 'لينكس بلا رهبة'), el('p', {}, began ? `أنهيت ${Object.keys(S.done).length} من ${LESSONS.length} درساً. الخطوة التالية: ${n ? n.t : 'المختبر وغرفة الأعطال'}.` : 'تعلّم لينكس من الصفر وأنت أمام النظام نفسه: سطح مكتب وتيرمنال وسيرفرات، تجرّب عليها وتخطئ دون أن يتأثر جهازك.'), el('div', { class: 'row' }, A(n ? n.h : '#/lab', 'btn pri', began ? 'أكمل من حيث توقفت' : 'ابدأ أول درس'), D ? A('#/daily', 'btn', `راجع ${Math.min(10, D)} أوامر`) : A('#/switch', 'btn', 'خطة الانتقال من ويندوز'))), el('div', { class: 'h-term' }, el('div', { class: 'w-bar', dir: 'ltr' }, el('span', { class: 'w-t' }, 'student@laptop: ~')), t.root, el('div', { class: 'chips', dir: 'ltr' }, ['whoami', 'ls', 'date', 'cat Documents/welcome.txt', 'free -h'].map(c => el('button', { type: 'button', onclick: () => t.type(c, true) }, c)))))),
    el('div', { class: 'wrap' }, map));
}
const locked = s => { const p = s.branch ? stageOf(s.need) : MAIN[MAIN.indexOf(s) - 1]; return el('div', { class: 'wrap narrow' }, el('h1', {}, `مرحلة «${s.n}» مغلقة`), P(`تُفتح بعد النجاح في امتحان «${p.n}». إذا كنت تعرف موضوعها، فادخل امتحانها مباشرة، أو افتح كل المراحل من صفحة تقدمي.`, 'lead'), el('div', { class: 'row' }, A(`#/x/${p.id}`, 'btn pri', `امتحان «${p.n}»`), A('#/', 'btn', 'الخريطة'))); };
/* ---------- التنقل ---------- */
const NAV = [['#/', 'الخريطة'], ['#/lab', 'المختبر'], ['#/fix', 'الأعطال'], ['#/daily', 'المراجعة'], ['#/ref', 'المرجع'], ['#/switch', 'من ويندوز'], ['#/me', 'تقدمي']];
function theme() { if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme; }
function go(v) { const m = $('main'); m.replaceChildren(v); const isW = v.classList.contains('ws'); document.body.classList.toggle('full', isW); if (!isW) scrollTo(0, 0); }
function route() {
  const [, a = '', b] = (location.hash || '#/').split('/'), arg = b ? decodeURIComponent(b) : undefined; const v = { '': vHome, l: vLesson, x: vExam, fix: vFix, lab: vLab, daily: vDaily, ref: vRef, switch: vSwitch, me: vMe }[a] || vHome;
  go(v(arg)); $('#menu').classList.remove('on'); $('#mb').setAttribute('aria-expanded', 'false'); document.querySelectorAll('#menu a').forEach(x => x.toggleAttribute('data-on', x.getAttribute('href') === '#/' + (['l', 'x'].includes(a) ? '' : a))); document.title = ($('main h1')?.textContent || 'الخريطة') + ' - لينكس بلا رهبة';
}
document.body.append(el('header', { class: 'hdr' }, A('#/', 'brand', 'لينكس بلا رهبة'), el('button', { type: 'button', id: 'mb', class: 'btn sm', 'aria-expanded': 'false', 'aria-controls': 'menu', onclick: e => { const o = $('#menu').classList.toggle('on'); e.currentTarget.setAttribute('aria-expanded', String(o)); } }, 'القائمة'), el('nav', { id: 'menu' }, NAV.map(([h, t]) => A(h, '', t)), el('button', { type: 'button', class: 'thm', onclick: () => { const d = S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; S.theme = d ? 'light' : 'dark'; save(); theme(); } }, 'فاتح / داكن'))), el('main'));
theme(); addEventListener('hashchange', route); addEventListener('beforeunload', e => { if (document.body.classList.contains('full') && WS?.progress?.()) e.preventDefault(); }); route();
