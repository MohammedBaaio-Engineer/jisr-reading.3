/* ---------- أدوات DOM ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function el(tag, at = {}, ...kids) {
  const n = document.createElement(tag);
  for (const k in at) { const v = at[k]; if (v === undefined || v === null || v === false) continue; if (k === 'html') n.innerHTML = v; else if (k.startsWith('on')) n[k] = v; else if (k in n && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v); }
  n.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false)); return n;
}
const ANSI = { '1;34': 'a-b', '1;32': 'a-g', '1;31': 'a-r', '1;36': 'a-c', '33': 'a-y', '32': 'a-g2', '35': 'a-m2', '1;35': 'a-m', '31': 'a-r', '7': 'a-i', '30;42': 'a-t', '1': 'a-w' };
function ansi(s) { // نص بألوان الطرفية إلى عناصر
  const f = document.createDocumentFragment(); let c = '';
  for (const p of s.split(/(\x1b\[[\d;]*m)/)) { const m = /^\x1b\[([\d;]*)m$/.exec(p); if (m) c = ANSI[m[1]] || ''; else if (p) f.append(c ? el('span', { class: c }, p) : p); }
  return f;
}
/* ---------- الطرفية ---------- */
class Term {
  constructor(world, { onchange, gui, start, keybar = true } = {}) {
    this.onchange = onchange || (() => {}); this.mode = 'idle'; this.pend = ''; this.hi = null; this.last = '';
    this.out = el('pre', { class: 't-out' });
    this.ps = el('span', { class: 't-ps' });
    this.inp = el('input', { class: 't-in', type: 'text', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send', 'aria-label': 'سطر الأوامر' });
    this.row = el('div', { class: 't-row' }, this.ps, this.inp);
    this.scr = el('div', { class: 't-scr' }, this.out, this.row);
    this.over = el('div', { class: 't-over', hidden: true });
    this.root = el('div', { class: 'term', dir: 'ltr' }, this.scr, this.over, keybar ? this.keys() : null);
    this.scr.onmouseup = () => { if (!String(getSelection())) this.focus(); };
    this.inp.onkeydown = e => this.onkey(e);
    this.inp.oninput = () => { if (this.mode === 'run') this.inp.value = ''; };
    const T = this;
    const io = {
      get cols() { const w = T.out.clientWidth || 720; return Math.max(30, Math.floor(w / (T.cw ||= T.charW()))); },
      print: s => T.write(s), clear: () => { T.out.textContent = ''; }, gui, closed: () => T.write('\n'),
      sleep: ms => new Promise((ok, no) => { const t = setTimeout(() => { T.rej = null; ok(); }, ms); T.rej = () => { clearTimeout(t); T.rej = null; no(new Interrupt()); }; }),
      prompt: (t, o) => T.ask(t, o), full: (k, o) => T.full(k, o),
    };
    this.sh = new Shell(world, io, world.host || 'laptop'); if (world.start) this.sh.f.cwd = world.start; else if (start) this.sh.f.cwd = start;
    this.ready();
  }
  charW() { const s = el('span', { style: 'position:absolute;visibility:hidden' }, 'M'.repeat(50)); this.out.append(s); const w = s.getBoundingClientRect().width / 50; s.remove(); return w || 8.4; }
  focus() { if (this.mode === 'full') this.fv?.focus?.(); else this.inp.focus({ preventScroll: true }); }
  write(s) { this.out.append(ansi(s)); if (this.out.childNodes.length > 5000) for (let i = 0; i < 1500; i++) this.out.firstChild.remove(); this.scr.scrollTop = this.scr.scrollHeight; }
  setPs(s) { this.ps.replaceChildren(ansi(s)); this.pstr = s; this.scr.scrollTop = this.scr.scrollHeight; }
  ready() { this.mode = 'idle'; this.inp.classList.remove('hid'); this.setPs(this.pend ? '> ' : this.sh.prompt()); }
  async enter(v = this.inp.value) {
    this.write(this.pstr + v + '\n'); this.inp.value = ''; this.hi = null; this.mode = 'run'; this.setPs('');
    const full = this.pend ? this.pend + '\n' + v : v; let r;
    try { r = await this.sh.submit(full); } catch (e) { console.error(e); this.write(`simulator error: ${e.message}\n`); }
    this.pend = r === 'more' ? full : ''; this.ready(); if (r !== 'more') this.onchange();
  }
  type(cmd, run) { if (this.mode !== 'idle') return; this.inp.value = cmd; this.focus(); if (run) this.enter(); }
  ask(t, { hidden, eof } = {}) {
    const k = t.lastIndexOf('\n') + 1; if (k) this.write(t.slice(0, k)); const p = t.slice(k);
    return new Promise((ok, no) => {
      this.mode = 'ask'; this.setPs(p); this.inp.value = ''; this.inp.classList.toggle('hid', !!hidden);
      const end = () => { this.mode = 'run'; this.inp.value = ''; this.inp.classList.remove('hid'); this.setPs(''); this.ans = this.rej = null; };
      this.ans = v => { this.write(p + (v === null || hidden ? '' : v) + '\n'); end(); ok(v === null && !eof ? '' : v); };
      this.rej = () => { this.write(p); end(); no(new Interrupt()); };
    });
  }
  interrupt() {
    if (this.mode === 'idle') { this.write(this.pstr + this.inp.value + '^C\n'); this.inp.value = ''; this.pend = ''; this.sh.code = 130; this.ready(); } else { this.sh.stop = true; this.rej?.(); }
  }
  onkey(e) {
    if (e.isComposing) return;
    const c = e.ctrlKey && !e.altKey && !e.metaKey, k = e.key, code = e.code, I = this.inp;
    if (c && (code === 'KeyC' || k === 'c')) { if (this.mode === 'idle' && String(getSelection())) return; e.preventDefault(); return this.interrupt(); }
    if (this.mode === 'run') { if (!c && !e.metaKey && k.length === 1 || k === 'Tab') e.preventDefault(); return; }
    if (this.mode === 'ask') { if (k === 'Enter') { e.preventDefault(); this.ans(I.value); } else if (c && code === 'KeyD') { e.preventDefault(); if (!I.value) this.ans(null); } else if (k === 'Tab') e.preventDefault(); return; }
    if (this.mode !== 'idle') return;
    if (this.rs) { if (this.searchKey(e, c, k, code)) return; }
    const done = () => { e.preventDefault(); };
    if (k === 'Enter') { done(); this.enter(); } else if (k === 'Tab') { done(); this.tab(); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { done(); this.hist(k === 'ArrowUp' ? -1 : 1); }
    else if (c && code === 'KeyL') { done(); this.out.textContent = ''; } else if (c && code === 'KeyD') { done(); if (!I.value && this.sh.frames.length > 1) this.enter('exit'); }
    else if (c && code === 'KeyU') { done(); I.value = I.value.slice(I.selectionStart); I.setSelectionRange(0, 0); } else if (c && code === 'KeyK') { done(); I.value = I.value.slice(0, I.selectionStart); }
    else if (c && code === 'KeyA') { done(); I.setSelectionRange(0, 0); } else if (c && code === 'KeyE') { done(); I.setSelectionRange(I.value.length, I.value.length); }
    else if (c && code === 'KeyR') { done(); this.rs = { q: '', i: this.sh.hist.length }; this.setPs("(reverse-i-search)`': "); I.value = ''; }
  }
  searchKey(e, c, k, code) { // Ctrl+R
    const R = this.rs, H = this.sh.hist, find = from => { for (let i = Math.min(from, H.length - 1); i >= 0; i--) if (H[i].includes(R.q)) { R.i = i; return H[i]; } return null; };
    const show = v => { this.setPs(`(reverse-i-search)\`${R.q}': `); this.inp.value = v ?? ''; };
    if (c && code === 'KeyR') { e.preventDefault(); const v = find(R.i - 1); if (v) show(v); return true; }
    if (k === 'Backspace') { e.preventDefault(); R.q = R.q.slice(0, -1); show(R.q ? find(H.length - 1) : ''); return true; }
    if (k.length === 1 && !c) { e.preventDefault(); R.q += k; show(find(H.length - 1)); return true; }
    if (k === 'Shift' || k === 'Control') return true;
    this.rs = null; this.ready(); if (k === 'Escape') { e.preventDefault(); return true; } return false;
  }
  hist(d) {
    const H = this.sh.hist; if (!H.length) return; if (this.hi === null) { if (d > 0) return; this.last = this.inp.value; this.hi = H.length; }
    this.hi = Math.max(0, this.hi + d); if (this.hi >= H.length) { this.hi = null; this.inp.value = this.last; } else this.inp.value = H[this.hi];
    const n = this.inp.value.length; requestAnimationFrame(() => this.inp.setSelectionRange(n, n));
  }
  tab() {
    const I = this.inp, at = I.selectionStart, a = I.value.slice(0, at), r = this.sh.complete(a);
    if (r.line !== a) { I.value = r.line + I.value.slice(at); I.setSelectionRange(r.line.length, r.line.length); I.scrollLeft = 1e5; }
    else if (r.options.length) this.write(this.pstr + I.value + '\n' + r.options.slice(0, 60).join('  ') + '\n');
  }
  keys() { // شريط مفاتيح للشاشات اللمسية
    const send = (k, o = {}) => { const t = this.mode === 'full' ? this.fv : this.inp; if (!t) return; if (k.length === 1 && !o.ctrlKey && 'setRangeText' in t && !t.dataset.cmd) { t.setRangeText(k, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); } else t.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })); };
    const K = [['Tab', 'Tab'], ['↑', 'ArrowUp'], ['↓', 'ArrowDown'], ['^C', 'c', 'KeyC'], ['^D', 'd', 'KeyD'], ['Esc', 'Escape'], ['|', '|'], ['/', '/'], ['-', '-'], ['~', '~'], ['*', '*'], ['>', '>'], ['"', '"'], ['$', '$'], ['&', '&']];
    return el('div', { class: 't-keys' }, K.map(([t, k, code]) => el('button', { type: 'button', tabindex: '-1', onpointerdown: e => e.preventDefault(), onclick: () => { send(k, code ? { ctrlKey: true, code } : {}); this.focus(); } }, t)));
  }
  /* برامج الشاشة الكاملة */
  full(kind, o) {
    return new Promise(res => {
      this.mode = 'full'; this.over.hidden = false; this.scr.hidden = true;
      const quit = () => { clearInterval(this.tick); this.over.replaceChildren(); this.over.hidden = true; this.scr.hidden = false; this.fv = null; this.mode = 'run'; this.inp.focus({ preventScroll: true }); res(); };
      this.rej = null; this['v_' + kind](o, quit); this.fv.focus({ preventScroll: true });
    });
  }
  foot(L) { return el('div', { class: 'v-foot' }, L.map(([k, t, f]) => el('button', { type: 'button', tabindex: '-1', onpointerdown: e => e.preventDefault(), onclick: () => { f(); this.fv?.focus?.({ preventScroll: true }); } }, el('b', {}, k), ' ' + t))); }
  v_less({ text, name, man, end }, quit) {
    const L = text.replace(/\n$/, '').split('\n'), body = el('div', { class: 'v-body', tabindex: '0' }), st = el('span', { class: 'a-i' }); let q = '', at = -1;
    const label = () => { const e = body.scrollTop + body.clientHeight >= body.scrollHeight - 4; st.textContent = man ? `Manual page ${name} (press q to quit)` : e ? '(END)  press q to quit' : (name || ':') + '  press q to quit'; };
    const draw = () => body.replaceChildren(...L.map(l => { const d = el('div'); if (q && l.replace(/\x1b\[[\d;]*m/g, '').toLowerCase().includes(q)) { const c = l.replace(/\x1b\[[\d;]*m/g, ''), i = c.toLowerCase().indexOf(q); d.append(c.slice(0, i), el('mark', {}, c.slice(i, i + q.length)), c.slice(i + q.length)); d.dataset.hit = 1; } else d.append(ansi(l || ' ')); return d; }));
    const go = d => { const H = [...body.querySelectorAll('[data-hit]')]; if (!H.length) { st.textContent = 'Pattern not found'; return; } at = (at + d + H.length) % H.length; body.scrollTop = H[at].offsetTop - body.offsetTop - 20; };
    const sbox = el('input', { class: 'v-inp', 'aria-label': 'بحث' }), srow = el('div', { class: 'v-line', hidden: true }, '/', sbox);
    const find = () => { srow.hidden = false; sbox.value = ''; setTimeout(() => sbox.focus()); };
    sbox.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { q = sbox.value.toLowerCase(); at = -1; draw(); srow.hidden = true; body.focus(); if (q) go(1); } else if (e.key === 'Escape') { srow.hidden = true; body.focus(); } };
    const page = d => { body.scrollTop += d * (body.clientHeight - 30); };
    body.onkeydown = e => {
      const k = e.key, hit = () => e.preventDefault();
      if (k === 'q' || k === 'Q' || e.code === 'KeyQ') { hit(); quit(); } else if (k === '/') { hit(); find(); } else if (k === 'n') go(1); else if (k === 'N') go(-1);
      else if (k === ' ' || k === 'f' || k === 'PageDown') { hit(); page(1); } else if (k === 'b' || k === 'PageUp') { hit(); page(-1); } else if (k === 'g' || k === 'Home') body.scrollTop = 0; else if (k === 'G' || k === 'End') body.scrollTop = 1e9;
      else if (k === 'j' || k === 'ArrowDown' || k === 'Enter') { hit(); body.scrollTop += 20; } else if (k === 'k' || k === 'ArrowUp') { hit(); body.scrollTop -= 20; }
    };
    body.onscroll = label; draw(); this.fv = body; this.over.replaceChildren(body, srow, el('div', { class: 'v-line' }, st), this.foot([['q', 'Quit', quit], ['/', 'Search', find], ['n', 'Next', () => go(1)], ['Space', 'Page', () => page(1)]]));
    if (end) body.scrollTop = 1e9; label();
  }
  v_top({ m }, quit) {
    const body = el('pre', { class: 'v-body', tabindex: '0' }), draw = () => { const L = topText(m).split('\n'), i = L.findIndex(l => /PID USER/.test(l)); body.replaceChildren(L.slice(0, i).join('\n') + '\n', el('span', { class: 'a-i' }, L[i].padEnd(90)), '\n' + L.slice(i + 1).join('\n')); };
    draw(); this.tick = setInterval(draw, 2000); body.onkeydown = e => { if (e.code === 'KeyQ' || e.key === 'q' || (e.ctrlKey && e.code === 'KeyC')) { e.preventDefault(); quit(); } };
    this.fv = body; this.over.replaceChildren(body, this.foot([['q', 'Quit', quit]]));
  }
  v_nano({ name, text, isNew, ro, cron, save }, quit) {
    let base = text, clip = '', lastK = 0; const ta = el('textarea', { class: 'v-body v-ta', wrap: 'off', spellcheck: false, autocapitalize: 'off', 'aria-label': 'محتوى الملف' }); ta.value = text;
    const head = el('div', { class: 'v-head a-i' }), msg = el('div', { class: 'v-msg' }), line = el('div', { class: 'v-line', hidden: true });
    const title = () => { head.replaceChildren(el('span', {}, 'GNU nano 7.2'), el('span', {}, name || 'New Buffer'), el('span', {}, ta.value !== base ? 'Modified' : '')); };
    const say = s => { msg.textContent = s ? `[ ${s} ]` : ''; };
    const back = () => { line.hidden = true; ta.focus(); };
    const write = after => {
      const i = el('input', { class: 'v-inp', value: name, 'aria-label': 'اسم الملف' });
      const go = () => { if (!i.value.trim()) return; let d = ta.value; if (d && !d.endsWith('\n')) d += '\n'; const er = save(i.value.trim(), d); if (er) { back(); return say(`Error writing ${i.value}: ${er}`); } name = i.value.trim(); ta.value = base = d; title(); back(); say(`Wrote ${d ? d.split('\n').length - 1 : 0} lines`); if (after) quit(); };
      i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape' || (e.ctrlKey && e.code === 'KeyC')) { e.preventDefault(); back(); say('Cancelled'); } };
      line.replaceChildren('File Name to Write: ', i, el('button', { type: 'button', onclick: go }, 'Enter')); line.hidden = false; i.focus();
    };
    const exit = () => {
      if (ta.value === base) return quit();
      const yes = el('button', { type: 'button', onclick: () => write(true) }, 'Y Yes'), no = el('button', { type: 'button', onclick: quit }, 'N No'), ca = el('button', { type: 'button', onclick: () => { back(); say('Cancelled'); } }, '^C Cancel');
      line.replaceChildren('Save modified buffer? ', yes, no, ca); line.hidden = false; yes.focus();
      line.onkeydown = e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'KeyY') { e.preventDefault(); write(true); } else if (e.code === 'KeyN') { e.preventDefault(); quit(); } else if (e.key === 'Escape' || (e.ctrlKey && e.code === 'KeyC')) { e.preventDefault(); back(); } };
    };
    const cur = () => { const a = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1; let b = ta.value.indexOf('\n', ta.selectionStart); b = b < 0 ? ta.value.length : b + 1; return [a, b]; };
    const cut = () => { const [a, b] = cur(), t = ta.value.slice(a, b); clip = Date.now() - lastK < 1500 ? clip + t : t; lastK = Date.now(); ta.setRangeText('', a, b, 'start'); title(); };
    const paste = () => { const [a] = cur(); ta.setRangeText(clip, a, a, 'end'); title(); };
    const find = () => { const i = el('input', { class: 'v-inp', 'aria-label': 'بحث' }); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); const q = i.value.toLowerCase(), v = ta.value.toLowerCase(); let p = v.indexOf(q, ta.selectionStart + 1); if (p < 0) p = v.indexOf(q); back(); if (p < 0 || !q) say(`"${i.value}" not found`); else ta.setSelectionRange(p, p + q.length); } else if (e.key === 'Escape') back(); }; line.replaceChildren('Search: ', i); line.hidden = false; i.focus(); };
    ta.oninput = () => { title(); say(''); };
    ta.onkeydown = e => {
      if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('\t', ta.selectionStart, ta.selectionEnd, 'end'); return title(); }
      if (!e.ctrlKey || e.altKey) return; const f = { KeyO: () => write(), KeyS: () => write(), KeyX: exit, KeyK: cut, KeyU: paste, KeyW: find, KeyG: () => say('Ctrl+O save, Ctrl+X exit, Ctrl+K cut line, Ctrl+U paste'), KeyC: () => { if (ta.selectionStart !== ta.selectionEnd) return 0; const n = ta.value.slice(0, ta.selectionStart).split('\n'); say(`line ${n.length}/${ta.value.split('\n').length}, col ${n.at(-1).length + 1}`); } }[e.code];
      if (f && f() !== 0) e.preventDefault();
    };
    this.fv = ta; title(); this.over.replaceChildren(head, ta, msg, line, this.foot([['^O', 'Save', () => write()], ['^X', 'Exit', exit], ['^K', 'Cut line', cut], ['^U', 'Paste', paste], ['^W', 'Search', find]]));
    ta.setSelectionRange(0, 0); say(ro ? `File '${name}' is unwritable` : isNew && !cron ? 'New File' : cron ? 'Editing your crontab' : `Read ${text.split('\n').length - 1} lines`);
  }
  v_vim({ name, text, isNew, ro, save }, quit) {
    let base = text, mode = 'n', pre = '', yank = '', undo = []; const ta = el('textarea', { class: 'v-body v-ta', wrap: 'off', spellcheck: false, inputmode: 'none', 'data-cmd': '1', autocapitalize: 'off', 'aria-label': 'محتوى الملف' }); ta.value = text; ta.onbeforeinput = e => { if (mode === 'n') e.preventDefault(); };
    const st = el('div', { class: 'v-line' }), say = (s, c) => { st.className = 'v-line ' + (c || ''); st.textContent = s; };
    const snap = () => { if (undo.at(-1)?.[0] !== ta.value) undo.push([ta.value, ta.selectionStart]); if (undo.length > 200) undo.shift(); };
    const ins = () => { snap(); mode = 'i'; ta.inputMode = 'text'; delete ta.dataset.cmd; ta.classList.add('ins'); say('-- INSERT --', 'b'); }, nor = () => { mode = 'n'; ta.inputMode = 'none'; ta.dataset.cmd = 1; ta.classList.remove('ins'); say(''); pre = ''; };
    const L = () => { const v = ta.value, p = ta.selectionStart, a = v.lastIndexOf('\n', p - 1) + 1; let b = v.indexOf('\n', p); if (b < 0) b = v.length; return { v, p, a, b }; }, set = p => { p = Math.max(0, Math.min(ta.value.length, p)); ta.setSelectionRange(p, p); };
    const vert = d => { const { v, p, a, b } = L(), col = p - a; if (d > 0) { if (b >= v.length) return; let e = v.indexOf('\n', b + 1); if (e < 0) e = v.length; set(Math.min(b + 1 + col, e)); } else { if (!a) return; const s = v.lastIndexOf('\n', a - 2) + 1; set(Math.min(s + col, a - 1)); } };
    const find = q => { const v = ta.value.toLowerCase(); let p = v.indexOf(q, ta.selectionStart + 1); if (p < 0) p = v.indexOf(q); if (p < 0) say(`E486: Pattern not found: ${q}`, 'e'); else { ta.focus(); ta.setSelectionRange(p, p); } }; let q = '';
    const run = c => {
      let m; const w = f => { let d = ta.value; if (d && !d.endsWith('\n')) d += '\n'; const n = f || name; if (!n) { say('E32: No file name', 'e'); return false; } const er = save(n, d); if (er) { say(`E212: Can't open file for writing (${er})`, 'e'); return false; } name = n; ta.value = base = d; say(`"${n}" ${d.split('\n').length - 1}L written`); return true; };
      if (/^(wq|x)!?$/.test(c)) { if (w()) quit(); } else if ((m = /^w!?(?:\s+(\S+))?$/.exec(c))) w(m[1]); else if (c === 'q!' || c === 'qa!') quit(); else if (c === 'q' || c === 'qa') { if (ta.value === base) quit(); else say('E37: No write since last change (add ! to override)', 'e'); }
      else if (/^\d+$/.test(c)) { const s = ta.value.split('\n').slice(0, +c - 1).join('\n').length; set(+c > 1 ? s + 1 : 0); } else if (c === 'set nu' || c === 'set number') say('line numbers are not shown in this simulator'); else if ((m = /^%s\/(.*?)\/(.*?)\/(g?)$/.exec(c))) { snap(); try { ta.value = ta.value.replace(new RegExp(m[1], m[3] ? 'gm' : 'm'), m[2]); } catch { say('E486: bad pattern', 'e'); } } else if (c) say(`E492: Not an editor command: ${c}`, 'e');
    };
    const cmd = s => { const i = el('input', { class: 'v-inp', 'aria-label': 'أمر vim' }); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); const c = i.value.trim(); say(''); ta.focus(); if (s === '/') { q = c.toLowerCase(); if (q) find(q); } else run(c); } else if (e.key === 'Escape' || (e.key === 'Backspace' && !i.value)) { e.preventDefault(); say(''); ta.focus(); } }; st.className = 'v-line'; st.replaceChildren(s, i); i.focus(); };
    ta.onkeydown = e => {
      if (mode === 'i') { if (e.key === 'Escape' || (e.ctrlKey && e.code === 'KeyC')) { e.preventDefault(); nor(); } else if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('\t', ta.selectionStart, ta.selectionEnd, 'end'); } return; }
      if (e.ctrlKey && e.code === 'KeyR') { e.preventDefault(); return; } if (e.ctrlKey && e.code === 'KeyC') { e.preventDefault(); return say('Type  :q!  and press <Enter> to abandon all changes and exit Vim'); } if (e.ctrlKey || e.metaKey || e.key === 'Shift') return;
      e.preventDefault(); const k = e.key, { v, p, a, b } = L(), k2 = pre + k; pre = '';
      const delL = () => { snap(); yank = v.slice(a, b) + '\n'; ta.setRangeText('', b < v.length ? a : Math.max(0, a - 1), Math.min(v.length, b + 1), 'start'); };
      const M = { i: ins, a: () => { set(Math.min(b, p + 1)); ins(); }, I: () => { set(a); ins(); }, A: () => { set(b); ins(); }, o: () => { ins(); ta.setRangeText('\n', b, b, 'end'); }, O: () => { ins(); ta.setRangeText('\n', a, a, 'start'); }, x: () => { snap(); if (p < b) ta.setRangeText('', p, p + 1, 'start'); }, dd: delL, yy: () => { yank = v.slice(a, b) + '\n'; say('1 line yanked'); }, p: () => { snap(); if (yank) { const at = Math.min(v.length, b + 1); ta.setRangeText(b >= v.length ? '\n' + yank.trimEnd() : yank, at, at, 'start'); } }, u: () => { const s = undo.pop(); if (s) { ta.value = s[0]; set(s[1]); } else say('Already at oldest change'); }, h: () => set(Math.max(a, p - 1)), l: () => set(Math.min(b, p + 1)), j: () => vert(1), k: () => vert(-1), ArrowLeft: () => set(Math.max(a, p - 1)), ArrowRight: () => set(Math.min(b, p + 1)), ArrowDown: () => vert(1), ArrowUp: () => vert(-1), Enter: () => vert(1), 0: () => set(a), $: () => set(b), Home: () => set(a), End: () => set(b), gg: () => set(0), G: () => set(v.length), w: () => { const m = /\W*\w*\W+(?=\w)/.exec(v.slice(p)); set(m ? p + m[0].length : v.length); }, ':': () => cmd(':'), '/': () => cmd('/'), n: () => q && find(q), Escape: () => say('') };
      if (M[k2]) M[k2](); else if (/^[dgy]$/.test(k)) pre = k;
    };
    this.fv = ta; this.over.replaceChildren(ta, st, this.foot([['i', 'Insert', ins], ['Esc', 'Normal', nor], [':wq', 'Save+quit', () => { nor(); run('wq'); }], [':q!', 'Quit no save', () => { nor(); run('q!'); }]]));
    set(0); say(name ? `"${name}" ${isNew ? '[New]' : ro ? '[readonly]' : text.split('\n').length - 1 + 'L'}` : 'VIM - type  :q  to exit');
  }
}
