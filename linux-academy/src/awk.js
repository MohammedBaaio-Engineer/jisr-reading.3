/* awk مصغّر: أنماط، print/printf، تجميع، مصفوفات بسيطة */
function awkRun(prog, lines, FSsep, vars) {
  const blocks = []; let i = 0;
  while (i < prog.length) {
    while (/[\s;]/.test(prog[i] || '')) i++; if (i >= prog.length) break;
    let j = i, q = null; for (; j < prog.length; j++) { const c = prog[j]; if (q) { if (c === '\\') j++; else if (c === q) q = null; } else if (c === '"') q = c; else if (c === '/' && /(^|[(,~!&|\s])$/.test(prog.slice(i, j))) q = '/'; else if (c === '{') break; }
    const pat = prog.slice(i, j).trim(); let act = 'print';
    if (prog[j] === '{') { let e; try { e = matchParen(prog, j, '{', '}'); } catch { throw new ShErr('syntax error: unterminated {', 2); } act = prog.slice(j + 1, e); i = e + 1; } else i = j;
    blocks.push({ pat, act });
  }
  const tok = s => { const T = []; const re = /\s*("(?:\\.|[^"\\])*"|\d+(?:\.\d+)?|\$|[A-Za-z_]\w*|\+\+|--|[+\-*\/%]=|==|!=|<=|>=|&&|\|\||!~|[~!<>=+\-*\/%(),?:\[\]])/y; let p = 0; while (p < s.length) { if (/^\s*$/.test(s.slice(p))) break; const pv = T[T.length - 1]; const m0 = /^\s*\/((?:\\.|[^\/\\])+)\//.exec(s.slice(p)); if (m0 && (!pv || /^(~|!~|\(|,|&&|\|\||!)$/.test(pv.v))) { T.push({ v: m0[1], k: 're', bare: !pv || !/~/.test(pv.v) }); p += m0[0].length; continue; } re.lastIndex = p; const m = re.exec(s); if (!m) throw new ShErr(`syntax error at source line 1 near '${s.slice(p, p + 10)}'`, 2); T.push({ v: m[1], k: m[1][0] === '"' ? 's' : /^\d/.test(m[1]) ? 'n' : /^[A-Za-z_]/.test(m[1]) ? 'id' : 'op' }); p = re.lastIndex; } return T; };
  const fnNames = ['length', 'toupper', 'tolower', 'substr', 'int'];
  const js = s => {
    const T = tok(s); let o = '', prevOperand = false;
    for (let k = 0; k < T.length; k++) {
      const t = T[k]; const starts = t.k !== 'op' || t.v === '$' || (t.v === '(' && prevOperand);
      if (starts && prevOperand) { o += '+""+'; }
      if (t.v === '$' && t.k === 'op') { const n = T[++k]; if (n.v === '(') { let d = 1, e = ''; while (d && ++k < T.length) { if (T[k].v === '(') d++; if (T[k].v === ')') d--; if (d) e += T[k].k === 'id' ? `V.${T[k].v}` : T[k].v; } o += `$F(${e})`; } else o += `$F(${n.k === 'id' ? 'V.' + n.v : n.v})`; prevOperand = true; continue; }
      if (t.k === 're') { o += t.bare ? `R(${JSON.stringify(t.v)}).test($F(0))` : `R(${JSON.stringify(t.v)}))`; prevOperand = true; continue; }
      if (t.k === 'id') { if (fnNames.includes(t.v)) { if (T[k + 1]?.v === '(') { o += 'FN.' + t.v; prevOperand = false; o += '('; k++; continue; } o += 'FN.length()'; prevOperand = true; continue; } if (T[k + 1]?.v === '[') { o += `A.${t.v}`; prevOperand = false; continue; } o += 'V.' + t.v; prevOperand = true; continue; }
      if (t.v === '~' || t.v === '!~') { const m = /(\$F\([^)]*\)|V\.\w+)$/.exec(o); if (!m) throw new ShErr('syntax error near ~', 2); o = o.slice(0, -m[0].length) + `${t.v === '!~' ? '!' : ''}M(${m[0]},`; if (T[k + 1]?.k === 's') { o += `R(${T[++k].v}))`; prevOperand = true; } else prevOperand = false; continue; }
      if (t.v === '++' || t.v === '--') { o += t.v; continue; }
      if (t.v === '+=') { o += '+=+'; prevOperand = false; continue; }
      o += t.v; prevOperand = t.k === 's' || t.k === 'n' || t.v === ')' || t.v === ']';
    } return o;
  };
  const splitTop = (s, ch) => { const r = []; let d = 0, q = null, c = ''; for (let k = 0; k < s.length; k++) { const x = s[k]; if (q) { c += x; if (x === '\\') c += s[++k]; else if (x === q) q = null; continue; } if (x === '"') q = x; if ('([{'.includes(x)) d++; if (')]}'.includes(x)) d--; if (ch.includes(x) && !d) { r.push(c); c = ''; } else c += x; } r.push(c); return r; };
  let out = ''; const V = new Proxy({ NR: 0, NF: 0, OFS: ' ', ...vars }, { get: (t, k) => t[k] ?? 0, set: (t, k, v) => { t[k] = v; return true; } });
  const A = new Proxy({}, { get: (t, k) => t[k] ??= new Proxy({}, { get: (a, b) => a[b] ?? 0 }) });
  let rec = '', fld = []; const num = x => x !== '' && !isNaN(x) ? Number(x) : x;
  const $F = n => n === 0 ? rec : num(fld[n - 1] ?? ''); const R = s => new RegExp(s), M = (a, r) => r.test(String(a));
  const FN = { length: s => String(s ?? rec).length, toupper: s => String(s).toUpperCase(), tolower: s => String(s).toLowerCase(), substr: (s, a, n) => String(s).slice(a - 1, n === undefined ? undefined : a - 1 + n), int: x => Math.trunc(Number(x) || 0) };
  const env = ['V', 'A', '$F', 'R', 'M', 'FN', 'emit', 'PF']; const emit = (...a) => { out += (a.length ? a.join(V.OFS) : rec) + '\n'; }; const PF = (f, ...a) => { out += fmtPrintf(f, a); };
  const stmt = s => {
    s = s.trim(); if (!s) return ''; let m;
    if (m = /^if\s*\(/.exec(s)) { const e = matchParen(s, m[0].length - 1); let b = s.slice(e + 1).trim(); if (b[0] === '{') b = b.slice(1, -1); return `if(${js(s.slice(m[0].length, e))}){${acts(b)}}`; }
    if (m = /^for\s*\(\s*(\w+)\s+in\s+(\w+)\s*\)\s*([\s\S]*)$/.exec(s)) { let b = m[3].trim(); if (b[0] === '{') b = b.slice(1, -1); return `for(const k_ of Object.keys(A.${m[2]})){V.${m[1]}=k_;${acts(b)}}`; }
    if (m = /^printf\s*\(?([\s\S]*?)\)?$/.exec(s)) return `PF(${splitTop(m[1], ',').map(js).join(',')})`;
    if (/^print\b/.test(s)) { const b = s.slice(5).trim(); return `emit(${b ? splitTop(b, ',').map(js).join(',') : ''})`; }
    return js(s);
  };
  const acts = s => splitTop(s, ';\n').map(stmt).join(';');
  const comp = b => { try { return Function(...env, `${acts(b.act)}`); } catch (e) { if (e instanceof ShErr) throw e; throw new ShErr('syntax error in program', 2); } };
  const C = blocks.map(b => ({ b: b.pat, pat: !b.pat || /^(BEGIN|END)$/.test(b.pat) ? null : (() => { try { return Function(...env, `return (${js(b.pat)})`); } catch (e) { throw new ShErr('syntax error in pattern', 2); } })(), act: comp(b) }));
  const go = f => f(V, A, $F, R, M, FN, emit, PF);
  for (const c of C) if (c.b === 'BEGIN') go(c.act);
  if (V.FS) FSsep = V.FS;
  for (const l of lines) { rec = l; fld = FSsep ? l.split(FSsep.length === 1 && FSsep !== ' ' ? FSsep : new RegExp(FSsep)) : l.trim().split(/\s+/).filter(Boolean); V.NR++; V.NF = fld.length; for (const c of C) if (!/^(BEGIN|END)$/.test(c.b) && (!c.pat || go(c.pat))) go(c.act); }
  for (const c of C) if (c.b === 'END') go(c.act);
  return out;
}
function fmtPrintf(f, a) {
  const esc = s => s.replace(/\\(n|t|\\|"|e|033|r)/g, (_, c) => ({ n: '\n', t: '\t', '\\': '\\', '"': '"', e: '\x1b', '033': '\x1b', r: '' })[c]);
  let k = 0, out = ''; f = esc(f);
  do { const st = k; out += f.replace(/%(-?)(0?)(\d*)(?:\.(\d+))?([sdifc%xo])/g, (_, l, z, w, p, t) => { if (t === '%') return '%'; let v = a[k++] ?? ''; if (t === 'd' || t === 'i') v = String(Math.trunc(Number(v) || 0)); else if (t === 'f') v = (Number(v) || 0).toFixed(p ?? 6); else if (t === 'x') v = Number(v).toString(16); else if (t === 'o') v = Number(v).toString(8); else { v = String(v); if (p) v = v.slice(0, +p); } return l ? v.padEnd(+w || 0) : v.padStart(+w || 0, z ? '0' : ' '); }); if (k === st) break; } while (k < a.length);
  return out;
}
