"use strict";
importScripts("../pyodide/pyodide.js");
const HARNESS = `
import sys, io, os, random, builtins, traceback, time as _t
_W = "/home/pyodide/work"; os.makedirs(_W, exist_ok=True); os.chdir(_W); sys.path.insert(0, _W)
_snap = {}; _ns = {}
_real_sleep = _t.sleep
_t.sleep = lambda s: None
class _Need(BaseException): pass
class _Long(BaseException): pass
class _Buf(io.StringIO):
    def write(self, s):
        if self.tell() > 30000: raise _Long()
        return super().write(s)
def _files():
    return {f: open(f, "rb").read() for f in os.listdir(_W) if os.path.isfile(f)}
def _restore(s):
    for f in os.listdir(_W):
        if os.path.isfile(f): os.remove(f)
    for f, d in s.items(): open(f, "wb").write(d)
def _exec(code, inputs, seed, ns, on_need=None):
    buf = _Buf(); q = list(inputs); st = {"need": False}
    def inp(prompt=""):
        buf.write(str(prompt))
        if not q:
            st["need"] = True
            if on_need: on_need(buf.getvalue())
            raise _Need()
        v = q.pop(0); buf.write(v + "\\n"); return v
    old, oi, oe = sys.stdout, builtins.input, sys.stderr
    sys.stdout = sys.stderr = buf; builtins.input = inp; random.seed(seed)
    status, err = "ok", ""
    try:
        exec(compile(code, "main.py", "exec"), ns)
    except _Need: status = "need"
    except _Long: status, err = "long", ""
    except SystemExit: pass
    except BaseException as e:
        status = "need" if st["need"] else "err"
        ln = None
        if isinstance(e, SyntaxError): ln = e.lineno
        else:
            for f in traceback.extract_tb(e.__traceback__):
                if f.filename == "main.py": ln = f.lineno
        err = f"{type(e).__name__}|{e.msg if isinstance(e, SyntaxError) else e}|{ln or ''}"
    finally:
        sys.stdout, builtins.input, sys.stderr = old, oi, oe
    if st["need"]: status = "need"
    return status, buf.getvalue(), err
def _main(code, inputs, seed, on_need):
    global _ns, _snap
    if inputs: _restore(_snap)
    else: _snap = _files()
    _ns = {"__name__": "__main__"}
    return _exec(code, inputs, seed, _ns, on_need)
def _check(code, inputs, test):
    global _ns
    _ns = {"__name__": "__main__"}
    st, out, err = _exec(code, inputs, 7, _ns)
    if st == "need": return ("fail", "برنامجك يطلب إدخالات أكثر من المتوقع.", out)
    if st == "long": return ("fail", "برنامجك يطبع بلا توقف.", out)
    if st == "err": return ("err", err, out)
    def run(*a):
        r = _exec(code, [str(x) for x in a], 7, {"__name__": "__main__"})
        if r[0] == "need": raise AssertionError("برنامجك طلب إدخالًا إضافيًا غير متوقع.")
        if r[0] == "err": raise AssertionError("مع الإدخال " + "، ".join(map(str, a)) + " توقف برنامجك بخطأ: " + r[2].replace("|", " "))
        return r[1]
    t = {"g": _ns, "out": out, "src": code, "run": run}
    b = _Buf(); old = sys.stdout; sys.stdout = b
    try: exec(test, t)
    except AssertionError as e: return ("fail", str(e) or "النتيجة ليست المطلوبة بعد.", out)
    except KeyError as e: return ("fail", f"لم أجد {e} في كودك. تأكد من كتابة الاسم كما هو مطلوب.", out)
    except BaseException as e: return ("fail", f"عند اختبار كودك ظهر خطأ: {type(e).__name__}: {e}", out)
    finally: sys.stdout = old
    return ("pass", "", out)
def _call(fn, *a):
    f = _ns.get(fn)
    if not callable(f): return ("err", "لم أجد الدالة " + fn)
    b = _Buf(); old = sys.stdout; sys.stdout = b
    try: return ("ok", str(f(*a)))
    except BaseException as e: return ("err", f"{type(e).__name__}: {e}")
    finally: sys.stdout = old
`;
let py;
const ready = loadPyodide({ indexURL: "../pyodide/" }).then((p) => { py = p; p.runPython(HARNESS); postMessage({ ready: true }); }).catch((e) => postMessage({ fatal: String(e) }));
onmessage = async ({ data: m }) => {
  await ready; if (!py) return;
  const g = py.globals, L = py.toPy(m.inputs || []); let r;
  try {
    if (m.op === "run") r = g.get("_main")(m.code, L, m.seed, (o) => postMessage({ id: m.id, res: ["need", o, ""] }));
    else if (m.op === "check") r = g.get("_check")(m.code, L, m.test);
    else r = g.get("_call")(m.fn, ...m.args);
    postMessage({ id: m.id, res: r.toJs(), end: true });
  } catch (e) { postMessage({ id: m.id, res: ["err", "", "Error|" + e + "|"], end: true }); }
};
