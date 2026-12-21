/* ---------- أيقونات ---------- */
const G = (b, v = '0 0 48 48') => `<svg viewBox="${v}" aria-hidden="true">${b}</svg>`;
const page = (c, t) => `<path d="M11 4h18l9 9v29a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff"/><path d="M29 4l9 9h-7a2 2 0 0 1-2-2z" fill="#c9c3cc"/><path d="M9 32h29v10a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill="${c}"/><text x="23.500" y="41" text-anchor="middle" font-size="8.500" font-weight="700" fill="#fff" font-family="monospace">${t}</text>`;
const ICON = {
  dir: G('<path d="M4 12a3 3 0 0 1 3-3h11l4 5h19a3 3 0 0 1 3 3v3H4z" fill="#b5431a"/><path d="M4 18h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f0743e"/><path d="M4 18h40v3H4z" fill="#ff9a6b"/>'),
  disk: G('<rect x="7" y="10" width="34" height="28" rx="3" fill="#8d8593"/><rect x="7" y="28" width="34" height="10" rx="3" fill="#5f5766"/><circle cx="34" cy="33" r="2" fill="#7ee0a1"/>'),
  txt: G(page('#6b6473', 'TXT')), pdf: G(page('#c62828', 'PDF')), img: G('<rect x="5" y="8" width="38" height="32" rx="3" fill="#fff"/><rect x="8" y="11" width="32" height="26" fill="#8ec9e8"/><circle cx="31" cy="18" r="4" fill="#ffd257"/><path d="M8 37V30l10-9 9 9 5-4 8 7v4z" fill="#2f7d4f"/>'),
  doc: G(page('#2459b3', 'DOC')), xls: G(page('#17794a', 'XLS')), zip: G(page('#a86a00', 'ZIP')), sh: G(page('#300a24', 'SH')), html: G(page('#c4430f', 'WWW')), conf: G(page('#4b5563', 'CFG')), exe: G(page('#3a6ea5', 'EXE')),
  files: G('<rect width="48" height="48" rx="11" fill="#e95420"/><path d="M9 16a2 2 0 0 1 2-2h9l3 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill="#fff"/>'),
  terminal: G('<rect width="48" height="48" rx="11" fill="#2b2230"/><path d="M12 16l8 8-8 8M24 33h12" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  settings: G('<rect width="48" height="48" rx="11" fill="#5c5563"/><circle cx="24" cy="24" r="9" fill="none" stroke="#fff" stroke-width="5"/><g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M24 9v4M24 35v4M9 24h4M35 24h4M13.400 13.400l2.800 2.800M31.800 31.800l2.800 2.800M34.600 13.400l-2.800 2.800M16.200 31.800l-2.800 2.800"/></g>'),
  monitor: G('<rect width="48" height="48" rx="11" fill="#12655f"/><path d="M7 26h8l5-12 7 21 5-13 3 4h6" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'),
  software: G('<rect width="48" height="48" rx="11" fill="#b83a12"/><path d="M12 18h24l-2 19H14z" fill="#fff"/><path d="M18 21v-5a6 6 0 0 1 12 0v5" stroke="#fff" stroke-width="3" fill="none"/>'),
  firefox: G('<rect width="48" height="48" rx="11" fill="#20457a"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="3"/><path d="M11 24h26M24 11c-8 8-8 18 0 26M24 11c8 8 8 18 0 26" stroke="#fff" stroke-width="2.500" fill="none"/>'),
  editor: G('<rect width="48" height="48" rx="11" fill="#77216f"/><path d="M13 15h22M13 22h22M13 29h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M28 37l1-5 8-8 4 4-8 8z" fill="#ffb38a"/>'),
  app: G('<rect width="48" height="48" rx="11" fill="#77216f"/><rect x="13" y="13" width="22" height="22" rx="4" fill="#fff"/>'),
};
const extIcon = (k, n) => n.t === 'd' ? 'dir' : /\.(jpe?g|png|gif|webp)$/i.test(k) ? 'img' : /\.pdf$/i.test(k) ? 'pdf' : /\.docx?$/i.test(k) ? 'doc' : /\.xlsx?$/i.test(k) ? 'xls' : /\.(zip|gz|tar)$/i.test(k) ? 'zip' : /\.sh$/i.test(k) ? 'sh' : /\.html?$/i.test(k) ? 'html' : /\.(conf|ini|cfg)$/i.test(k) ? 'conf' : /\.exe$/i.test(k) ? 'exe' : 'txt';
const WALLS = ['linear-gradient(150deg,#e95420 0%,#a02a5b 45%,#3b0d2e 100%)', 'radial-gradient(120% 90% at 80% 10%,#ffb38a 0%,#e95420 30%,#77216f 70%,#2c001e 100%)', 'linear-gradient(180deg,#9fd3ee 0%,#5b9fc9 48%,#2d6a4f 49%,#1b4332 100%)', 'linear-gradient(200deg,#12655f,#0b2f3a)', 'linear-gradient(180deg,#ffd9a0 0%,#f08a5d 40%,#6a2c70 100%)', '#2b2230'];
const NAMES = { files: 'Files', terminal: 'Terminal', settings: 'Settings', monitor: 'System Monitor', software: 'Software', firefox: 'Firefox', editor: 'Text Editor', viewer: 'Image Viewer', app: 'Application' };
const sq = s => `'${String(s).replace(/'/g, `'\\''`)}'`;

class Desk {
  constructor(world, { onchange, wall = 0, setWall } = {}) {
    this.world = world; this.wins = []; this.z = 1; this.wall = wall; this.setWall = setWall; this.cb = onchange || (() => {});
    this.term = new Term(world, { onchange: () => this.changed(), gui: n => this.open(n === 'firefox' ? 'firefox' : 'app', n) }); this.sh = this.term.sh;
    this.g = new Shell(world, { cols: 80, print: s => { this.gb += s; }, clear() {}, sleep: async () => {}, prompt: async () => null, full: async () => {} }, 'laptop'); // عمليات الواجهة بصلاحيات student نفسها
    this.layer = el('div', { class: 'layer' }); this.clock = el('span', { class: 'clock' }); this.net = el('span', { class: 'net' });
    this.dock = el('div', { class: 'dock' }, ['files', 'terminal', 'firefox', 'software', 'settings', 'monitor'].map(a => el('button', { type: 'button', 'data-app': a, title: NAMES[a], 'aria-label': NAMES[a], onclick: () => this.toggle(a), html: ICON[a] })));
    this.root = el('div', { class: 'desk', dir: 'ltr' }, el('div', { class: 'bar' }, el('span', { class: 'act' }, 'Ubuntu'), this.clock, this.net), el('div', { class: 'body' }, this.dock, this.layer));
    this.root.style.setProperty('--wall', WALLS[wall]);
    new ResizeObserver(() => { this.sm = this.root.clientWidth < 720; this.root.classList.toggle('sm', this.sm); this.term.cw = 0; for (const w of this.wins) this.clamp(w); }).observe(this.root);
    this.tick(); this.timer = setInterval(() => this.tick(), 15000);
  }
  get m() { return this.world.hosts.laptop; }
  tick() { this.clock.textContent = new Date().toLocaleString('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); this.net.textContent = this.m.up ? 'Online' : 'Offline'; }
  changed() { for (const w of this.wins) if (!w.typing) w.render?.(); this.tick(); this.cb(); }
  ev(gui, s) { this.sh.log.push({ gui, s, host: 'laptop' }); this.cb(); }
  async do(cmd) { this.gb = ''; await this.g.submit(cmd); const t = this.gb.replace(/\x1b\[[\d;]*m/g, '').trim(); this.changed(); return this.g.code ? t || 'Operation failed' : ''; }
  dispose() { clearInterval(this.timer); clearInterval(this.term.tick); this.wins.forEach(w => clearInterval(w.timer)); }
  /* النوافذ */
  toggle(a) { const w = this.wins.find(w => w.app === a); if (w && !w.min && w.el.classList.contains('top')) { w.min = true; w.el.hidden = true; this.marks(); } else this.open(a); }
  marks() { for (const b of this.dock.children) b.classList.toggle('on', this.wins.some(w => w.app === b.dataset.app)); }
  front(w) { w.min = false; w.el.hidden = false; w.el.style.zIndex = ++this.z; this.wins.forEach(x => x.el.classList.toggle('top', x === w)); this.marks(); }
  clamp(w) { if (this.sm || w.max) return; const W = this.layer.clientWidth, H = this.layer.clientHeight; if (!W) return; const s = w.el.style; if (w.el.offsetWidth > W) s.width = W + 'px'; if (w.el.offsetHeight > H) s.height = H + 'px'; s.left = Math.max(0, Math.min(W - 120, parseFloat(s.left))) + 'px'; s.top = Math.max(0, Math.min(H - 40, parseFloat(s.top))) + 'px'; }
  open(app, arg) {
    let w = this.wins.find(w => w.app === app && (w.arg === arg || !['editor', 'viewer', 'app'].includes(app)));
    if (!w) {
      const body = el('div', { class: 'w-body' }), title = el('span', { class: 'w-t' }, NAMES[app]); const B = (c, t, f) => el('button', { type: 'button', class: c, 'aria-label': t, title: t, onclick: e => { e.stopPropagation(); f(); } });
      const bar = el('div', { class: 'w-bar' }, title, B('wm', 'Minimize', () => { w.min = true; w.el.hidden = true; this.marks(); }), B('wx', 'Maximize', () => { w.max = !w.max; w.el.classList.toggle('max', w.max); }), B('wc', 'Close', () => this.close(w)));
      const n = this.wins.length % 5; w = { app, arg, body, title, el: el('section', { class: 'win w-' + app, 'aria-label': NAMES[app] }, bar, body) };
      const big = app === 'terminal' || app === 'firefox' || app === 'files'; w.el.style.cssText = `left:${3 + n * 3}%;top:${3 + n * 5}%;width:${big ? 80 : 66}%;height:${big ? 78 : 72}%`;
      w.el.onpointerdown = () => this.front(w); bar.ondblclick = () => { w.max = !w.max; w.el.classList.toggle('max', w.max); };
      bar.onpointerdown = e => {
        if (e.target.tagName === 'BUTTON' || this.sm || w.max) return; this.front(w); const x = e.clientX - w.el.offsetLeft, y = e.clientY - w.el.offsetTop; bar.setPointerCapture(e.pointerId);
        bar.onpointermove = v => { w.el.style.left = v.clientX - x + 'px'; w.el.style.top = v.clientY - y + 'px'; this.clamp(w); }; bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; };
      };
      this.wins.push(w); this.layer.append(w.el); this['a_' + app](w, arg); w.render?.(); this.ev('open', app);
    }
    this.front(w); if (app === 'terminal') setTimeout(() => { this.term.scr.scrollTop = 1e6; if (matchMedia('(pointer:fine)').matches) this.term.focus(); }); return w;
  }
  close(w) { clearInterval(w.timer); w.el.remove(); this.wins = this.wins.filter(x => x !== w); this.marks(); }
  /* الطرفية */
  a_terminal(w) { w.body.append(this.term.root); }
  /* الملفات */
  a_files(w) {
    const H = '/home/student'; Object.assign(w, { cwd: H, hist: [], hidden: false, sel: null });
    const nav = (p, back) => { try { new FS(this.m).list(p, 'student'); } catch (e) { w.msg = `${p}: ${e.message}`; return w.render(); } if (!back && p !== w.cwd) w.hist.push(w.cwd); w.cwd = p; w.sel = null; w.msg = ''; w.form = null; w.render(); this.ev('files.cd', p); };
    const act = async c => { w.form = null; w.sel = null; w.msg = await this.do(c); w.render(); };
    const full = k => norm(k, w.cwd); const TR = H + '/.local/share/Trash/files';
    const ask = (label, val, ok) => { w.form = { label, val, ok }; w.render(); };
    const openIt = (k, n) => {
      if (n.t === 'l') n = new FS(this.m).peek(full(k)) || n; if (n.t === 'd') return nav(norm(full(k)));
      const i = extIcon(k, n); if (i === 'img') this.open('viewer', full(k)); else if (i === 'html') { this.open('editor', full(k)); } else if (i === 'exe') { w.msg = 'Windows programs (.exe) do not run on Linux directly. Look for the app in Software.'; w.render(); } else if (['pdf', 'doc', 'xls', 'zip'].includes(i) || n.ar) { w.msg = i === 'zip' || n.ar ? 'This is an archive. Extract it from the terminal with tar or unzip.' : i === 'pdf' ? 'Document preview is not part of this simulator.' : this.m.pkgs.libreoffice ? 'LibreOffice would open this document.' : 'No app can open this file. Install LibreOffice from Software.'; w.render(); } else this.open('editor', full(k));
    };
    w.render = () => {
      w.typing = !!w.form; if (w.form && w.body.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      const fs = new FS(this.m); let c = {}; try { c = fs.list(w.cwd, 'student'); } catch (e) { if (w.cwd !== H) { w.cwd = H; return w.render(); } }
      if (w.sel && !c[w.sel]) w.sel = null; w.title.textContent = w.cwd === H ? 'Home' : w.cwd === TR ? 'Trash' : baseOf(w.cwd) || 'Computer';
      const disks = Object.keys(fs.peek('/media/student')?.c || {}), S = [['Home', H], ...['Documents', 'Downloads', 'Pictures', 'Music', 'Videos'].filter(d => fs.peek(`${H}/${d}`)).map(d => [d, `${H}/${d}`]), ['Trash', TR], ...disks.map(d => [d, `/media/student/${d}`]), ['Computer', '/']];
      const side = el('nav', { class: 'f-side' }, S.map(([t, p]) => el('button', { type: 'button', class: w.cwd === p ? 'on' : '', onclick: async () => { if (p === TR && !fs.peek(TR)) await this.do(`mkdir -p ${TR}`); nav(p); } }, el('i', { html: ICON[disks.includes(t) || t === 'Computer' ? 'disk' : 'dir'] }), t)));
      const b = (t, f, dis) => el('button', { type: 'button', disabled: !!dis, onclick: f }, t);
      const tool = el('div', { class: 'f-tool' }, b('← Back', () => nav(w.hist.pop(), true), !w.hist.length), b('↑ Up', () => nav(dirOf(w.cwd)), w.cwd === '/'), b('New Folder', () => ask('Folder name', '', v => act(`mkdir ${sq(full(v))}`))), b('New File', () => ask('File name', '', v => act(`touch ${sq(full(v))}`))), el('button', { type: 'button', class: w.hidden ? 'on' : '', 'aria-pressed': String(w.hidden), onclick: () => { w.hidden = !w.hidden; w.render(); this.ev('files.hidden', w.hidden ? 'on' : 'off'); } }, 'Show hidden'), w.clip && b(`Paste “${baseOf(w.clip.p)}”`, () => { const k = w.clip; if (k.cut) w.clip = null; act(`${k.cut ? 'mv' : 'cp -r'} ${sq(k.p)} ${sq(w.cwd + '/')}`); }), w.cwd === TR && Object.keys(c).length > 0 && b('Empty Trash', () => act(`rm -rf ${sq(TR)} && mkdir -p ${sq(TR)}`)));
      const keys = Object.keys(c).filter(k => w.hidden || k[0] !== '.').sort((a, z) => (c[z].t === 'd') - (c[a].t === 'd') || a.localeCompare(z));
      const grid = el('div', { class: 'f-grid', onclick: e => { if (e.target === grid && w.sel) { w.sel = null; w.render(); } } }, keys.map(k => el('button', { type: 'button', class: 'f-i' + (w.sel === k ? ' on' : ''), onclick: () => { if (w.sel === k) openIt(k, c[k]); else { w.sel = k; w.msg = ''; w.render(); } } }, el('i', { html: ICON[extIcon(k, c[k])] }), el('span', {}, k))), !keys.length && el('p', { class: 'f-empty' }, 'Folder is Empty'));
      const n = w.sel && c[w.sel], foot = w.form ? el('form', { class: 'f-form', onsubmit: e => { e.preventDefault(); const v = i.value.trim(); if (v && !v.includes('/')) { const f = w.form.ok; document.activeElement.blur(); f(v); } } }, el('label', {}, w.form.label + ' ', null)) : n ? el('div', { class: 'f-tool sel' }, el('b', {}, w.sel), b('Open', () => openIt(w.sel, n)), b('Rename', () => { const k = w.sel; ask('New name', k, v => act(`mv ${sq(full(k))} ${sq(full(v))}`)); }), b('Copy', () => { w.clip = { p: full(w.sel) }; w.render(); }), b('Cut', () => { w.clip = { p: full(w.sel), cut: 1 }; w.render(); }), b('Move to Trash', () => act(w.cwd === TR ? `rm -r ${sq(full(w.sel))}` : `mkdir -p ${sq(TR)} && mv ${sq(full(w.sel))} ${sq(TR)}`)), b('Properties', () => { w.msg = `${modeStr(n)}   owner: ${n.o}   group: ${n.g}   size: ${n.t === 'd' ? human(fs.du(n)) : human(nodeSize(n))}   modified: ${new Date(n.mt).toLocaleString('en-GB')}`; w.render(); })) : null;
      let i; if (w.form) { i = el('input', { value: w.form.val, id: 'f-name', 'aria-label': w.form.label, autocomplete: 'off', autocapitalize: 'off' }); foot.append(i, el('button', { type: 'submit' }, 'OK'), b('Cancel', () => { document.activeElement.blur(); w.form = null; w.render(); })); setTimeout(() => { i.focus(); i.select(); }); }
      const old = $('.f-grid', w.body)?.scrollTop || 0; w.body.replaceChildren(el('div', { class: 'files' }, side, el('div', { class: 'f-main' }, tool, el('div', { class: 'f-path' }, w.cwd), grid, w.msg && el('div', { class: 'f-msg' }, w.msg), foot))); grid.scrollTop = old;
    };
  }
  a_viewer(w, p) { w.title.textContent = baseOf(p); w.body.append(el('div', { class: 'viewer', html: ICON.img })); }
  a_app(w, p) { const n = { vlc: 'VLC media player', gimp: 'GIMP', libreoffice: 'LibreOffice' }[p] || p; w.title.textContent = n; w.body.append(el('div', { class: 'about' }, el('i', { html: ICON.app }), el('h3', {}, n), el('p', {}, 'Installed and launched. The real application window is not part of this simulator.'))); }
  a_editor(w, p) {
    w.title.textContent = baseOf(p); w.typing = true; let t = '', err = ''; try { t = new FS(this.m).read(p, 'student'); } catch (e) { err = e.message; }
    const ta = el('textarea', { spellcheck: false, 'aria-label': baseOf(p) }), msg = el('span', {}, err); ta.value = t; ta.disabled = !!err;
    const save = () => { try { new FS(this.m).write(p, ta.value, 'student'); msg.textContent = 'Saved'; this.changed(); } catch (e) { msg.textContent = `Could not save: ${e.message}`; } };
    ta.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); save(); } }; ta.oninput = () => { msg.textContent = 'Not saved'; };
    w.body.append(el('div', { class: 'ed' }, el('div', { class: 'f-tool' }, el('button', { type: 'button', onclick: save }, 'Save'), msg), ta));
  }
  /* الإعدادات */
  a_settings(w) {
    w.tab = 'Background'; const T = ['Background', 'Network', 'Keyboard', 'Users', 'About'];
    w.render = () => {
      const m = this.m; let c;
      if (w.tab === 'Background') c = el('div', { class: 'walls' }, WALLS.map((b, i) => el('button', { type: 'button', 'aria-label': `Wallpaper ${i + 1}`, 'aria-pressed': String(i === this.wall), style: `background:${b}`, onclick: () => { this.wall = i; this.root.style.setProperty('--wall', b); this.setWall?.(i); w.render(); this.ev('settings.wallpaper', String(i + 1)); } })));
      else if (w.tab === 'Network') c = [el('label', { class: 'sw' }, el('input', { type: 'checkbox', id: 's-net', checked: m.up, onchange: e => { m.up = e.target.checked; this.changed(); } }), 'Wired connection'), el('dl', {}, ...[['IPv4 address', m.up ? m.ip : 'Not connected'], ['Default route', m.up ? '192.168.1.1' : '-'], ['DNS', (new FS(m).peek('/etc/resolv.conf')?.d || '').replace(/nameserver\s+/g, '').trim() || '-']].flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)]))];
      else if (w.tab === 'Keyboard') { m.kb ||= ['English (US)']; c = [el('p', {}, 'Input sources'), el('ul', {}, m.kb.map(k => el('li', {}, k))), m.kb.length < 2 ? el('button', { type: 'button', class: 'pbtn', onclick: () => { m.kb.push('Arabic'); w.render(); this.ev('settings.keyboard', 'Arabic'); } }, 'Add Arabic') : el('p', {}, 'Switch between them with Super + Space')]; }
      else if (w.tab === 'Users') c = el('ul', {}, Object.entries(m.users).filter(([, u]) => u.uid >= 1000 && u.uid < 60000).map(([k, u]) => el('li', {}, `${k}  (uid ${u.uid})${m.groups.sudo.mem.includes(k) ? '  Administrator' : ''}${u.locked ? '  Locked' : ''}`)));
      else { const d = diskUse(m); c = el('dl', {}, ...[['Device name', m.name], ['OS', 'Ubuntu 24.04 LTS (simulated)'], ['Memory', (m.ram / 1000).toFixed(1) + ' GiB'], ['Disk', `${human(d.used)} of ${human(d.size)} used`]].flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])); }
      w.body.replaceChildren(el('div', { class: 'files' }, el('nav', { class: 'f-side' }, T.map(t => el('button', { type: 'button', class: w.tab === t ? 'on' : '', onclick: () => { w.tab = t; w.render(); } }, t))), el('div', { class: 'pane' }, el('h3', {}, w.tab), c)));
    };
  }
  a_monitor(w) {
    w.render = () => {
      const m = this.m, M = mem(m), d = diskUse(m), cpu = Math.min(100, m.procs.reduce((s, p) => s + p.cpu, 0) / 2), bar = (t, v, s) => el('div', { class: 'meter' }, el('span', {}, t), el('i', {}, el('b', { style: `width:${v}%` })), el('span', {}, s));
      const P = m.procs.slice().sort((a, b) => b.cpu - a.cpu).slice(0, 25), top = $('.pane', w.body)?.scrollTop || 0;
      w.body.replaceChildren(el('div', { class: 'pane' }, bar('CPU', cpu, cpu.toFixed(0) + '%'), bar('Memory', M.u / M.t * 100, `${(M.u / 1000).toFixed(1)} / ${(M.t / 1000).toFixed(1)} GiB`), bar('Disk', d.pct, d.pct + '%'), w.msg && el('div', { class: 'f-msg' }, w.msg), el('table', {}, el('thead', {}, el('tr', {}, ['Process', 'User', 'PID', '% CPU', ''].map(t => el('th', {}, t)))), el('tbody', {}, P.map(p => el('tr', {}, el('td', {}, p.cmd.split(' ')[0].split('/').pop()), el('td', {}, p.user), el('td', {}, String(p.pid)), el('td', {}, p.cpu.toFixed(1)), el('td', {}, el('button', { type: 'button', onclick: async () => { w.msg = await this.do(`kill ${p.pid}`); w.render(); } }, 'End')))))))); $('.pane', w.body).scrollTop = top;
    }; w.timer = setInterval(() => { if (!w.el.hidden && w.el.isConnected) w.render(); }, 4000);
  }
  a_software(w) {
    const L = ['libreoffice', 'gimp', 'vlc', 'firefox', 'htop', 'git', 'tree', 'ncdu', 'neofetch', 'cowsay', 'nginx'].filter(k => PKGS[k]); w.ask = null;
    w.render = () => {
      if (w.ask) { w.typing = true; if (w.body.contains(document.activeElement) && document.activeElement.type === 'password') return; const i = el('input', { type: 'password', id: 'sw-pw', autocomplete: 'off', 'aria-label': 'Password' }), ms = el('p', { class: 'f-msg', hidden: true }, 'Wrong password. In this simulator it is: linux'); const end = () => { document.activeElement?.blur(); w.ask = null; w.typing = false; w.render(); }; setTimeout(() => i.focus()); return w.body.replaceChildren(el('form', { class: 'about', onsubmit: e => { e.preventDefault(); if (i.value !== this.m.users.student.pw) { ms.hidden = false; i.value = ''; return; } const [k, on] = w.ask; if (on) removePkg(this.m, k); else installPkg(this.m, k); end(); this.changed(); } }, el('h3', {}, 'Authentication required'), el('p', {}, `Password for student to ${w.ask[1] ? 'remove' : 'install'} ${w.ask[0]}`), i, ms, el('div', { class: 'f-tool' }, el('button', { type: 'submit' }, 'Authenticate'), el('button', { type: 'button', onclick: end }, 'Cancel')))); }
      const old = $('.pane', w.body)?.scrollTop || 0;
      w.body.replaceChildren(el('div', { class: 'pane sw-l' }, L.map(k => { const on = this.m.pkgs[k]; return el('div', { class: 'app' }, el('i', { html: ICON[k === 'firefox' ? 'firefox' : 'app'] }), el('div', {}, el('b', {}, k), el('small', { dir: 'rtl' }, PKGS[k].ar)), el('button', { type: 'button', class: on ? '' : 'pbtn', onclick: () => { w.ask = [k, on]; w.render(); } }, on ? 'Remove' : 'Install')); }))); $('.pane', w.body).scrollTop = old;
    };
  }
  a_firefox(w) {
    w.typing = true; const u = el('input', { value: 'http://localhost', id: 'ff-url', 'aria-label': 'Address', autocapitalize: 'off', spellcheck: false }), fr = el('iframe', { sandbox: '', title: 'page' });
    const show = h => { fr.srcdoc = `<style>body{font:16px/1.5 sans-serif;margin:24px;color:#222;background:#fff}</style>${h}`; };
    const go = () => { let r; try { r = httpGet({ sh: this.g }, u.value.trim()); } catch (e) { r = { err: e.message }; } show(r.err ? `<h2>${r.e === 6 ? 'Hmm. We’re having trouble finding that site.' : 'Unable to connect'}</h2><p>${esc(r.err)}</p>` : r.type === 'text/html' || !r.type ? r.body : `<pre>${esc(r.body)}</pre>`); };
    show('<h2>Firefox</h2><p>Type an address such as http://localhost or http://web01 and press Go. This browser reaches only the simulated machines.</p>');
    w.body.append(el('div', { class: 'ed' }, el('form', { class: 'f-tool', onsubmit: e => { e.preventDefault(); go(); } }, u, el('button', { type: 'submit' }, 'Go')), fr));
  }
}
