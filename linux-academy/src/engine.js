/* نظام الملفات + مفسّر Bash مصغّر */
const clone = o => JSON.parse(JSON.stringify(o));
class ShErr extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
class Interrupt extends Error {}
class Incomplete extends Error {}
class ExitSig extends Error { constructor(c) { super('exit'); this.code = c; } }
class LoopSig extends Error { constructor(k) { super(k); this.k = k; } }

const norm = (p, cwd = '/') => {
  if (p[0] !== '/') p = cwd + '/' + p;
  const o = [];
  for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') o.pop(); else o.push(s); }
  return '/' + o.join('/');
};
const dirOf = p => p.replace(/\/[^/]*$/, '') || '/';
const baseOf = p => p.replace(/\/+$/, '').split('/').pop() || '/';
const utf8 = s => new TextEncoder().encode(s).length;
const nodeSize = n => n.t === 'd' ? 4096 : n.t === 'l' ? n.to.length : n.sz ?? utf8(n.d || '');
const E = { no: 'No such file or directory', perm: 'Permission denied', isdir: 'Is a directory', notdir: 'Not a directory', exist: 'File exists', full: 'No space left on device', op: 'Operation not permitted' };

/* كل عمليات الملفات تمر من هنا، والصلاحيات تُفحص فعلياً */
class FS {
  constructor(m) { this.m = m; }
  groupsOf(u) {
    const U = this.m.users[u]; if (!U) return [];
    return Object.entries(this.m.groups).filter(([, g]) => g.gid === U.gid || g.mem.includes(u)).map(([n]) => n);
  }
  can(n, u, bit) {
    if (u === 'root') return bit !== 1 || n.t === 'd' || !!(n.m & 0o111);
    const s = n.o === u ? 6 : this.groupsOf(u).includes(n.g) ? 3 : 0;
    return !!((n.m >> s) & bit);
  }
  walk(path, u, follow = true, depth = 0) {
    if (depth > 12) throw new ShErr('Too many levels of symbolic links');
    const parts = path.split('/').filter(Boolean);
    let node = this.m.root, parent = null, cur = '';
    for (let i = 0; i < parts.length; i++) {
      if (node.t !== 'd') throw new ShErr(E.notdir);
      if (!this.can(node, u, 1)) throw new ShErr(E.perm);
      const nm = parts[i], last = i === parts.length - 1;
      parent = node; const next = Object.hasOwn(node.c, nm) ? node.c[nm] : undefined;
      if (!next) { if (last) return { node: undefined, parent, name: nm, path: cur + '/' + nm }; throw new ShErr(E.no); }
      if (next.t === 'l' && (!last || follow)) {
        const rest = parts.slice(i + 1).join('/');
        return this.walk(norm(next.to + (rest ? '/' + rest : ''), cur || '/'), u, follow, depth + 1);
      }
      cur += '/' + nm; node = next;
    }
    return { node, parent, name: parts[parts.length - 1], path: cur || '/' };
  }
  get(p, u = 'root', follow = true) { const r = this.walk(p, u, follow); if (!r.node) throw new ShErr(E.no); return r.node; }
  peek(p, follow = true) { try { return this.walk(p, 'root', follow).node; } catch { return undefined; } }
  read(p, u = 'root') {
    const n = this.get(p, u);
    if (n.t === 'd') throw new ShErr(E.isdir);
    if (!this.can(n, u, 4)) throw new ShErr(E.perm);
    return n.d || '';
  }
  list(p, u = 'root') { const n = this.get(p, u); if (n.t !== 'd') throw new ShErr(E.notdir); if (!this.can(n, u, 4)) throw new ShErr(E.perm); return n.c; }
  mk(t, u, m) { const U = this.m.users[u] || { gid: 0 }; const g = Object.keys(this.m.groups).find(k => this.m.groups[k].gid === U.gid) || u; return { t, m, o: u, g, mt: Date.now() }; }
  full() { return diskUse(this.m).pct >= 100; }
  write(p, data, u = 'root', { append = false, umask = 0o022 } = {}) {
    const r = this.walk(p, u);
    if (r.node) {
      if (r.node.t === 'd') throw new ShErr(E.isdir);
      if (!this.can(r.node, u, 2)) throw new ShErr(E.perm);
      if (r.node.t === 'c') return r.node;
      if (data && this.full()) throw new ShErr(E.full);
      if (r.node.sz !== undefined && !append) delete r.node.sz;
      if (!append) { delete r.node.ar; delete r.node.gz; }
      r.node.d = append ? (r.node.d || '') + data : data; r.node.mt = Date.now(); return r.node;
    }
    if (!this.can(r.parent, u, 2)) throw new ShErr(E.perm);
    if (this.full()) throw new ShErr(E.full);
    const n = this.mk('f', u, 0o666 & ~umask); n.d = data; r.parent.c[r.name] = n; r.parent.mt = Date.now(); return n;
  }
  mkdir(p, u = 'root', umask = 0o022) {
    const r = this.walk(p, u);
    if (r.node) throw new ShErr(E.exist);
    if (!this.can(r.parent, u, 2)) throw new ShErr(E.perm);
    if (this.full()) throw new ShErr(E.full);
    const n = this.mk('d', u, 0o777 & ~umask); n.c = {}; r.parent.c[r.name] = n; return n;
  }
  canUnlink(r, u) {
    if (!r.parent || !this.can(r.parent, u, 2) || !this.can(r.parent, u, 1)) return false;
    return !((r.parent.m & 0o1000) && u !== 'root' && r.node.o !== u && r.parent.o !== u);
  }
  rm(p, u = 'root') {
    const r = this.walk(p, u, false); if (!r.node) throw new ShErr(E.no);
    if (!this.canUnlink(r, u)) throw new ShErr(E.perm);
    if (r.node.t === 'd' && u !== 'root' && Object.keys(r.node.c).length && !this.can(r.node, u, 2)) throw new ShErr(E.perm);
    delete r.parent.c[r.name]; r.parent.mt = Date.now();
  }
  put(p, node, u = 'root') { // يضع عقدة جاهزة في مسار
    const r = this.walk(p, u, false);
    if (!this.can(r.parent, u, 2)) throw new ShErr(E.perm);
    r.parent.c[r.name] = node; r.parent.mt = Date.now();
  }
  copyNode(n, u, keep) {
    if (n.t !== 'l' && !this.can(n, u, 4)) throw new ShErr(E.perm);
    const c = { ...n }; delete c.z;
    if (!keep) { const f = this.mk(n.t, u, n.m & 0o777); c.o = f.o; c.g = f.g; c.mt = f.mt; }
    if (n.t === 'd') { c.c = {}; for (const k in n.c) c.c[k] = this.copyNode(n.c[k], u, keep); }
    return c;
  }
  du(n) { let s = Math.ceil(nodeSize(n) / 4096) * 4096; if (n.t === 'd') for (const k in n.c) s += this.du(n.c[k]); return s; }
}
const diskUse = m => {
  const used = m.disk.base + new FS(m).du(m.root), size = m.disk.size;
  return { size, used: Math.min(used, size), avail: Math.max(0, size - used), pct: Math.min(100, Math.ceil(used / size * 100)) };
};

/* ---------- المحلل اللغوي ---------- */
const OPS = ['&>>', '2>&1', '1>&2', '>&2', '2>>', '<<<', '&&', '||', '>>', '<<', '2>', '1>', '&>', ';;', '|', ';', '&', '>', '<', '(', ')', '\n'];
function matchParen(s, i, open = '(', close = ')') { // i على القوس المفتوح
  let d = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') { i++; continue; }
    if (c === "'") { i = s.indexOf("'", i + 1); if (i < 0) throw new Incomplete(); continue; }
    if (c === open) d++;
    else if (c === close && --d === 0) return i;
  }
  throw new Incomplete();
}
function lex(s) {
  const T = []; let i = 0; const heredocs = [];
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '\\' && s[i + 1] === '\n') { i += 2; continue; }
    if (c === '#') { while (i < s.length && s[i] !== '\n') i++; continue; }
    const op = OPS.find(o => s.startsWith(o, i));
    if (op) {
      i += op.length;
      if (op === '\n' && heredocs.length) {
        for (const h of heredocs) {
          const L = []; let done = false;
          while (i < s.length) {
            let e = s.indexOf('\n', i); if (e < 0) e = s.length;
            const ln = s.slice(i, e); i = e + 1;
            if (ln === h.tag) { done = true; break; } L.push(ln);
          }
          if (!done) throw new Incomplete();
          h.tok.body = L.map(x => x + '\n').join('');
        }
        heredocs.length = 0;
      }
      T.push({ op });
      if (op === '<<') {
        while (s[i] === ' ' || s[i] === '-') i++;
        const m = /^(['"]?)([\w]+)\1/.exec(s.slice(i)); if (!m) throw new ShErr("bash: syntax error near unexpected token `newline'", 2);
        i += m[0].length; const tok = { w: m[2], here: true, raw: !!m[1] }; T.push(tok); heredocs.push({ tag: m[2], tok });
      }
      continue;
    }
    let w = '';
    while (i < s.length) {
      const d = s[i];
      if (/[\s;|&<>()]/.test(d)) break;
      if (d === '\\') { if (i + 1 >= s.length) throw new Incomplete(); w += d + s[i + 1]; i += 2; continue; }
      if (d === "'") { const e = s.indexOf("'", i + 1); if (e < 0) throw new Incomplete(); w += s.slice(i, e + 1); i = e + 1; continue; }
      if (d === '"') {
        let j = i + 1;
        for (; ; j++) {
          if (j >= s.length) throw new Incomplete();
          if (s[j] === '\\') { j++; continue; }
          if (s[j] === '"') break;
          if (s[j] === '$' && s[j + 1] === '(') j = matchParen(s, j + 1);
        }
        w += s.slice(i, j + 1); i = j + 1; continue;
      }
      if (d === '`') { const e = s.indexOf('`', i + 1); if (e < 0) throw new Incomplete(); w += '$(' + s.slice(i + 1, e) + ')'; i = e + 1; continue; }
      if (d === '$' && s[i + 1] === '(') { const e = matchParen(s, i + 1); w += s.slice(i, e + 1); i = e + 1; continue; }
      if (d === '$' && s[i + 1] === '{') { const e = s.indexOf('}', i); if (e < 0) throw new Incomplete(); w += s.slice(i, e + 1); i = e + 1; continue; }
      w += d; i++;
    }
    T.push({ w });
  }
  if (heredocs.length) throw new Incomplete();
  return T;
}
const RESERVED = ['then', 'fi', 'else', 'elif', 'do', 'done', 'esac', '}'];
function parse(src) {
  const T = lex(src); let i = 0;
  const pk = () => T[i], isOp = o => T[i] && T[i].op === o, isW = w => T[i] && T[i].w === w && !T[i].here;
  const nl = () => { while (isOp('\n')) i++; };
  const bad = () => { if (!T[i]) throw new Incomplete(); throw new ShErr(`bash: syntax error near unexpected token \`${T[i].op === '\n' ? 'newline' : T[i].op || T[i].w}'`, 2); };
  const need = w => { nl(); if (!isW(w)) bad(); i++; };
  function list(ends = []) {
    const L = [];
    for (; ;) {
      while (isOp('\n') || (L.length && isOp(';'))) i++;
      if (!pk() || (pk().op === ')' || pk().op === ';;') || (pk().w && ends.includes(pk().w))) break;
      if (pk().w && RESERVED.includes(pk().w)) bad();
      const n = andor();
      if (isOp('&')) { i++; L.push({ k: 'bg', n }); } else L.push(n);
      if (pk() && !['\n', ';', ')', ';;'].includes(pk().op) && L[L.length - 1].k !== 'bg') bad();
    }
    if (ends.length && !pk()) throw new Incomplete();
    return { k: 'list', L };
  }
  function andor() {
    let a = pipe();
    while (isOp('&&') || isOp('||')) { const o = T[i++].op; nl(); if (!pk()) throw new Incomplete(); a = { k: o, a, b: pipe() }; }
    return a;
  }
  function pipe() {
    let neg = false; if (isW('!')) { i++; neg = true; }
    const P = [cmd()];
    while (isOp('|')) { i++; nl(); if (!pk()) throw new Incomplete(); P.push(cmd()); }
    const n = P.length > 1 ? { k: 'pipe', P } : P[0];
    return neg ? { k: 'not', n } : n;
  }
  function redirs() {
    const R = [];
    while (pk() && pk().op && /[<>]/.test(pk().op)) {
      const o = T[i++].op;
      if (['2>&1', '1>&2', '>&2'].includes(o)) { R.push({ o }); continue; }
      if (!pk() || pk().op) { if (!pk()) throw new ShErr("bash: syntax error near unexpected token `newline'", 2); bad(); }
      R.push({ o, t: T[i++] });
    }
    return R;
  }
  function cmd() {
    const t = pk(); if (!t || (t.op && t.op !== '(' && !/[<>]/.test(t.op))) bad();
    let n;
    if (isOp('(')) { i++; const b = list(); if (!isOp(')')) bad(); i++; n = { k: 'sub', b }; }
    else if (isW('{')) { i++; const b = list(['}']); need('}'); n = b; }
    else if (isW('if')) {
      i++; const C = []; let c = list(['then']); need('then'); let els = null;
      for (; ;) {
        const b = list(['fi', 'else', 'elif']); C.push([c, b]);
        if (isW('elif')) { i++; c = list(['then']); need('then'); continue; }
        if (isW('else')) { i++; els = list(['fi']); }
        need('fi'); break;
      }
      n = { k: 'if', C, els };
    } else if (isW('while') || isW('until')) {
      const u = T[i++].w === 'until'; const c = list(['do']); need('do'); const b = list(['done']); need('done'); n = { k: 'while', c, b, u };
    } else if (isW('for')) {
      i++; if (!pk() || pk().op) bad(); const v = T[i++].w; let W = null; nl();
      if (isW('in')) { i++; W = []; while (pk() && !pk().op) W.push(T[i++].w); }
      if (isOp(';')) i++; need('do'); const b = list(['done']); need('done'); n = { k: 'for', v, W, b };
    } else if (isW('case')) {
      i++; const w = T[i++].w; need('in'); const C = []; nl();
      while (!isW('esac')) {
        if (!pk()) throw new Incomplete();
        if (isOp('(')) i++;
        const pats = [T[i++].w]; while (isOp('|')) { i++; pats.push(T[i++].w); }
        if (!isOp(')')) bad(); i++;
        const b = list(['esac']); C.push([pats, b]); if (isOp(';;')) i++; nl();
      }
      i++; n = { k: 'case', w, C };
    } else if (t.w && T[i + 1]?.op === '(' && T[i + 2]?.op === ')') {
      i += 3; nl(); return { k: 'fn', name: t.w, b: cmd() };
    } else {
      const W = [], R = [];
      for (; ;) { const r = redirs(); R.push(...r); if (pk() && !pk().op) { W.push(T[i++].w); continue; } if (!r.length) break; }
      return { k: 'cmd', W, R };
    }
    const R = redirs(); return R.length ? { k: 'red', n, R } : n;
  }
  const r = list(); if (pk()) bad(); return r;
}

/* ---------- التوسعة ---------- */
function braces(w) {
  let q = null;
  for (let i = 0; i < w.length; i++) {
    const c = w[i];
    if (c === '\\') { i++; continue; }
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '$') { if (w[i + 1] === '{') i = w.indexOf('}', i); else if (w[i + 1] === '(') i = matchParen(w, i + 1); continue; }
    if (c === '{') {
      let e; try { e = matchParen(w, i, '{', '}'); } catch { return [w]; }
      const inner = w.slice(i + 1, e); let items;
      const m = /^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])$/.exec(inner);
      if (m) {
        const num = /\d/.test(m[1]), a = num ? +m[1] : m[1].charCodeAt(0), b = num ? +m[2] : m[2].charCodeAt(0);
        const pad = num && /^0\d/.test(m[1]) ? m[1].length : 0;
        if (Math.abs(b - a) > 2000) return [w];
        items = []; for (let k = a; a <= b ? k <= b : k >= b; k += a <= b ? 1 : -1) items.push(num ? String(k).padStart(pad, '0') : String.fromCharCode(k));
      } else {
        items = []; let d = 0, cur = '';
        for (const ch of inner) { if (ch === '{') d++; if (ch === '}') d--; if (ch === ',' && !d) { items.push(cur); cur = ''; } else cur += ch; }
        items.push(cur); if (items.length < 2) continue;
      }
      const out = []; for (const it of items) for (const x of braces(w.slice(0, i) + it + w.slice(e + 1))) out.push(x);
      return out;
    }
  }
  return [w];
}
const Q = '\u0001';
const globRe = (p, flags = '') => {
  let r = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === Q || c === '\\') { i++; r += (p[i] || '').replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); }
    else if (c === '*') r += '[^/]*'; else if (c === '?') r += '[^/]';
    else if (c === '[') { const e = p.indexOf(']', i + 2); if (e < 0) r += '\\['; else { r += '[' + p.slice(i + 1, e).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']'; i = e; } }
    else r += c.replace(/[.+^${}()|\]\\]/g, '\\$&');
  }
  return new RegExp('^' + r + '$', flags);
};
const unQ = s => s.replaceAll(Q, '');

class Shell {
  constructor(world, io, host = 'laptop', user = 'student') {
    this.world = world; this.io = io; this.frames = []; this.log = []; this.hist = []; this.fns = {}; this.code = 0;
    this.sudoOk = {}; this.oldpwd = null; this.jobs = [];
    this.aliases = { ll: 'ls -alF', la: 'ls -A', l: 'ls -CF' };
    this.push(host, user, 'login');
  }
  push(host, user, kind, cwd) {
    const m = this.world.hosts[host], h = m.users[user].home;
    const c = cwd || (new FS(m).peek(h) ? h : '/');
    this.frames.push({ host, user, kind, cwd: c, umask: 0o022, pos: [], vars: { HOME: h, USER: user, LOGNAME: user, SHELL: '/bin/bash', PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', LANG: 'en_US.UTF-8', TERM: 'xterm-256color', HOSTNAME: host }, exported: new Set(['HOME', 'USER', 'LOGNAME', 'SHELL', 'PATH', 'LANG', 'TERM']) });
  }
  get f() { return this.frames[this.frames.length - 1]; }
  get m() { return this.world.hosts[this.f.host]; }
  get fs() { return new FS(this.m); }
  get user() { return this.f.user; }
  path(p) { return norm(p, this.f.cwd); }
  prompt() {
    const { user, host, cwd, vars } = this.f, h = vars.HOME, rh = this.m.distro === 'rocky';
    const d = cwd === h ? '~' : cwd.startsWith(h + '/') ? '~' + cwd.slice(h.length) : cwd, s = user === 'root' ? '#' : '$';
    return rh ? `[${user}@${host} ${d === '~' ? '~' : baseOf(cwd)}]${s} ` : `\x1b[1;32m${user}@${host}\x1b[0m:\x1b[1;34m${d}\x1b[0m${s} `;
  }
  getVar(n) {
    const f = this.f;
    if (n === '?') return String(this.code); if (n === '$') return '2140'; if (n === '#') return String(f.pos.length);
    if (n === '@' || n === '*') return f.pos.join(' '); if (n === '0') return f.arg0 || 'bash'; if (n === '!') return String(this.lastBg || '');
    if (/^\d+$/.test(n)) return f.pos[n - 1]; if (n === 'PWD') return f.cwd; if (n === 'RANDOM') return String(Math.floor(Math.random() * 32768));
    return Object.hasOwn(f.vars, n) ? f.vars[n] : undefined;
  }
  arith(e) {
    e = e.replace(/\$?\{?([A-Za-z_]\w*)\}?/g, (_, v) => { const x = this.getVar(v); return x ? `(${x})` : '0'; }).replace(/\$(\d|#|\?)/g, (_, v) => this.getVar(v) || '0');
    if (!/^[\d\s+\-*/%()<>=!&|?:]*$/.test(e)) throw new ShErr(`bash: ${e}: syntax error: operand expected`);
    let r; try { r = Function(`return (${e || 0})`)(); } catch { throw new ShErr(`bash: ${e}: syntax error in expression`); }
    if (!isFinite(r)) throw new ShErr(`bash: ${e}: division by 0`);
    return String(Math.trunc(Number(r)));
  }
  async subst(src) {
    let out = ''; const depth = this.frames.length;
    const saved = { cwd: this.f.cwd, vars: { ...this.f.vars } };
    try { await this.exec(parse(src), { in: null, out: s => out += s, err: this._err || (s => this.io.print(s)), tty: false }); }
    catch (e) { if (!(e instanceof ExitSig)) throw e; this.code = e.code; }
    this.frames.length = depth; Object.assign(this.f, saved);
    return out.replace(/\n+$/, '');
  }
  async dollar(w, i) { // يعيد [القيمة, الموضع التالي]
    const n = w[i + 1];
    if (n === '(') {
      const e = matchParen(w, i + 1);
      if (w[i + 2] === '(' && w[e - 1] === ')') return [this.arith(w.slice(i + 3, e - 1)), e + 1];
      return [await this.subst(w.slice(i + 2, e)), e + 1];
    }
    if (n === '{') {
      const e = w.indexOf('}', i), x = w.slice(i + 2, e);
      let m;
      if (m = /^#(\w+)$/.exec(x)) return [String((this.getVar(m[1]) || '').length), e + 1];
      if (m = /^(\w+|[?@#*]):?([-=])(.*)$/.exec(x)) { let v = this.getVar(m[1]); if (!v) { v = (await this.expand(m[3], false)).join(' '); if (m[2] === '=') this.f.vars[m[1]] = v; } return [v, e + 1]; }
      if (m = /^(\w+)(%%?|##?)(.*)$/.exec(x)) {
        let v = this.getVar(m[1]) || ''; const re = new RegExp('^(?:' + globRe(m[3]).source.slice(1, -1).replaceAll('[^/]*', '.*') + ')$'); const suf = m[2][0] === '%', big = m[2].length === 2;
        const N = v.length; const idx = [...Array(N + 1).keys()]; if (suf !== big) idx.reverse();
        for (const k of idx) if (re.test(suf ? v.slice(k) : v.slice(0, k))) { v = suf ? v.slice(0, k) : v.slice(k); break; }
        return [v, e + 1];
      }
      return [this.getVar(x) ?? '', e + 1];
    }
    const m = /^([A-Za-z_]\w*|\d|[?$#@*!])/.exec(w.slice(i + 1));
    if (!m) return ['$', i + 1];
    return [this.getVar(m[1]) ?? '', i + 1 + m[1].length];
  }
  async expand(raw, split = true) {
    const res = [];
    for (let w of split ? braces(raw) : [raw]) {
      const F = []; let cur = '', has = false;
      if (w[0] === '~' && (w.length === 1 || w[1] === '/')) { cur = this.f.vars.HOME; has = true; w = w.slice(1); }
      else if (/^~\w+(\/|$)/.test(w)) { const u = /^~(\w+)/.exec(w)[1]; if (this.m.users[u]) { cur = this.m.users[u].home; w = w.slice(u.length + 1); has = true; } }
      const esc = s => [...s].map(c => /[*?[\]\\\u0001]/.test(c) ? Q + c : c).join('');
      for (let i = 0; i < w.length;) {
        const c = w[i];
        if (c === '\\') { cur += esc(w[i + 1]); has = true; i += 2; }
        else if (c === "'") { const e = w.indexOf("'", i + 1); cur += esc(w.slice(i + 1, e)); has = true; i = e + 1; }
        else if (c === '"') {
          has = true; i++;
          while (w[i] !== '"') {
            if (w[i] === '\\') { if ('"\\$`'.includes(w[i + 1])) cur += esc(w[i + 1]); else cur += esc('\\' + w[i + 1]); i += 2; }
            else if (w[i] === '$' && w.startsWith('$@"', i) && split) { const P = this.f.pos; P.forEach((p, k) => { if (k) { F.push(cur); cur = ''; } cur += esc(p); }); if (!P.length && !cur) has = false; i += 2; }
            else if (w[i] === '$') { const [v, j] = await this.dollar(w, i); cur += esc(v); i = j; }
            else cur += esc(w[i++]);
          }
          i++;
        } else if (c === '$') {
          const [v, j] = await this.dollar(w, i); i = j;
          if (!split) { cur += v; has = true; continue; }
          const parts = v.split(/\s+/);
          parts.forEach((p, k) => { if (k) { if (cur || has) F.push(cur); cur = ''; has = false; } cur += p; if (p) has = true; });
        } else { cur += c; has = true; i++; }
      }
      if (has || cur) F.push(cur);
      for (const x of F) {
        if (split && /(^|[^\u0001])[*?[]/.test(x)) { const g = this.glob(x); if (g.length) { res.push(...g); continue; } }
        res.push(unQ(x));
      }
    }
    return res;
  }
  glob(p) {
    const abs = p[0] === '/', parts = p.split('/').filter(Boolean);
    let cur = [abs ? '/' : ''];
    parts.forEach((s, k) => {
      const nx = [], last = k === parts.length - 1;
      for (const b of cur) {
        const j = n => b + n + (last ? '' : '/');
        if (!/(^|[^\u0001])[*?[]/.test(s)) { if (this.fs.peek(this.path(b + unQ(s)), false)) nx.push(j(unQ(s))); continue; }
        let c; try { c = this.fs.list(this.path(b || '.'), this.user); } catch { continue; }
        const re = globRe(s);
        for (const n of Object.keys(c).sort()) if (re.test(n) && (n[0] !== '.' || s[0] === '.') && (last || c[n].t !== 'f')) nx.push(j(n));
      }
      cur = nx;
    });
    return p.endsWith('/') ? cur.map(x => x + '/') : cur;
  }
  /* ---------- التنفيذ ---------- */
  async exec(n, io) {
    if (this.stop) { this.stop = false; throw new Interrupt(); }
    switch (n.k) {
      case 'list': for (const x of n.L) await this.exec(x, io); return this.code;
      case '&&': await this.exec(n.a, io); if (this.code === 0) await this.exec(n.b, io); return this.code;
      case '||': await this.exec(n.a, io); if (this.code !== 0) await this.exec(n.b, io); return this.code;
      case 'not': await this.exec(n.n, io); return this.code = this.code ? 0 : 1;
      case 'pipe': {
        let inp = io.in;
        for (let i = 0; i < n.P.length; i++) {
          const last = i === n.P.length - 1; let buf = '';
          await this.exec(n.P[i], { in: inp, out: last ? io.out : s => { buf += s; if (buf.length > 4e6) throw new ShErr('bash: output too large'); }, err: io.err, tty: last && io.tty, piped: true });
          inp = buf;
        }
        return this.code;
      }
      case 'bg': return this.bg(n.n, io);
      case 'sub': {
        const s = { cwd: this.f.cwd, vars: { ...this.f.vars } }, d = this.frames.length;
        try { await this.exec(n.b, io); } catch (e) { if (!(e instanceof ExitSig)) throw e; this.code = e.code; }
        this.frames.length = d; Object.assign(this.f, s); return this.code;
      }
      case 'if': for (const [c, b] of n.C) if (await this.exec(c, io) === 0) return this.exec(b, io); if (n.els) return this.exec(n.els, io); return this.code = 0;
      case 'while': {
        let k = 0; const inp = { s: io.in };
        const rio = io.in !== null && io.in !== undefined ? { ...io, stream: inp } : io;
        while ((await this.exec(n.c, rio) === 0) !== n.u) {
          if (++k > 5000) throw new ShErr('bash: loop stopped by the simulator after 5000 iterations');
          if (k % 200 === 0) await this.io.sleep(0);
          try { await this.exec(n.b, rio); } catch (e) { if (e instanceof LoopSig) { if (e.k === 'break') break; } else throw e; }
        }
        return this.code = 0;
      }
      case 'for': {
        let W = this.f.pos.slice(); if (n.W) { W = []; for (const w of n.W) W.push(...await this.expand(w)); }
        this.code = 0;
        for (const w of W) { this.f.vars[n.v] = w; try { await this.exec(n.b, io); } catch (e) { if (e instanceof LoopSig) { if (e.k === 'break') break; } else throw e; } }
        return this.code;
      }
      case 'case': {
        const v = (await this.expand(n.w, false)).join('');
        for (const [P, b] of n.C) for (const p of P) if (new RegExp(globRe((await this.expand(p, false))[0] || '').source.replaceAll('[^/]', '.')).test(v)) return this.exec(b, io);
        return this.code = 0;
      }
      case 'fn': this.fns[n.name] = n.b; return this.code = 0;
      case 'red': { const r = await this.redirect(n.R, io); if (!r) return this.code; await this.exec(n.n, r.io); r.done(); return this.code; }
      case 'cmd': return this.simple(n, io);
    }
  }
  async redirect(R, io) {
    const x = { ...io }; const files = [];
    const sink = async (t, append) => {
      const p = (await this.expand(t.w))[0] ?? '';
      try {
        const fs = this.fs, u = this.user, um = this.f.umask, full = this.path(p); fs.write(full, '', u, { append, umask: um });
        const F = { buf: '', p, full, fs, u, um }; files.push(F); return s => { F.buf += s; };
      } catch (e) { if (!(e instanceof ShErr)) throw e; io.err(`bash: ${p}: ${e.message}\n`); this.code = 1; return null; }
    };
    for (const r of R) {
      if (r.o === '2>&1') { x.err = x.out; continue; }
      if (r.o === '>&2' || r.o === '1>&2') { x.out = x.err; continue; }
      if (r.o === '<') {
        const p = (await this.expand(r.t.w))[0];
        try { x.in = this.fs.read(this.path(p), this.user); x.stream = null; } catch (e) { io.err(`bash: ${p}: ${e.message}\n`); this.code = 1; return null; }
        continue;
      }
      if (r.o === '<<') {
        let b = r.t.body || '';
        if (!r.t.raw) { let o = ''; for (let i = 0; i < b.length;) { if (b[i] === '\\' && b[i + 1] === '$') { o += '$'; i += 2; } else if (b[i] === '$') { const [v, j] = await this.dollar(b, i); o += v; i = j; } else o += b[i++]; } b = o; }
        x.in = b; x.stream = null; continue;
      }
      if (r.o === '<<<') { x.in = (await this.expand(r.t.w, false)).join('') + '\n'; continue; }
      const s = await sink(r.t, r.o.endsWith('>>')); if (!s) return null;
      if (r.o[0] === '2') x.err = s; else if (r.o[0] === '&') x.out = x.err = s; else x.out = s;
      if (r.o[0] !== '2') x.tty = false;
    }
    return { io: x, done: () => { for (const F of files) if (F.buf) try { F.fs.write(F.full, F.buf, F.u, { append: true, umask: F.um }); } catch (e) { io.err(`bash: ${F.p}: ${e.message}\n`); this.code = 1; } } };
  }
  async simple(n, io) {
    this._err = io.err;
    let W = n.W.slice(); const seen = new Set();
    while (W.length && this.aliases[W[0]] && !seen.has(W[0])) { seen.add(W[0]); W = [...lex(this.aliases[W[0]]).map(t => t.w || t.op), ...W.slice(1)]; }
    const asg = [];
    while (W.length && /^[A-Za-z_]\w*\+?=/.test(W[0])) asg.push(W.shift());
    const setA = async () => { for (const a of asg) { const k = /^(\w+)(\+?)=/.exec(a), v = (await this.expand(a.slice(k[0].length), false)).join(''); this.f.vars[k[1]] = k[2] ? (this.f.vars[k[1]] || '') + v : v; } };
    if (!W.length) { this.code = 0; await setA(); if (n.R.length) { const r = await this.redirect(n.R, io); if (r) r.done(); } return this.code; }
    await setA();
    const argv = []; for (const w of W) argv.push(...await this.expand(w));
    const r = await this.redirect(n.R, io); if (!r) { this.record(argv, 1, ''); return this.code; }
    if (!argv.length) { r.done(); return this.code; }
    try { await this.run(argv, r.io); } finally { r.done(); }
    return this.code;
  }
  record(argv, code, out) { const e = { name: argv[0], args: argv.slice(1), s: argv.slice(1).join(' '), code, out, user: this.user, host: this.f.host, cwd: this.f.cwd, line: this.line || '' }; this.log.push(e); return e; }
  has(cmd) { // هل الأمر متاح على هذا الجهاز؟
    if (BUILTINS.has(cmd)) return true;
    if (!CMDS[cmd]) return false;
    const bin = this.fs.peek('/usr/bin'); if (!bin) return false;
    const p = CMD_PKG[cmd]; if (p) { const ps = [].concat(p); return ps.some(k => this.m.pkgs[k]); }
    const d = CMD_DISTRO[cmd]; return !d || d === this.m.distro;
  }
  async run(argv, io) {
    const [name, ...args] = argv; let cap = '';
    const ev = this.record(argv, 0, '');
    const x = { ...io, sh: this, out: s => { if (cap.length < 20000) cap += s; io.out(s); }, err: s => { if (cap.length < 20000) cap += s; io.err(s); } };
    let code = 0;
    try {
      if (this.fns[name]) { const p = this.f.pos; this.f.pos = args; try { await this.exec(this.fns[name], x); code = this.code; } catch (e) { if (e instanceof LoopSig && e.k === 'return') code = this.code; else throw e; } finally { this.f.pos = p; } }
      else if (name.includes('/')) {
        const real = baseOf(name);
        if (/^\/(usr\/)?s?bin\//.test(name) && CMDS[real]) code = await CMDS[real](args, x) || 0; else code = await this.script(name, args, x);
      }
      else if (this.has(name)) code = await CMDS[name](args, x) || 0;
      else { code = 127; x.err(this.notFound(name)); }
    } catch (e) {
      if (e instanceof ShErr) { x.err((e.raw || e.message.startsWith('bash:') ? '' : name + ': ') + e.message + '\n'); code = e.code; }
      else if (e instanceof Interrupt) { ev.code = 130; ev.out = cap; ev.int = true; throw e; }
      else if (e instanceof RangeError) { x.err(`bash: ${name}: too much recursion\n`); code = 1; }
      else { ev.out = cap; throw e; }
    }
    ev.code = code; ev.out = cap; return this.code = code;
  }
  notFound(c) {
    if (!this.fs.peek('/usr/bin') || (!this.fs.peek('/etc'))) { this.world.destroyed = this.f.host; }
    if (CMD_PKG[c] && this.m.distro === 'ubuntu') { const p = [].concat(CMD_PKG[c]).find(k => PKGS[k]?.d !== 'rocky'); if (p) return `Command '${c}' not found, but can be installed with:\nsudo apt install ${p}\n`; }
    return this.m.distro === 'rocky' ? `-bash: ${c}: command not found\n` : `${c}: command not found\n`;
  }
  async script(p, args, x, src) {
    if (src === undefined) {
      const fs = this.fs; let n;
      try { n = fs.get(this.path(p), this.user); } catch (e) { throw new ShErr(`bash: ${p}: ${e.message}`, 127); }
      if (n.t === 'd') throw new ShErr(`bash: ${p}: Is a directory`, 126);
      if (!fs.can(n, this.user, 1)) throw new ShErr(`bash: ${p}: Permission denied`, 126);
      src = n.d || '';
    }
    const f = this.f; if (this.frames.length > 25) throw new ShErr('bash: too much recursion');
    const d = this.frames.length;
    this.frames.push({ ...f, kind: 'script', vars: { ...f.vars }, exported: new Set(f.exported), pos: args, arg0: p });
    const fns = this.fns; this.fns = { ...fns }; this.code = 0;
    try { let ast; try { ast = parse(src); } catch (e) { if (e instanceof Incomplete) throw new ShErr(`bash: ${p}: syntax error: unexpected end of file`, 2); if (e instanceof ShErr) throw new ShErr(`bash: ${p}: ${e.message.replace(/^bash: /, '')}`, 2); throw e; } await this.exec(ast, x); return this.code; }
    catch (e) { if (e instanceof ExitSig) return e.code; throw e; }
    finally { this.frames.length = d; this.fns = fns; }
  }
  async bg(n, io) {
    const label = n.W ? n.W.join(' ') : 'job', id = this.jobs.length ? Math.max(...this.jobs.map(j => j.id)) + 1 : 1;
    const pid = addProc(this.m, { user: this.user, cmd: label, cpu: 0.0, mem: 0.1, tty: 'pts/0' }); this.lastBg = pid;
    this.jobs.push({ id, pid, cmd: label, st: 'Running', host: this.f.host }); io.out(`[${id}] ${pid}\n`);
    this.log.push({ name: '&', args: [], s: label, code: 0, out: '', user: this.user, host: this.f.host, cwd: this.f.cwd, line: this.line });
    if (n.W && !['sleep', 'nohup', 'yes', 'ping', 'top', 'gedit', 'firefox'].includes(n.W[0])) { await this.exec(n, io); killPid(this.m, pid); this.jobs = this.jobs.filter(j => j.pid !== pid); }
    return this.code = 0;
  }
  histExpand(l) {
    if (!l.includes('!')) return l;
    const H = this.hist; let hit = false;
    const r = l.replace(/'[^']*'|!!|!(-?\d+)|!([a-z][\w-]*)/g, (m, num, str) => {
      if (m[0] === "'") return m; let v;
      if (m === '!!') v = H[H.length - 1]; else if (num) v = num < 0 ? H[H.length + +num] : H[num - 1]; else v = [...H].reverse().find(h => h.startsWith(str));
      if (v === undefined) throw new ShErr(`bash: ${m}: event not found`); hit = true; return v;
    });
    if (hit) this.io.print(r + '\n'); return r;
  }
  /* ينفّذ سطراً تفاعلياً. يعيد 'more' إذا كان السطر ناقصاً */
  async submit(line) {
    let l; const io = { in: null, out: s => this.io.print(s), err: s => this.io.print(s), tty: true };
    this.stop = false;
    try {
      l = this.histExpand(line); const ast = parse(l);
      if (l.trim() && l[0] !== ' ' && this.hist[this.hist.length - 1] !== l) this.hist.push(l);
      this.line = l; await this.exec(ast, io);
    } catch (e) {
      if (e instanceof Incomplete) return 'more';
      if (e instanceof Interrupt) { this.code = 130; this.io.print('^C\n'); }
      else if (e instanceof ShErr) { this.code = e.code; this.io.print(e.message + '\n'); if (l?.trim()) this.hist.push(l); }
      else if (e instanceof LoopSig) { /* break خارج حلقة */ }
      else if (e instanceof ExitSig) { this.code = e.code; }
      else throw e;
    }
    while (this.frames.length > 1 && this.f.kind === 'script') this.frames.pop();
    this.log.push({ line: l ?? line, name: null, s: '', args: [], host: this.f.host, user: this.user, cwd: this.f.cwd, code: this.code, out: '' });
  }
  complete(line) { // إكمال Tab: يعيد {line, options}
    const m = /(?:^|[\s=:])((?:\\.|[^\s=:|;&<>])*)$/.exec(line), w = m ? m[1] : '', head = line.slice(0, line.length - w.length);
    const first = /(^|[|;&]|\bsudo)\s*$/.test(head) && !w.includes('/');
    let opts;
    if (first) opts = [...new Set([...Object.keys(CMDS).filter(c => this.has(c)), ...Object.keys(this.aliases)])].filter(c => c.startsWith(w)).sort().map(c => c + ' ');
    else {
      const k = w.lastIndexOf('/'), dir = k < 0 ? '' : w.slice(0, k + 1), b = w.slice(k + 1).replace(/\\/g, '');
      const real = dir.replace(/^~/, this.f.vars.HOME).replace(/\\/g, '');
      let c = {}; try { c = this.fs.list(this.path(real || '.'), this.user); } catch { }
      const donly = /(^|\s)(cd|rmdir)\s+$/.test(head);
      opts = Object.keys(c).filter(n => n.startsWith(b) && (n[0] !== '.' || b[0] === '.')).filter(n => { const t = this.fs.peek(this.path((real || '') + n)); return !donly || t?.t === 'd'; }).sort()
        .map(n => dir + n.replace(/ /g, '\\ ') + (this.fs.peek(this.path((real || '') + n))?.t === 'd' ? '/' : ' '));
      const c0 = head.trim().split(/\s+/);
      if (!opts.length && c0.includes('systemctl') && c0.length > 1) opts = Object.keys(this.m.svcs).filter(s => s.startsWith(w)).map(s => s + ' ');
    }
    if (!opts.length) return { line, options: [] };
    let p = opts[0]; for (const o of opts) while (!o.startsWith(p)) p = p.slice(0, -1);
    return { line: head + (p.length >= w.length ? p : w), options: opts.length > 1 ? opts.map(o => baseOf(o.trim()) + (o.endsWith('/') ? '/' : '')) : [] };
  }
}
