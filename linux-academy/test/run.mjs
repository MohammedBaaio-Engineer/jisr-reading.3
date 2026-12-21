// يشغّل حل كل مهمة في المحاكي، ويتأكد أن الفحص يفشل قبل الحل وينجح بعده
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const S = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/');
const src = ['engine.js', 'world.js', 'awk.js', 'commands.js', 'commands2.js', 'content/a.js', 'content/b.js', 'content/c.js', 'content/w.js', 'content/d.js'].map(f => fs.readFileSync(S + f, 'utf8')).join('\n');
const M = new Function(src + '\nreturn {STAGES,INCIDENTS,DRILLS,REF,INSTALL,CMDS,Shell,Ctx,buildWorld,makeWorld,Interrupt};')();
const strip = s => s.replace(/\x1b\[[\d;]*m/g, '');
const mkIO = () => {
  const io = { buf: '', q: [], cols: 80, print(s) { this.buf += s; }, clear() {},
    async sleep(ms, forever) { if (forever || (io.int && ms > 5000)) throw new M.Interrupt(); },
    async prompt(t) { io.buf += t; if (/\[sudo\] password/.test(t)) { io.buf += '\n'; return 'linux'; } if (!io.q.length) throw new Error('NO ANSWER FOR: ' + t); io.buf += '\n'; return io.q.shift(); },
    async full(k, o) { if ((k === 'nano' || k === 'vim') && io.ed) { const r = o.save(o.name, io.ed(o.text)); if (r) throw new Error('save failed: ' + r); } } };
  return io;
};
async function play(sh, io, step) {
  io.q = (step.in || []).slice(); io.ed = step.ed; io.int = step.int;
  if (step.gui) { sh.log.push({ gui: step.gui[0], s: step.gui[1] }); return; }
  let pend = '';
  for (const l of step.s.split('\n')) { pend = pend ? pend + '\n' + l : l; if (await sh.submit(pend) !== 'more') pend = ''; }
  if (io.q.length) throw new Error('unused answers: ' + JSON.stringify(io.q));
}
let bad = 0, n = 0;
const fail = (id, m, io) => { bad++; console.log(`✗ ${id}: ${m}\n   ${io ? strip(io.buf.slice(-500)).replace(/\n/g, '\n   ') : ''}`); };
const boot = w => { const io = mkIO(), sh = new M.Shell(w, io, w.host || 'laptop'); if (w.start) sh.f.cwd = w.start; return [io, sh]; };
const quizOK = (id, qs) => { for (const q of qs) { n++; if (q.length !== 4 || q[1].length !== 4 || q[2] !== 0 || new Set(q[1]).size !== 4) fail(id, 'bad quiz ' + q[0]); } };

for (const st of M.STAGES) {
  for (const l of st.lessons) {
    const [io, sh] = boot(M.buildWorld(st, l));
    for (const [i, t] of l.tasks.entries()) {
      n++; const id = `${l.id}#${i + 1}`, at = sh.log.length; io.buf = '';
      try { if (t.c(new M.Ctx(sh, at))) fail(id, 'passes before doing anything'); await play(sh, io, t); if (!t.c(new M.Ctx(sh, at))) fail(id, 'solution does not pass', io); } catch (e) { fail(id, e.stack.slice(0, 300), io); }
    }
    quizOK(l.id, l.quiz);
  }
  quizOK(st.id, st.exam.q);
  const [io, sh] = boot(M.buildWorld(st, st.exam));
  for (const [i, t] of st.exam.tasks.entries()) {
    n++; const id = `exam ${st.id}#${i + 1}`; io.buf = '';
    try { if (t.c(new M.Ctx(sh))) fail(id, 'passes too early'); await play(sh, io, t); if (!t.c(new M.Ctx(sh))) fail(id, 'solution does not pass', io); } catch (e) { fail(id, e.stack.slice(0, 300), io); }
  }
  st.exam.tasks.forEach((t, i) => { if (!t.c(new M.Ctx(sh))) fail(`exam ${st.id}#${i + 1}`, 'no longer passes at the end'); });
}
for (const inc of M.INCIDENTS) {
  n++; const [io, sh] = boot(M.buildWorld(null, inc));
  try { if (inc.goals.every(g => g[1](new M.Ctx(sh)))) fail(inc.id, 'already solved'); await play(sh, io, { s: inc.sol, ed: inc.ed }); inc.goals.forEach((g, k) => { if (!g[1](new M.Ctx(sh))) fail(inc.id + ' goal ' + k, 'not met', io); }); } catch (e) { fail(inc.id, e.stack.slice(0, 300), io); }
}
for (const d of M.DRILLS) { n++; if (!d[2].test(d[3])) fail('drill', d[1]); }
for (const k in M.REF) { n++; if (!M.CMDS[k]) fail('ref', k); }
for (const s of M.INSTALL) { n++; if (!s.o.some(o => o[1] === 1)) fail('install', s.h); }

// سلوك الشِل: [الأمر، الناتج المتوقع]
const E = [['echo "a  b" c', 'a  b c'], ["echo 'x$HOME' $USER", 'x$HOME student'], ['echo $((2+3*4))', '14'], ['echo {1..3}{a,b}', '1a 1b 2a 2b 3a 3b'], ['X=5; echo ${X:-9} ${Y:-9} ${#X}', '5 9 1'], ['F=a.tar.gz; echo ${F%.gz} ${F%%.*} ${F#*.}', 'a.tar a tar.gz'], ['false || echo no && echo yes', 'no\nyes'], ['for i in 1 2; do echo $i; done | tail -n 1', '2'], ['i=0; while [ $i -lt 3 ]; do i=$((i+1)); done; echo $i', '3'], ['printf "a:b\\nc:d\\n" | while read x; do echo "[$x]"; done', '[a:b]\n[c:d]'], ['f() { echo "hi $1"; }; f bob', 'hi bob'], ['cat <<EOF\nv=$USER\nEOF', 'v=student'], ["printf '3\\n1\\n2\\n' | sort -n | head -n 1", '1'], ["printf 'a 1\\na 2\\nb 5\\n' | awk '{s[$1]+=$2} END{for(k in s) print k, s[k]}'", 'a 3\nb 5'], ["printf 'x 10\\ny 20\\n' | awk '$2>15 {print $1}'", 'y'], ["awk -F: '$1==\"root\" {print $6}' /etc/passwd", '/root'], ["awk '{s+=$2} END {print s}' ~/Documents/reports/january.txt", '2000'], ["echo hello | sed 's/l/L/g'", 'heLLo'], ['echo a > /tmp/q; cat < /tmp/q', 'a'], ['ls /nope 2>/dev/null; echo $?', '2'], ['case abc in a*) echo A;; *) echo B;; esac', 'A'], ['echo "$(echo in $(echo deep))"', 'in deep'], ['if grep -q student /etc/passwd; then echo y; fi', 'y'], ['find ~/Documents -name "*.txt" | wc -l', '5'], ['ls ~/Documents/reports | xargs -n 1 echo f:', 'f: february.txt\nf: january.txt\nf: march.txt'], ['echo x | sudo tee /etc/zz', 'x'], ['sudo echo x > /etc/yy', 'bash: /etc/yy: Permission denied'], ['cd /nope', 'bash: cd: /nope: No such file or directory'], ['mkdir /tmp/a && cd /tmp/a && pwd', '/tmp/a'], ['echo "a|b" | cut -d"|" -f2', 'b'], ['yes | head -n 2', 'y\ny'], ['test -f /etc/passwd && echo ok', 'ok'], ['[[ $USER == stu* ]] && echo ok', 'ok'], ['echo one; echo two # c', 'one\ntwo'], ['seq 3 | tac | tr "\\n" ,', '3,2,1,'], ["cat /etc/shadow", 'cat: /etc/shadow: Permission denied'], ['ls |', '> '], ['echo hi >', "bash: syntax error near unexpected token `newline'"], [')', "bash: syntax error near unexpected token `)'"], ['for i in a b; do\necho $i\ndone', 'a\nb'], ['echo $(( 7 / 2 )) $((7 % 2))', '3 1'], ['touch /tmp/{x,y}.t; ls /tmp/*.t', '/tmp/x.t\n/tmp/y.t'.replace('\n', '  ')], ['A="1 2"; for x in $A; do echo $x; done; echo "$A"', '1\n2\n1 2']];
for (const [c, want] of E) {
  n++; const [io, sh] = boot(M.makeWorld());
  try { const r = await sh.submit(c); const got = r === 'more' ? '> ' : strip(io.buf).replace(/\[sudo\].*\n/, '').replace(/\n$/, ''); if (got !== want) fail('shell ' + c, `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); } catch (e) { fail('shell ' + c, e.stack.slice(0, 300)); }
}
// متانة: لا يرمي أي أمر استثناء غير متوقع مع معاملات ناقصة أو غريبة
for (const c of Object.keys(M.CMDS)) for (const a of ['', ' -z', ' nosuch', ' a b c', ' -', ' --bad', ' /etc/passwd']) {
  n++; const [io, sh] = boot(M.makeWorld()); io.prompt = async () => null;
  try { for (const p of ['', 'sudo ']) await sh.submit(p + c + a); } catch (e) { fail('fuzz ' + c + a, e.stack.slice(0, 260)); }
}
console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
